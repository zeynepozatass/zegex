"use client"

import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react"
import { useLanguage } from "@/components/language"
import { HOUR, observe, roundTrip, series, type Costs, type History, type PairKey, type Paper } from "@/lib/paper"

function formats(locale:string) {
  const usd = new Intl.NumberFormat(locale,{style:"currency",currency:"USD",maximumFractionDigits:3})
  const pct = new Intl.NumberFormat(locale,{style:"percent",maximumFractionDigits:5})
  const date = (t: number) => new Date(t).toLocaleString(locale,{month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"})
  return {usd,pct,date}
}
const regional={tr:formats("tr-TR"), en:formats("en-US")}
const key = "funding-radar:paper:v1"
const changed = "paper-positions-changed"
function read() { try {return localStorage.getItem(key) ?? "[]"} catch {return "[]"} }
function positions(raw: string): Paper[] {
  try {
    const value: unknown = JSON.parse(raw)
    if (Array.isArray(value)) return value.filter(p => p && typeof p.id === "string" && typeof p.start === "number" && p.costs && p.payments)
  } catch { /* Ignore invalid local storage entries. */ }
  return []
}
function persist(update: (current: Paper[]) => Paper[]) {
  localStorage.setItem(key, JSON.stringify(update(positions(read()))))
  window.dispatchEvent(new Event(changed))
}
function subscribe(fn: () => void) {
  window.addEventListener("storage",fn); window.addEventListener(changed,fn)
  return () => { window.removeEventListener("storage",fn); window.removeEventListener(changed,fn) }
}
const defaultCosts: Costs = {longFee: 4, shortFee: 4, slip: 2}
const Model = createContext({costs: defaultCosts, setCosts: (_c: Costs) => {void _c}})
export function ResearchProvider({children}: {children: ReactNode}) {
  const [costs,setCosts] = useState(defaultCosts)
  return <Model.Provider value={{costs,setCosts}}>{children}</Model.Provider>
}
export function FeeInputs() {
  const {t} = useLanguage()
  const {costs,setCosts}=useContext(Model)
  return <details className="research-settings"><summary>{t("Ücret ve kayma varsayımları")}</summary>
    <p className="note">{t("Her bacağın açılış ve kapanışına uygulanır. Başlangıç değerleri örnek senaryodur. 1 baz puan = %0,01.")}</p>
    <div className="fee-fields">{([["longFee","Long işlem ücreti"],["shortFee","Short işlem ücreti"],["slip","İşlem başına kayma"]] as const).map(([k,label])=>
      <label key={k}>{t(label)} (bp) <input type="number" min="0" max="10000" step="any" value={costs[k]} onChange={e=>{
        const n=Number(e.target.value)
        if(Number.isFinite(n) && n>=0 && n<=10000) setCosts({...costs,[k]:n})
      }}/></label>)}</div></details>
}

// A tracked pair keeps refreshing even after it drops out of the top opportunities.
function useHistory(pair: PairKey, onData?: (data: History) => void) {
  const {market,long,short}=pair
  const [data,setData]=useState<History>()
  const [error,setError]=useState("")
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    const controller=new AbortController()
    let pending=false
    async function refresh() {
      if(pending) return
      pending=true
      try {
        const q=new URLSearchParams({market,long,short})
        const r=await fetch("/api/history?"+q,{cache:"no-store",signal:controller.signal})
        if(!r.ok) throw new Error()
        const next:History=await r.json()
        if(!controller.signal.aborted){setData(next);setError("");onData?.(next)}
      } catch { if(!controller.signal.aborted) setError("Funding geçmişi güncellenemedi.") }
      finally {pending=false}
    }
    void refresh()
    const timer=setInterval(refresh,60000)
    return ()=>{clearInterval(timer);controller.abort()}
  },[market,long,short,onData,attempt])
  return {data,error,retry:()=>retry(i=>i+1)}
}
function PairHistory({pair}: {pair:PairKey}) {
  const {t,language} = useLanguage()
  const {pct,date}=regional[language]
  const [hours,setHours]=useState(24)
  const {data,error,retry}=useHistory(pair)
  const points=data ? series(data,hours) : []
  const valid=points.flatMap(p=>p.rate===null?[]:[p.rate])
  const lo=Math.min(0,...valid), hi=Math.max(0,...valid)
  const y=(v:number)=>hi===lo?46:82-(v-lo)/(hi-lo)*72
  let streak=0
  for(let i=points.length-1;i>=0 && (points[i].rate ?? 0)>0;i--) streak++
  return <section className="pair-history"><label>{t("Funding farkı geçmişi")} <select value={hours} onChange={e=>setHours(Number(e.target.value))}><option value={24}>{t("24 saat")}</option><option value={168}>{t("7 gün")}</option></select></label>
    {error && <p role="status">{t(error)} <button onClick={retry}>{t("Tekrar dene")}</button></p>}
    {!data && !error && <p>{t("Geçmiş yükleniyor…")}</p>}
    {data && <>{valid.length>0 ? <>
      <p className="note">{t("Saatlik fark ·")} {pct.format(lo)} {t("ile")} {pct.format(hi)}</p>
      <svg role="img" aria-label={t("Saatlik short eksi long funding farkı")} viewBox="0 0 336 92" width="100%">
        <line x1="0" x2="336" y1={y(0)} y2={y(0)} stroke="#829198"/>
        {points.map((p,i)=>p.rate===null?null:<rect key={p.at} x={i*336/hours} width={Math.max(1,336/hours-1)} y={Math.min(y(0),y(p.rate))} height={Math.max(1,Math.abs(y(p.rate)-y(0)))} fill={p.rate>=0?"#a6e896":"#ffa4aa"}><title>{date(p.at)} · {pct.format(p.rate)}</title></rect>)}
      </svg><p className="chart-range"><span>{date(points[0].at)}</span><span>{date(points[points.length-1].at)}</span></p>
      <p className="note">{language==="en" ? `${valid.length}/${hours} matched hours · Positive streak at end: ${streak}h. Missing hours are blank.` : `${valid.length}/${hours} eşleşen saat · Pencere sonunda art arda pozitif: ${streak} saat. Eksik saatler boş bırakılır.`}</p>
    </>:<p>{t("Bu dönemde iki tarafın eşleşen ödeme kaydı yok.")}</p>}</>}
  </section>
}
export function OpportunityTools({pair,size,daily}: {pair:PairKey;size:number;daily:number}) {
  const {t,language,locale} = useLanguage()
  const {costs}=useContext(Model)
  const {usd}=regional[language]
  const expense=roundTrip(size,costs)
  const [open,setOpen]=useState(false)
  const [notice,setNotice]=useState("")
  function track() {
    const start=Date.now()
    const position:Paper={...pair,id:crypto.randomUUID(),start,size,costs:{...costs},daily,payments:{},checked:start,gap:false}
    try {persist(all=>[position,...all]);setNotice("Sanal pozisyon takibe eklendi.")}
    catch {setNotice("Tarayıcı bu pozisyonu kaydedemedi.")}
  }
  return <div className="scenario"><p>{t("Toplam tahmini masraf")} <strong>{usd.format(expense)}</strong></p>
    <p>{t("Başa baş")} <strong>{daily>0 ? (expense/daily).toLocaleString(locale,{maximumFractionDigits:2})+(language==="en"?" days":" gün") : t("Ulaşılamıyor")}</strong></p>
    <dl className="profits">{[1,7,30].map(d=><div key={d}><dt>{language==="en" ? d+"-day net" : d+" gün net"}</dt><dd>{usd.format(daily*d-expense)}</dd></div>)}</dl>
    <div className="scenario-actions"><button aria-expanded={open} onClick={()=>setOpen(!open)}>{t("Geçmiş")}</button><button onClick={track}>{t("Takibe al")}</button></div>
    {notice && <small role="status">{t(notice)}</small>}{open && <PairHistory pair={pair}/>}
  </div>
}
function Tracked({p}:{p:Paper}) {
  const {t,language} = useLanguage()
  const {usd,date}=regional[language]
  const [storageError,setStorageError]=useState("")
  const record=useCallback((h:History)=>{
    try {persist(all=>all.map(item=>item.id===p.id?observe(item,h):item))}
    catch {setStorageError("Ödeme kayıtları saklanamadı.")}
  },[p.id])
  const {data,error,retry}=useHistory(p,record)
  const gross=Object.values(p.payments).reduce((a,b)=>a+b,0)
  const cost=roundTrip(p.size,p.costs)
  const estimate=p.daily*(p.checked-p.start)/(24*HOUR)
  return <article className="track-row"><h3>{p.market} · {p.long} long / {p.short} short</h3>
    <p className="note">{language==="en" ? `Started ${date(p.start)} · ${usd.format(p.size)} per leg · Initial estimate ${usd.format(p.daily)} gross/day` : `${date(p.start)} başlangıç · Bacak başına ${usd.format(p.size)} · Başlangıç tahmini ${usd.format(p.daily)}/gün brüt`}</p>
    <p>{t("Geçen süre için beklenen net")} <b>{usd.format(estimate-cost)}</b> {t("· Gözlenen ödemelerle net")} <b>{usd.format(gross-cost)}</b></p>
    <p className="note">{Object.keys(p.payments).length} {t("bacak ödemesi · Brüt")} {usd.format(gross)} {t("· Açılış ve kapanış masrafı")} {usd.format(cost)} {t("· Son kontrol")} {date(p.checked)}</p>
    {p.gap && <p role="status">{t("Takipte geçmiş verinin kapsamadığı bir aralık var. Toplam yalnızca gözlenen ödemeleri içerir.")}</p>}
    {(!data || error) && <p role="status">{t(error || "Ödemeler kontrol ediliyor…")} {error && <button onClick={retry}>{t("Tekrar dene")}</button>}</p>}
    {storageError && <p role="alert">{t(storageError)}</p>}
    <button onClick={()=>{try{persist(all=>all.filter(item=>item.id!==p.id))}catch{setStorageError("Takip sonlandırılamadı.")}}}>{t("Takipten çıkar")}</button>
  </article>
}
export function PaperPositions() {
  const {t} = useLanguage()
  const raw=useSyncExternalStore(subscribe,read,()=>"[]")
  const list=positions(raw)
  return <section className="tracker"><h2>{t("Sanal pozisyonlar")}</h2>{list.length > 0 && <p className="note">{t("Bu tarayıcıda saklanır. Sabit USD nominaliyle, başlangıçtan sonraki yayımlanmış funding ödemeleri izlenir. Fiyat hareketi kaynaklı kâr/zarar hariçtir.")}</p>}
    {list.length ? list.map(p=><Tracked key={p.id} p={p}/>) : <p className="note">{t("Bir fırsat kartından “Takibe al” seçerek başlayın.")}</p>}</section>
}

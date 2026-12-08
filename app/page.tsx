"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { FeeInputs, OpportunityTools, PaperPositions, ResearchProvider } from "@/components/paper-dashboard"
import { LanguageMenu, useLanguage } from "@/components/language"
import ForgeHardwareHero from "@/components/ui/forge-hardware-hero"
import { Button } from "@/components/ui/button"
import { DevnetWalletPanel } from "@/components/devnet-wallet"
import { assets, type Snapshot } from "@/lib/venues/shared"

import type { calculateOpportunities } from "@/lib/arbitrage"

type Dashboard = Snapshot & { legUsd: number; opportunities: ReturnType<typeof calculateOpportunities> }
function formats(locale: string) {
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 3 })
  const spread = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 2 })
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 })
  const percent = new Intl.NumberFormat(locale, { style: "percent", signDisplay: "exceptZero", maximumFractionDigits: 5 })
  const compact = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 2 })
  const time = (ms: number | string) => new Date(ms).toLocaleString(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
  return {money, spread, number, percent, compact, time}
}
const regional = {tr:formats("tr-TR"), en:formats("en-US")}

function UpdatedAt({ value }: { value: string }) {
  const {t,language,locale} = useLanguage()
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5000)
    return () => clearInterval(timer)
  }, [])
  const minutes = Math.max(0, Math.floor((now - Date.parse(value)) / 60000))
  const relative = new Intl.RelativeTimeFormat(locale)
  const {time} = regional[language]
  const label = minutes < 1 ? t("Az önce") : minutes < 60 ? relative.format(-minutes,"minute") : relative.format(-Math.floor(minutes/60),"hour")
  return <time dateTime={value} title={time(value)}>{label}</time>
}

function Rate({ value }: { value?: number | null }) {
  const {language,t} = useLanguage()
  if (value == null) return <span className="muted" aria-label={t("Funding verisi yok")}>—</span>
  const tone = value < 0 ? "long" : value > 0 ? "short" : "muted"
  return <span className={tone}>{regional[language].percent.format(value)}</span>
}

export default function Radar() {
  const {t,language} = useLanguage()
  const {money,spread,number,compact,time}=regional[language]
  const [data, setData] = useState<Dashboard>()
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState("")
  const [filter, setFilter] = useState("Tümü")
  const [legUsd, setLegUsd] = useState(1000)
  const [custom, setCustom] = useState(false)
  const [draft, setDraft] = useState("")
  const amount = Number(draft.trim().replace(",", "."))
  const validAmount = /^\d+(?:[.,]\d+)?$/.test(draft.trim()) && amount > 0 && amount <= Number.MAX_SAFE_INTEGER
  const active = useRef<AbortController | null>(null)
  const refresh = useCallback(async () => {
    if (active.current) return
    const controller = new AbortController()
    active.current = controller
    setBusy(true)
    try {
      const response = await fetch("/api/arbitrage?legUsd=" + legUsd, { cache: "no-store", signal: controller.signal })
      if (!response.ok) throw new Error()
      const snapshot: Dashboard = await response.json()
      if (!controller.signal.aborted) { setData(snapshot); setError("") }
    } catch {
      if (!controller.signal.aborted) setError("Güncelleme başarısız. Yeniden deneyin.")
    } finally {
      if (active.current === controller) { active.current = null; setBusy(false) }
    }
  }, [legUsd])
  useEffect(() => {
    const initial = setTimeout(refresh, 0)
    const timer = setInterval(refresh, 45_000)
    return () => { clearTimeout(initial); clearInterval(timer); active.current?.abort(); active.current = null }
  }, [refresh])

  const rows = data?.venues.flatMap(v => v.markets.map(m => ({ ...m, venue: v.name }))) ?? []
  const visible = rows.filter(m => filter === "Tümü" || m.market === filter + "-PERP")
    .sort((a, b) => a.market.localeCompare(b.market) || a.venue.localeCompare(b.venue))

  const picks = data?.opportunities.filter(o => filter === "Tümü" || o.market === filter + "-PERP").slice(0, 3) ?? []
  const failures = data?.venues.filter(v => v.error) ?? []
  const comparable = assets.some(asset => (filter === "Tümü" || filter === asset) &&
    (data?.venues.filter(v => v.markets.some(m => m.market === asset + "-PERP" && m.funding8h != null)).length ?? 0) >= 2)
  return <ResearchProvider>
    <header className="mast"><div className="mast-inner">
      <a href="#" className="brand"><span className="radar" aria-hidden="true" />Zegex</a>
      <nav aria-label={t("Sayfa bölümleri")}><a href="#firsatlar">{t("Fırsatlar")}</a><a href="#piyasalar">{t("Piyasalar")}</a><a href="#yontem">{t("Nasıl Çalışır?")}</a></nav>
      <LanguageMenu />
      <DevnetWalletPanel />
    </div></header>
    <ForgeHardwareHero filter={filter} onFilter={setFilter} opportunities={data?.opportunities} busy={busy} />
    <main className="shell">
      <div className="intro">
        <div className="sync"><div role="status"><small>{t("Son güncelleme")}</small>
          <span>{data ? <UpdatedAt value={data.fetchedAt} /> : t("Veri bekleniyor")}</span></div>
          <Button className="refresh" onClick={refresh} disabled={busy}><span aria-hidden="true">↻</span>{busy ? t("Yenileniyor…") : t("Yenile")}</Button>
        </div>
      </div>
      {error && <p className="alert" role="alert">{t(error)} {data && t("Önceki sorgu gösteriliyor.")}</p>}
      {failures.length > 0 && <p className="alert" role="status">{t("Veri alınamayan kaynaklar:")} {failures.map(v => v.name).join(", ")}.</p>}
      <div className="controls">

        <div className="amount-controls"><label className="position-size">{t("Bacak başına tutar")} <select value={custom ? "custom" : legUsd} onChange={e => {
          const useCustom = e.target.value === "custom"
          setCustom(useCustom)
          if (useCustom) setDraft(String(legUsd))
          else setLegUsd(Number(e.target.value))
        }}>
          {[100, 1000, 10000].map(n => <option key={n} value={n}>{number.format(n)} USD</option>)}
          <option value="custom">{t("Özel tutar")}</option>
        </select></label>
        {custom && <form onSubmit={e => { e.preventDefault(); if (validAmount) setLegUsd(amount) }}>
          <input aria-label={t("Özel tutar (USD)")} aria-invalid={draft !== "" && !validAmount} inputMode="decimal"
            value={draft} onChange={e => setDraft(e.target.value)} placeholder={language==="en"?"250.50":"250,50"} />
          <button disabled={!validAmount} type="submit">{t("Uygula")}</button>
          {draft !== "" && !validAmount && <small role="status">{t("Geçerli bir pozitif USD tutarı girin.")}</small>}
        </form>}</div><span className="interval">{t("45 sn otomatik yenileme")}</span>
      </div>
      <section id="firsatlar" aria-labelledby="picks-title">
        <div className="section-head"><h2 id="picks-title">{t("En iyi fırsatlar")}</h2></div>
        <FeeInputs />
        <div className="cards">{picks.map(o => <article className="card" key={o.market}>
          <div className="card-head"><h3><span className={'token token-' + o.market.split("-")[0]} aria-hidden="true">{({SOL:"≋",BTC:"₿",ETH:"♦"} as Record<string,string>)[o.market.split("-")[0]]}</span>{o.market}</h3>
            <span className="risk" title={`${t("Likidite riski")}: ${o.riskScore}/5`}><b>{o.riskScore <= 2 ? t("Düşük") : o.riskScore === 3 ? t("Orta") : t("Yüksek")}</b> risk</span></div>
          <p className="metric">{spread.format(o.annualFundingSpreadPct / 100)}</p><p className="metric-label">{t("Yıllık funding farkı")}</p>
          <div className="legs"><div><small className="long">↗ LONG</small><strong>{o.long.venue}</strong></div><span aria-hidden="true">⇄</span>
            <div><small className="short">↘ SHORT</small><strong>{o.short.venue}</strong></div></div>
          <dl className="profits">{([["Günlük",o.estimatedFundingUsd.daily],["Haftalık",o.estimatedFundingUsd.weekly],["Aylık",o.estimatedFundingUsd.monthly]] as const).map(([label,n]) => <div key={label}><dt>{t(label)} {t("brüt")}</dt><dd>{money.format(n)}</dd></div>)}</dl>
          {data && <OpportunityTools pair={{market:o.market,long:o.long.venue,short:o.short.venue}} size={data.legUsd} daily={o.estimatedFundingUsd.daily} />}
          <details className="funding-detail"><summary>{t("Detay")}</summary>
            <dl>{([["Long", o.long], ["Short", o.short]] as const).map(([side, leg]) =>
              <div key={side}><dt>{side} · {leg.venue}</dt><dd><Rate value={leg.funding8h} /> {t("/ 8 sa.")}</dd></div>)}</dl>
          </details>
        </article>)}</div>
        {!picks.length && <p className="empty">{busy && !data ? t("Funding farkları hesaplanıyor…") : comparable ? t("Bu seçim için pozitif funding farkı bulunamadı.") : t("Karşılaştırma için aynı markette en az iki kaynaktan funding verisi gerekiyor.")}</p>}
        {data && data.legUsd !== legUsd && <p className="note">{language === "en" ? `Estimates use ${number.format(data.legUsd)} USD per leg.` : `Tahmini kazançlar her bacakta ${number.format(data.legUsd)} USD pozisyon için hesaplanır.`}</p>}
      </section>
      <section id="piyasalar" aria-labelledby="market-title">
        <div className="section-head"><h2 id="market-title">{t("Funding karşılaştırması")}</h2><a href="/api/funding">{t("Ham veri ↗")}</a></div>
        {data && <div className="tablebox" role="region" aria-label={t("Venue funding karşılaştırması")} tabIndex={0}><table className="matrix">
          <thead><tr><th scope="col">Market</th><th scope="col">{t("Dönem")}</th>{data.venues.map(v => <th key={v.name} scope="col">{v.name}</th>)}</tr></thead>
          {assets.filter(asset => filter === "Tümü" || filter === asset).map(asset =>
            <tbody key={asset}>{(["funding8h", "annualized"] as const).map((field, index) => <tr key={field}>
              {index === 0 && <th scope="rowgroup" rowSpan={2}>{asset}-PERP</th>}
              <th scope="row">{index === 0 ? t("8 saat") : t("Yıllık")}</th>
              {data.venues.map(v => <td key={v.name}><Rate value={v.markets.find(m => m.market === asset + "-PERP")?.[field]} /></td>)}
            </tr>)}</tbody>)}
        </table></div>}
        <p className="note"><span className="long">{t("Negatif oran long lehine")}</span> · <span className="short">{t("Pozitif oran short lehine")}</span>{t(". Jupiter Perps borçlanma ücreti uygular.")}</p>
        <details className="funding-detail"><summary>{t("Fiyat, hacim ve açık pozisyon")}</summary>
        <div className="tablebox" role="region" aria-label={t("Piyasa verileri")} tabIndex={0}><table>
          <thead><tr>{["Market","Venue","Mark fiyatı","Açık pozisyon","24 sa. hacim","Oran zamanı"].map(h => <th key={h} scope="col">{t(h)}</th>)}</tr></thead>
          <tbody>{visible.map(m => <tr key={m.venue + m.market}><th scope="row">{m.market}</th><td>{m.venue}</td>
            <td>{m.markPrice != null ? number.format(m.markPrice) : m.referencePrice != null ? number.format(m.referencePrice) + " (ref.)" : "—"} {m.quote}</td>
            <td>{m.openInterestBase == null ? "—" : compact.format(m.openInterestBase) + " " + m.market.split("-")[0]}</td>
            <td>{m.volume24h == null ? "—" : compact.format(m.volume24h) + " " + m.quote}</td>
            <td>{m.rateAsOf == null ? "—" : time(m.rateAsOf)}</td>
          </tr>)}</tbody></table></div></details>
        {!visible.length && <p className="empty">{busy ? t("Piyasalar yükleniyor…") : t("Gösterilecek piyasa verisi yok.")}</p>}
      </section>
      <PaperPositions />
      <section id="yontem" className="method"><h2>{t("Nasıl Çalışır?")}</h2><div>
        <p>{language === "en" ? "Go long at the lower rate and short at the higher rate. Estimates assume constant rates and prices. Net returns include fees and slippage." : "Düşük oranda long, yüksek oranda short açılır. Tahminlerde oranlar ve fiyatlar sabit kabul edilir. Net getiriye ücretler ve kayma dahildir."}</p>
      </div></section>
    </main>
  </ResearchProvider>
}

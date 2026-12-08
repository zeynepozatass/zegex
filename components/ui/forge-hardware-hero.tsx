"use client"

import { Activity, ArrowRight, Crosshair, LayoutGrid } from "lucide-react"
import { MotionConfig, motion, useReducedMotion } from "motion/react"
import { useState } from "react"
import { useLanguage } from "@/components/language"
import { assets } from "@/lib/venues/shared"
import WorkshopLight from "./forge-workshop-light"

type Opportunity = {
  market: string
  annualFundingSpreadPct: number
  long: { venue: string; funding8h: number }
  short: { venue: string; funding8h: number }
}

type Props = {
  filter: string
  onFilter: (filter: string) => void
  opportunities?: Opportunity[]
  busy: boolean
}

export default function ForgeHardwareHero({ filter, onFilter, opportunities, busy }: Props) {
  const { language, locale, t } = useLanguage()
  const en = language === "en"
  const reduced = useReducedMotion()
  const [pointer, setPointer] = useState(false)
  const pick = opportunities?.find(o => filter === "Tümü" || o.market === filter + "-PERP")
  const spread = pick && new Intl.NumberFormat(locale, {style:"percent", maximumFractionDigits:2}).format(pick.annualFundingSpreadPct / 100)

  return <MotionConfig reducedMotion="user"><section className="forge-hero" onPointerEnter={e => setPointer(e.pointerType === "mouse")}>
    <WorkshopLight finePointer={pointer} reduceMotion={!!reduced} lit />
    <div className="forge-inner">
      <div className="forge-copy">
        <h1><span><b>Zegex</b></span></h1>
        <div className="forge-actions"><a href="#firsatlar">{t("Fırsatlar")} <ArrowRight size={17}/></a><a href="#piyasalar">{t("Funding karşılaştırması")}</a></div>
      </div>
      <div className="forge-bench">
        <div className="forge-picker" role="group" aria-label={t("Market seçimi")}><span><Crosshair size={15}/> {en ? "Market" : "Piyasa"}</span>
          {["Tümü", ...assets].map(market => <button key={market} aria-pressed={filter === market} onClick={() => onFilter(market)}>{market === "Tümü" && <LayoutGrid size={13}/>} {t(market)}</button>)}
        </div>
        <div className="forge-mat"><div className="forge-board">
          <div className="forge-plate" aria-live="polite">
            <p><Activity size={16}/> {en ? "Annual funding spread" : "Yıllık funding farkı"}</p>
            <motion.strong key={pick?.market ?? filter} initial={{opacity:0.6}} animate={{opacity:1}}>{spread ?? "—"}</motion.strong>
            <span>{pick?.market ?? (busy ? t("Veri bekleniyor") : en ? "No comparable pair" : "Karşılaştırılabilir çift yok")}</span>
          </div>
          {pick && <figure className="rate-chart">
            <figcaption>{en ? "8-hour funding rates" : "8 saatlik funding oranları"}</figcaption>
            {(["long", "short"] as const).map(side => {
              const rate = pick[side].funding8h
              const extent = Math.max(Math.abs(pick.long.funding8h), Math.abs(pick.short.funding8h))
              const width = extent ? 50 * Math.abs(rate) / extent : 0
              return <div key={side} className="rate-row">
                <div><span>{side.toUpperCase()} · {pick[side].venue}</span><b>{new Intl.NumberFormat(locale, {style:"percent", maximumFractionDigits:5, signDisplay:"exceptZero"}).format(rate)}</b></div>
                <div className="rate-track" aria-hidden="true"><i style={{left: rate < 0 ? (50-width)+"%" : "50%", width:width+"%"}} /></div>
              </div>
            })}
            <div className="rate-axis" aria-hidden="true"><span>−</span><span>0%</span><span>+</span></div>
          </figure>}
        </div></div>
      </div>
    </div>
  </section></MotionConfig>
}

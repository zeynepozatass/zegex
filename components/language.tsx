"use client"

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react"

const english: Record<string, string> = {
  "Sayfa bölümleri": "Page sections",
  "Fırsatlar": "Opportunities",
  "Piyasalar": "Markets",
  "Nasıl Çalışır?": "How it works",
  "Arbitraj radarı": "Funding arbitrage radar",
  "Solana perp piyasalarında long ve short funding farkları.": "Compare long and short funding rates across Solana perpetual markets.",
  "Son güncelleme": "Last updated",
  "Veri bekleniyor": "Waiting for data",
  "Yenileniyor…": "Refreshing…",
  "Yenile": "Refresh",
  "Güncelleme başarısız. Yeniden deneyin.": "Refresh failed. Try again.",
  "Önceki sorgu gösteriliyor.": "Showing the previous snapshot.",
  "Veri alınamayan kaynaklar:": "Unavailable sources:",
  "Market seçimi": "Market selection",
  "Tümü": "All",
  "Bacak başına tutar": "Amount per leg",
  "Özel tutar": "Custom amount",
  "Özel tutar (USD)": "Custom amount (USD)",
  "Uygula": "Apply",
  "Geçerli bir pozitif USD tutarı girin.": "Enter a valid positive USD amount.",
  "45 sn otomatik yenileme": "Auto-refresh every 45 seconds",
  "En iyi fırsatlar": "Top opportunities",
  "Yıllık funding farkına göre": "By annualized funding spread",
  "Likidite riski": "Liquidity risk",
  "Düşük": "Low",
  "Orta": "Medium",
  "Yüksek": "High",
  "Yıllık funding farkı": "Annualized funding spread",
  "Günlük": "Daily",
  "Haftalık": "Weekly",
  "Aylık": "Monthly",
  "brüt": "gross",
  "Detay": "Details",
  "/ 8 sa.": "/ 8h",
  "Funding farkları hesaplanıyor…": "Calculating funding spreads…",
  "Bu seçim için pozitif funding farkı bulunamadı.": "No positive funding spread for this selection.",
  "Karşılaştırma için aynı markette en az iki kaynaktan funding verisi gerekiyor.": "A comparison needs funding data from at least two venues for the same market.",
  "Funding karşılaştırması": "Funding comparison",
  "Ham veri ↗": "Raw data ↗",
  "Venue funding karşılaştırması": "Venue funding comparison",
  "Dönem": "Period",
  "8 saat": "8 hours",
  "Yıllık": "Annual",
  "Negatif oran long lehine": "Negative rates favor longs",
  "Pozitif oran short lehine": "Positive rates favor shorts",
  ". Jupiter Perps borçlanma ücreti uygular.": ". Jupiter Perps charges a borrowing fee.",
  "Fiyat, hacim ve açık pozisyon": "Price, volume and open interest",
  "Piyasa verileri": "Market data",
  "Mark fiyatı": "Mark price",
  "Açık pozisyon": "Open interest",
  "24 sa. hacim": "24h volume",
  "Oran zamanı": "Rate timestamp",
  "Piyasalar yükleniyor…": "Loading markets…",
  "Gösterilecek piyasa verisi yok.": "No market data available.",
  "Aynı coin için düşük funding olan venue’da long, yüksek funding olan venue’da short açılır. Eşit büyüklükteki iki pozisyonun funding ödemeleri arasındaki fark tahmini kazancı oluşturur.": "For the same asset, go long on the venue with lower funding and short on the venue with higher funding. The difference in funding payments on two equally sized legs gives the estimated return.",
  "Yıllık fark, 8 saatlik net farkın 3 × 365 katıdır. Kazanç tahmininde fiyat ve oranlar sabit tutulur. Brüt tahminler funding ödemelerini, net tahminler ayrıca seçilen ücret ve kaymayı içerir. Likidite riski 1 (düşük) ile 5 (yüksek) arasındadır.": "The annualized spread is the eight-hour spread multiplied by 3 × 365. Estimates assume constant prices and rates. Gross estimates cover funding only. Net estimates include the selected fees and slippage. Liquidity risk ranges from 1 (low) to 5 (high).",
  "Funding verisi yok": "Funding data unavailable",
  "Az önce": "Just now",
  "Ücret ve kayma varsayımları": "Fee and slippage assumptions",
  "Her bacağın açılış ve kapanışına uygulanır. Başlangıç değerleri örnek senaryodur. 1 baz puan = %0,01.": "Applied when opening and closing each leg. Defaults are illustrative. One basis point equals 0.01%.",
  "Long işlem ücreti": "Long trading fee",
  "Short işlem ücreti": "Short trading fee",
  "İşlem başına kayma": "Slippage per fill",
  "Funding geçmişi güncellenemedi.": "Could not refresh funding history.",
  "Funding farkı geçmişi": "Funding spread history",
  "24 saat": "24 hours",
  "7 gün": "7 days",
  "Tekrar dene": "Retry",
  "Geçmiş yükleniyor…": "Loading history…",
  "Saatlik fark ·": "Hourly spread ·",
  "ile": "to",
  "Saatlik short eksi long funding farkı": "Hourly funding spread, short minus long",
  "Bu dönemde iki tarafın eşleşen ödeme kaydı yok.": "No matching settlements for the two legs in this period.",
  "Sanal pozisyon takibe eklendi.": "Paper position added.",
  "Tarayıcı bu pozisyonu kaydedemedi.": "This browser could not save the position.",
  "Toplam tahmini masraf": "Estimated round-trip cost",
  "Başa baş": "Break-even",
  "Ulaşılamıyor": "Unreachable",
  "Geçmiş": "History",
  "Takibe al": "Track position",
  "Ödeme kayıtları saklanamadı.": "Could not save settlement records.",
  "Geçen süre için beklenen net": "Expected net to date",
  "· Gözlenen ödemelerle net": "· Net from observed settlements",
  "bacak ödemesi · Brüt": "leg settlements · Gross",
  "· Açılış ve kapanış masrafı": "· Round-trip cost",
  "· Son kontrol": "· Last checked",
  "Takipte geçmiş verinin kapsamadığı bir aralık var. Toplam yalnızca gözlenen ödemeleri içerir.": "The available history has a gap. The total includes observed settlements only.",
  "Ödemeler kontrol ediliyor…": "Checking settlements…",
  "Takip sonlandırılamadı.": "Could not remove the position.",
  "Takipten çıkar": "Stop tracking",
  "Sanal pozisyonlar": "Paper positions",
  "Bu tarayıcıda saklanır. Sabit USD nominaliyle, başlangıçtan sonraki yayımlanmış funding ödemeleri izlenir. Fiyat hareketi kaynaklı kâr/zarar hariçtir.": "Saved in this browser. Published funding payments are tracked after entry using a fixed USD notional. Price gains and losses are excluded.",
  "Bir fırsat kartından “Takibe al” seçerek başlayın.": "Select “Track position” on an opportunity card to get started.",
  "Bakiye okunuyor…": "Reading balance…",
  "Devnet bakiyesi okunamadı.": "Could not read the devnet balance.",
  "Devnet bakiyesi ·": "Devnet balance ·",
  "Bakiyeyi yenile": "Refresh balance",
  "Cüzdanda devnet destekleyen bir hesap seçin.": "Select an account that supports devnet in your wallet.",
  "Bağlantı tamamlanamadı. Cüzdanı açıp yeniden deneyin.": "Connection failed. Open your wallet and try again.",
  "Bağlantı kapatılamadı. Yeniden deneyin.": "Could not disconnect. Try again.",
  "Cüzdan bağla": "Connect wallet",
  "Bağlantıyı kes": "Disconnect",
  "Test SOL bakiyenizi görmek için cüzdan seçin.": "Select a wallet to see your test SOL balance.",
  "Bu tarayıcıda devnet destekleyen cüzdan bulunamadı. Cüzdanınızın uygulama tarayıcısında açabilir veya bir Solana cüzdan uzantısını etkinleştirebilirsiniz.": "No devnet-compatible wallet was found in this browser. Open the radar in your wallet browser or enable a Solana wallet extension."
}

type Language = "tr" | "en"
const Context = createContext<{language: Language; change: (value: Language) => void}>({language:"en",change:()=>{}})
const preference = "funding-radar-ui-locale-v2"
let fallback: Language = "en"
function current(): Language {
  try { return (localStorage.getItem(preference) ?? fallback) === "tr" ? "tr" : "en" }
  catch { return fallback }
}
function subscribe(listener: () => void) {
  window.addEventListener("storage",listener)
  window.addEventListener(preference,listener)
  return () => {
    window.removeEventListener("storage",listener)
    window.removeEventListener(preference,listener)
  }
}

export function LanguageProvider({children}:{children:ReactNode}) {
  const language = useSyncExternalStore(subscribe,current,(): Language => "en")
  useEffect(() => { document.documentElement.lang = language }, [language])
  function change(value: Language) {
    fallback = value
    try { localStorage.setItem(preference,value) } catch { /* The in-memory choice still applies. */ }
    window.dispatchEvent(new Event(preference))
  }
  return <Context.Provider value={{language,change}}>{children}</Context.Provider>
}

export function useLanguage() {
  const {language,change}=useContext(Context)
  const locale=language==="en"?"en-US":"tr-TR"
  return {language,change,locale,t:(text:string)=>language==="en" ? english[text] ?? text : text}
}

export function LanguageMenu() {
  const {language,change}=useLanguage()
  return <select aria-label={language==="en"?"Interface language":"Arayüz dili"} className="language-menu"
    value={language} onChange={e=>change(e.target.value==="en"?"en":"tr")}>
    <option value="en" lang="en">English</option><option value="tr" lang="tr">Türkçe</option>
  </select>
}

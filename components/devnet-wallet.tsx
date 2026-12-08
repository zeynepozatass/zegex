"use client"

import { useEffect, useState } from "react"
import { useLanguage } from "@/components/language"
import { getWallets } from "@wallet-standard/app"
import type { Wallet, WalletAccount } from "@wallet-standard/base"
import type { StandardConnectFeature, StandardDisconnectFeature, StandardEventsFeature } from "@wallet-standard/features"

type DevnetWallet = Wallet & { features: StandardConnectFeature & StandardEventsFeature & Partial<StandardDisconnectFeature> }
const supportsDevnet = (w: Wallet): w is DevnetWallet =>
  w.chains.includes("solana:devnet") && "standard:connect" in w.features && "standard:events" in w.features
const devnetAccount = (accounts: readonly WalletAccount[]) => accounts.find(a => a.chains.includes("solana:devnet"))

function Balance({ address }: { address: string }) {
  const {t,locale} = useLanguage()
  const [revision, setRevision] = useState(0)
  const [message, setMessage] = useState<string | number>("Bakiye okunuyor…")
  useEffect(() => {
    const controller = new AbortController()
    async function read() {
      setMessage("Bakiye okunuyor…")
      try {
        const r = await fetch("/api/devnet/balance", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ address }), signal: controller.signal
        })
        if (!r.ok) throw new Error()
        const { lamports } = await r.json()
        if (!controller.signal.aborted) setMessage(lamports / 1e9)
      } catch {
        if (!controller.signal.aborted) setMessage("Devnet bakiyesi okunamadı.")
      }
    }
    void read()
    return () => controller.abort()
  }, [address, revision])
  return <><p className="wallet-address">{address}</p><p role="status">{t("Devnet bakiyesi ·")} {typeof message === "number" ? message.toLocaleString(locale,{maximumFractionDigits:9})+" SOL" : t(message)}</p>
    <button onClick={() => setRevision(v => v + 1)}>{t("Bakiyeyi yenile")}</button></>
}

export function DevnetWalletPanel() {
  const {t} = useLanguage()
  const [wallets, setWallets] = useState<DevnetWallet[]>([])
  const [wallet, setWallet] = useState<DevnetWallet>()
  const [address, setAddress] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  useEffect(() => {
    const registry = getWallets()
    const update = () => setWallets(registry.get().filter(supportsDevnet))
    update()
    const added = registry.on("register", update)
    const removed = registry.on("unregister", update)
    return () => { added(); removed() }
  }, [])
  useEffect(() => {
    if (!wallet) return
    const update = (accounts: readonly WalletAccount[]) => {
      const account = devnetAccount(accounts)
      setAddress(account?.address ?? "")
      if (!account) setWallet(undefined)
    }
    if (!wallets.includes(wallet)) { update([]); return }
    const stop = wallet.features["standard:events"].on("change", () => update(wallet.accounts))
    update(wallet.accounts)
    return stop
  }, [wallet, wallets])
  async function connect(w: DevnetWallet) {
    setBusy(true); setError("")
    try {
      const { accounts } = await w.features["standard:connect"].connect()
      const account = devnetAccount(accounts)
      if (!account) { setError("Cüzdanda devnet destekleyen bir hesap seçin."); return }
      setAddress(account.address); setWallet(w)
    } catch { setError("Bağlantı tamamlanamadı. Cüzdanı açıp yeniden deneyin.") }
    finally { setBusy(false) }
  }
  async function disconnect() {
    setBusy(true); setError("")
    try {
      await wallet?.features["standard:disconnect"]?.disconnect()
      setWallet(undefined); setAddress("")
    } catch { setError("Bağlantı kapatılamadı. Yeniden deneyin.") }
    finally { setBusy(false) }
  }
  return <details className="wallet"><summary>{wallet ? wallet.name + " · Devnet" : t("Cüzdan bağla")}</summary>
    <div className="wallet-content">
      <strong>Solana Devnet</strong>
      {wallet && address ? <><Balance key={address} address={address} /><button disabled={busy} onClick={disconnect}>{t("Bağlantıyı kes")}</button></> :
        <><p>{t("Test SOL bakiyenizi görmek için cüzdan seçin.")}</p>
          {wallets.length ? wallets.map((w,i) => <button key={w.name + i} disabled={busy} onClick={() => connect(w)}>{w.name}</button>) :
            <p>{t("Bu tarayıcıda devnet destekleyen cüzdan bulunamadı. Cüzdanınızın uygulama tarayıcısında açabilir veya bir Solana cüzdan uzantısını etkinleştirebilirsiniz.")}</p>}</>}
      {error && <p role="alert">{t(error)}</p>}
    </div>
  </details>
}

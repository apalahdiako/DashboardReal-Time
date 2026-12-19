'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { commissionSignal, toWibInput } from '@/lib/commission-dashboard'

const input = 'mt-1.5 min-h-11 w-full min-w-0 rounded-xl border border-[#dce1ef] bg-white px-3 py-2 text-sm font-semibold'

export default function TransactionForm() {
  const [timestamp, setTimestamp] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [savedWeek, setSavedWeek] = useState<number | null>(null)
  const pending = useRef<{ body: string; key: string } | null>(null)
  useEffect(() => { setTimestamp(toWibInput(Date.now())) }, [])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const values = { donor: fields.get('donor'), donorCode: fields.get('donorCode'), timestamp, tm: Number(fields.get('tm')), amount: Number(fields.get('amount')), category: fields.get('category') }
    const body = JSON.stringify(values)
    setBusy(true)
    setError('')
    setSavedWeek(null)
    try {
      if (pending.current?.body !== body) pending.current = { body, key: crypto.randomUUID() }
      const response = await fetch('/dashboard-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Commission-Request': 'entry' },
        body: JSON.stringify({ ...values, key: pending.current.key }),
      })
      const result = await response.json()
      if (!response.ok) {
        setError(result.error ?? 'Transaksi belum tersimpan.')
        return
      }
      pending.current = null
      form.reset()
      setTimestamp(toWibInput(Date.now()))
      setSavedWeek(result.week)
      try { localStorage.setItem(commissionSignal, String(Date.now())) } catch { /* Polling still refreshes the dashboard. */ }
    } catch {
      setError('Penyimpanan belum dapat dikonfirmasi. Coba lagi dengan data yang sama.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save}>
      <h2 className="text-xl font-extrabold">Detail transaksi</h2>
      <p className="mt-1 text-sm font-semibold text-[#525b75]">Semua kolom wajib diisi. Nominal komisi diinput manual, bukan dihitung dari TM.</p>
      <fieldset disabled={busy} className="mt-5 grid min-w-0 gap-4 sm:grid-cols-2">
        <label className="min-w-0 text-sm font-extrabold">Nama customer<input name="donor" className={input} maxLength={120} required /></label>
        <label className="min-w-0 text-sm font-extrabold">ID customer<input name="donorCode" className={input} maxLength={120} required aria-describedby="customer-id-hint" /><span id="customer-id-hint" className="mt-1 block font-semibold text-[#525b75]">Gunakan ID yang sama untuk customer yang sama.</span></label>
        <label className="min-w-0 text-sm font-extrabold">Tanggal dan waktu (WIB)<input name="timestamp" className={input} type="datetime-local" value={timestamp} onChange={event => setTimestamp(event.target.value)} required /></label>
        <label className="min-w-0 text-sm font-extrabold">TM<input name="tm" className={input} type="number" min={0} max={1_000_000} step={1} required /></label>
        <label className="min-w-0 text-sm font-extrabold">Nominal komisi (Rp)<input name="amount" className={input} type="number" min={0} max={1_000_000_000_000} step={1} required /></label>
        <label className="min-w-0 text-sm font-extrabold">Kategori<select name="category" className={input} defaultValue="d"><option value="d">Komisi D</option><option value="other">Komisi lainnya</option></select></label>
      </fieldset>
      {error && <p role="alert" className="mt-4 rounded-xl bg-[#fbe5e6] p-3 text-sm font-bold text-[#862934]">{error}</p>}
      {savedWeek !== null && <div className="mt-4 rounded-xl bg-[#eaf6d6] p-3 text-sm font-bold text-[#34540d]"><p role="status">Transaksi tersimpan dan terkonfirmasi.</p><a href={`/?week=${savedWeek}#transactions`} className="inline-flex min-h-11 items-center underline underline-offset-4">Lihat periode transaksi di dasbor →</a></div>}
      <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#e5e7f2] pt-4">
        <button type="submit" disabled={busy} className="min-h-11 rounded-full bg-[#171923] px-5 text-sm font-extrabold text-white hover:bg-[#2c3144] disabled:bg-[#525b75]">{busy ? 'Menyimpan…' : 'Simpan transaksi'}</button>
        <p className="text-sm font-semibold text-[#525b75]">Disimpan langsung ke Payload sebagai transaksi terkonfirmasi.</p>
      </div>
    </form>
  )
}

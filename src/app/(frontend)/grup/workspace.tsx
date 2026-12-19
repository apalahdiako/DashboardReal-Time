'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { DAY, zone } from '@/lib/commission-dashboard'
import type { GroupMessage } from '@/lib/team-report'

const panel = 'rounded-[24px] border border-white bg-[#fafbfe] p-4 shadow-sm sm:p-5'
const field = 'mt-1.5 min-h-11 w-full rounded-xl border border-[#dce1ef] bg-white px-3 py-2 text-sm font-semibold'
const primary = 'inline-flex min-h-11 items-center justify-center rounded-full bg-[#171923] px-4 text-sm font-extrabold text-white hover:bg-[#323750] disabled:bg-[#525b75]'
const secondary = 'inline-flex min-h-11 items-center justify-center rounded-full border border-[#dce1ef] bg-white px-3 text-sm font-extrabold text-[#283559] hover:bg-[#eef1ff] disabled:text-[#59647b]'
const day = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: zone })
const stamp = new Intl.DateTimeFormat('id-ID', { dateStyle: 'short', timeStyle: 'short', timeZone: zone })

export default function GroupWorkspace({ currentStart, initialWeek }: { currentStart: number; initialWeek: number }) {
  const [week, setWeek] = useState(initialWeek)
  const [page, setPage] = useState(1)
  const [refresh, setRefresh] = useState(0)
  const [feed, setFeed] = useState<{ messages: GroupMessage[]; hasNextPage: boolean } | null>(null)
  const [feedError, setFeedError] = useState('')
  const [signedOut, setSignedOut] = useState(false)
  const [draft, setDraft] = useState('')
  const [expected, setExpected] = useState('')
  const [note, setNote] = useState('')
  const [preview, setPreview] = useState('')
  const [chatError, setChatError] = useState('')
  const [reportError, setReportError] = useState('')
  const [notice, setNotice] = useState('')
  const [manualCopy, setManualCopy] = useState('')
  const [busy, setBusy] = useState<'chat' | 'preview' | 'report' | null>(null)
  const start = currentStart - week * 7 * DAY

  useEffect(() => {
    const controller = new AbortController()
    let checking = false
    async function load() {
      if (checking || document.hidden || controller.signal.aborted) return
      checking = true
      try {
        const response = await fetch(`/grup-data?page=${page}`, { cache: 'no-store', signal: controller.signal })
        const data = await response.json()
        if (controller.signal.aborted) return
        if (response.status === 401) { setSignedOut(true); setFeed(null); setPreview('') }
        if (!response.ok) throw new Error(data.error)
        setSignedOut(false)
        setFeed(data)
        setFeedError('')
      } catch (error) {
        if (!controller.signal.aborted) setFeedError(error instanceof Error ? error.message : 'Chat belum dapat dimuat.')
      } finally { checking = false }
    }
    void load()
    const timer = window.setInterval(load, 5000)
    document.addEventListener('visibilitychange', load)
    return () => {
      controller.abort()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', load)
    }
  }, [page, refresh])

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setManualCopy('')
      setNotice('Teks disalin.')
    } catch {
      setManualCopy(text)
      setNotice('Clipboard tidak tersedia. Salin teks di kotak berikut secara manual.')
    }
  }

  async function post(action: 'chat' | 'preview' | 'report') {
    if (busy || signedOut) return
    setBusy(action)
    setNotice('')
    const errorTo = action === 'chat' ? setChatError : setReportError
    errorTo('')
    try {
      const response = await fetch('/grup-data', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Influency-Request': 'team' }, body: JSON.stringify(action === 'chat'
        ? { action, body: draft }
        : { action, start, expected: expected === '' ? null : Number(expected), note, preview }) })
      const data = await response.json()
      if (response.status === 409) setPreview('')
      if (response.status === 401) { setSignedOut(true); setFeed(null); setPreview('') }
      if (!response.ok) throw new Error(data.error)
      if (action === 'preview') {
        setPreview(data.body)
      } else {
        if (action === 'chat') setDraft('')
        else { setPreview(''); setNote('') }
        setFeed(previous => ({
          messages: [data.message, ...(page === 1 ? previous?.messages ?? [] : [])].slice(0, 30),
          hasNextPage: page === 1 && Boolean(previous?.hasNextPage || previous?.messages.length === 30),
        }))
        setPage(1)
        setRefresh(value => value + 1)
        setNotice(action === 'report' ? 'Laporan terkirim ke grup.' : 'Pesan terkirim.')
      }
    } catch (error) {
      errorTo(error instanceof Error ? error.message : 'Permintaan gagal.')
    } finally { setBusy(null) }
  }

  function changePage(next: number) {
    setFeed(null)
    setPage(next)
  }

  return <>
    <p role="status" className="mt-2 text-sm font-bold text-[#344216]">{notice}</p>
    {manualCopy && !signedOut && <label className={`mt-4 block text-sm font-extrabold ${panel}`}>Teks untuk disalin<textarea readOnly value={manualCopy} onFocus={event => event.target.select()} className={field} rows={4} /><button type="button" className={secondary} onClick={() => setManualCopy('')}>Tutup kotak salin</button></label>}
    <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
      <section className={panel}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><h2 className="text-xl font-extrabold tracking-tight">Chat tim</h2><p className="mt-1 text-sm font-semibold text-[#525b75]">Diskusikan laporan dan referensi transaksi di sini.</p></div>
          {Boolean(feed?.messages.length) && <button type="button" className={secondary} onClick={() => void copy([...(feed?.messages ?? [])].reverse().map(message => `${message.authorName} · ${stamp.format(new Date(message.createdAt))} WIB\n${message.body}`).join('\n\n'))}>Salin chat halaman ini</button>}
        </div>
        {feedError && <p role="status" className="mt-3 rounded-xl bg-[#fbe5e6] p-3 text-sm font-bold text-[#862934]">{feedError} {signedOut && <a className="inline-flex min-h-11 items-center underline" href="/login?next=grup">Login pengguna</a>}</p>}
        <ol aria-label="Pesan grup, terbaru dulu" className="mt-4 grid max-h-[540px] gap-2 overflow-y-auto rounded-xl bg-[#eff1f8] p-3">
          {!feed?.messages.length && <li className="p-6 text-center text-sm font-bold text-[#525b75]">{signedOut ? 'Chat dikunci sampai Anda masuk lagi.' : feed ? 'Belum ada pesan di halaman ini.' : feedError ? 'Coba muat kembali setelah koneksi pulih.' : 'Memuat chat…'}</li>}
          {feed?.messages.map(message => <li className={`rounded-xl border p-3 ${message.kind === 'report' ? 'border-[#d8e6b8] bg-[#f4f9e8]' : 'border-[#e5e8f1] bg-white'}`} key={message.id}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <p className="break-all text-sm font-extrabold">{message.authorName}</p>
              <time dateTime={message.createdAt} className="text-sm font-semibold text-[#525b75]">{stamp.format(new Date(message.createdAt))} WIB</time>
            </div>
            {message.kind === 'report' && <span className="mt-2 inline-block rounded-full bg-[#e2efc1] px-2.5 py-1 text-xs font-extrabold text-[#344216]">Laporan komisi</span>}
            <p className="mt-2 text-sm leading-6 break-words whitespace-pre-wrap">{message.body}</p>
            <button type="button" className="mt-1 min-h-11 rounded-lg px-2 text-sm font-extrabold text-[#354a89] hover:bg-[#edf0fa]" onClick={() => void copy(message.body)}>Salin {message.kind === 'report' ? 'laporan' : 'pesan'}</button>
          </li>)}
        </ol>
        {(page > 1 || feed?.hasNextPage) && !signedOut && <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className={secondary} disabled={page === 1} onClick={() => changePage(page - 1)}>Lebih baru</button>
          <button type="button" className={secondary} disabled={!feed?.hasNextPage || page >= 99999} onClick={() => changePage(page + 1)}>Lebih lama</button>
        </div>}
        <form className="mt-4" onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); void post('chat') }}>
          <label className="block text-sm font-extrabold">Tulis pesan<textarea className={field} rows={3} maxLength={3000} placeholder="Tulis catatan atau pertanyaan untuk tim…" value={draft} onChange={event => setDraft(event.target.value)} disabled={signedOut || busy === 'chat'} /></label>
          {chatError && <p role="alert" className="mt-1 text-sm font-bold text-[#862934]">{chatError}</p>}
          <button className={`${primary} mt-2`} disabled={Boolean(busy) || signedOut || !draft.trim()}>{busy === 'chat' ? 'Mengirim…' : 'Kirim pesan'}</button>
        </form>
      </section>
      <section className={panel}>
        <h2 className="text-xl font-extrabold tracking-tight">Bagikan laporan</h2>
        <p className="mt-1 text-sm font-semibold text-[#525b75]">Ambil total terkonfirmasi dari dasbor. Laporan tidak menyertakan nama atau ID customer.</p>
        <form className="mt-4 grid gap-3" onSubmit={event => { event.preventDefault(); void post('preview') }}>
          <fieldset disabled={Boolean(busy) || signedOut} className="grid min-w-0 gap-3">
            <label className="text-sm font-extrabold">Periode laporan<select value={week} className={field} onChange={event => { setWeek(Number(event.target.value)); setPreview('') }}>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, ...(initialWeek > 8 ? [initialWeek] : [])].map(value => {
                const first = currentStart - value * 7 * DAY
                return <option value={value} key={value}>{day.format(first)} – {day.format(first + 6 * DAY)}</option>
              })}
            </select></label>
            <label className="text-sm font-extrabold">Nominal pembanding (opsional)<input className={field} type="number" min={0} max={1_000_000_000_000} step={1} value={expected} onChange={event => { setExpected(event.target.value); setPreview('') }} placeholder="Rp" /></label>
            <label className="text-sm font-extrabold">Catatan (opsional)<textarea className={field} rows={3} maxLength={1000} value={note} onChange={event => { setNote(event.target.value); setPreview('') }} /></label>
          </fieldset>
          <button className={`${secondary} justify-self-start`} disabled={Boolean(busy) || signedOut}>{busy === 'preview' ? 'Menghitung…' : 'Buat pratinjau'}</button>
        </form>
        {reportError && <p role="alert" className="mt-3 text-sm font-bold text-[#862934]">{reportError}</p>}
        {preview && !signedOut && <div className="mt-4 rounded-xl border border-[#d8e6b8] bg-[#f4f9e8] p-3">
          <h3 className="text-sm font-extrabold">Pratinjau laporan</h3>
          <p className="mt-2 text-sm leading-6 break-words whitespace-pre-wrap">{preview}</p>
          <div className="mt-3 flex flex-wrap gap-2"><button type="button" className={secondary} onClick={() => void copy(preview)}>Salin laporan</button><button type="button" className={primary} disabled={Boolean(busy)} onClick={() => void post('report')}>{busy === 'report' ? 'Mengirim…' : 'Kirim ke grup'}</button></div>
        </div>}
      </section>
    </div>
  </>
}

'use client'

import { useState, type FormEvent } from 'react'

const field = 'mt-1.5 min-h-11 w-full rounded-xl border border-[#dce1ef] bg-white px-3 text-sm'
const button = 'inline-flex min-h-11 items-center justify-center rounded-full bg-[#171923] px-5 text-sm font-extrabold text-white hover:bg-[#323750] disabled:bg-[#525b75]'

export default function AccountForm({ name, destination }: { name: string | null; destination: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const fields = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/team-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Influency-Request': 'team' },
        body: JSON.stringify(name ? { action: 'logout' } : { action: 'login', email: fields.get('email'), password: fields.get('password') }),
      })
      if (!response.ok) {
        setError((await response.json()).error)
        return
      }
      window.location.replace(name ? '/login' : destination)
    } catch {
      setError('Koneksi terputus. Coba lagi.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <h2 className="break-words text-xl font-extrabold">{name ? `Masuk sebagai ${name}` : 'Masuk ke ruang kerja'}</h2>
      {!name && <fieldset disabled={busy} className="grid gap-4">
        <label className="text-sm font-bold">Email<input className={field} type="email" name="email" autoComplete="username" maxLength={254} required /></label>
        <label className="text-sm font-bold">Kata sandi<input className={field} type="password" name="password" autoComplete="current-password" required /></label>
      </fieldset>}
      {error && <p className="rounded-xl bg-[#fbe5e6] p-3 text-sm font-bold text-[#862934]" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        {name && <a href={destination} className="inline-flex min-h-11 items-center rounded-full bg-[#dce4fe] px-4 text-sm font-extrabold text-[#243876]">Lanjutkan</a>}
        <button className={button} disabled={busy}>{busy ? 'Memproses…' : name ? 'Keluar' : 'Masuk'}</button>
      </div>
      {!name && <p className="text-sm font-semibold text-[#525b75]">Akun dibuat oleh pengelola. Tidak ada pendaftaran publik.</p>}
    </form>
  )
}

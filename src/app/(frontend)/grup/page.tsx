import type { Metadata } from 'next'
import { appAuth } from '@/lib/app-auth'
import { weekStart } from '@/lib/commission-dashboard'
import GroupWorkspace from './workspace'

export const metadata: Metadata = { title: 'Grup Komisi — Influency', robots: { index: false } }

export default async function GroupPage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const [params, user] = await Promise.all([searchParams, appAuth.currentUser()])
  const raw = params.week
  const week = raw && /^(0|[1-9]\d{0,2})$/.test(raw) && Number(raw) <= 520 ? Number(raw) : 0
  return (
    <main lang="id" className="min-h-screen bg-[#ebedf7] px-4 py-6 font-sans text-[#151721] sm:px-8 sm:py-9">
      <div className="mx-auto max-w-6xl">
        <nav aria-label="Navigasi grup" className="flex flex-wrap justify-between gap-2">
          <a href="/" className="inline-flex min-h-11 items-center rounded-full bg-[#fafbfe] px-4 text-sm font-extrabold hover:bg-white">← Kembali ke dasbor</a>
          <a href="/login?next=grup" className="inline-flex min-h-11 items-center rounded-full bg-[#fafbfe] px-4 text-sm font-extrabold hover:bg-white">{user ? 'Akun tim' : 'Login pengguna'}</a>
        </nav>
        <header className="mt-4 rounded-[24px] border border-[#e8ff92] bg-gradient-to-br from-[#efffc1] to-[#caf82c] px-5 py-6 sm:p-8">
          <p className="text-sm font-extrabold tracking-wider text-[#344216]">INFLUENCY / GRUP PRIVAT</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Grup Komisi</h1>
          <p className="mt-2 text-sm font-semibold text-[#344216]">Bagikan laporan mingguan, salin chat, dan bahas selisih bersama tim.</p>
        </header>
        {user ? <GroupWorkspace currentStart={weekStart(Date.now())} initialWeek={week} /> : (
          <section className="mt-4 rounded-[24px] border border-white bg-[#fafbfe] p-5 sm:p-8">
            <h2 className="text-xl font-extrabold">Masuk untuk membuka grup</h2>
            <p className="mt-2 text-sm font-semibold text-[#525b75]">Chat dan laporan hanya dapat dilihat oleh anggota tim.</p>
            <a href="/login?next=grup" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[#d7e0fe] px-4 text-sm font-extrabold text-[#243876]">Login pengguna</a>
          </section>
        )}
      </div>
    </main>
  )
}

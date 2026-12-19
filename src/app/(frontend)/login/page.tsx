import type { Metadata } from 'next'
import { appAuth } from '@/lib/app-auth'
import AccountForm from './account-form'

export const metadata: Metadata = { title: 'Login Pengguna — Influency', robots: { index: false } }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [{ next }, user] = await Promise.all([searchParams, appAuth.currentUser()])
  const destination = next === 'grup' ? '/grup' : next === 'input' ? '/input-transaksi' : '/'
  return (
    <main lang="id" className="min-h-screen bg-[#ebedf7] px-4 py-8 font-sans text-[#151721] sm:px-8 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <a href="/" className="inline-flex min-h-11 items-center rounded-full border border-white bg-[#fafbfe] px-4 text-sm font-extrabold hover:bg-white">← Kembali ke dasbor</a>
        <div className="mt-5 grid overflow-hidden rounded-[26px] border border-white bg-[#fafbfe] shadow-sm sm:grid-cols-2">
          <header className="relative isolate overflow-hidden bg-gradient-to-br from-[#efffc1] to-[#caf82c] p-6 sm:p-9">
            <svg aria-hidden="true" viewBox="0 0 200 200" className="absolute -right-16 -bottom-16 -z-10 w-64 text-[#7da713]/30" fill="none" stroke="currentColor"><circle cx="100" cy="100" r="98"/><circle cx="100" cy="100" r="80"/><circle cx="100" cy="100" r="62"/><circle cx="100" cy="100" r="44"/></svg>
            <p className="text-sm font-extrabold tracking-wider text-[#344216]">INFLUENCY / RUANG KERJA</p>
            <h1 className="mt-6 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{user ? 'Akun tim' : 'Login pengguna'}</h1>
            <p className="mt-3 max-w-xs text-sm font-semibold leading-6 text-[#344216]">Akses dasbor, input transaksi, dan ruang diskusi laporan dengan akun tim.</p>
          </header>
          <section className="p-6 sm:p-9">
            <AccountForm name={user?.name ?? null} destination={destination} />
          </section>
        </div>
      </div>
    </main>
  )
}

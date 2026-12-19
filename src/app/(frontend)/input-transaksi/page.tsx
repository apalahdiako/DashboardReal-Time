import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import config from '@/payload.config'
import TransactionForm from './transaction-form'

export const metadata: Metadata = { title: 'Input Transaksi — Influency', robots: { index: false } }

export default async function InputPage() {
  const requestHeaders = await headers()
  let access: 'allowed' | 'locked' | 'unavailable' = 'unavailable'
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: requestHeaders })
    access = user?.collection === 'admins' ? 'allowed' : 'locked'
  } catch {
    // Avoid exposing service errors or session details.
  }
  return (
    <main lang="id" className="min-h-screen bg-[#ebedf7] px-4 py-6 font-sans text-[#151721] sm:px-8 sm:py-10">
      <div className="mx-auto max-w-4xl">
        <a href="/" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white bg-[#fafbfe] px-4 text-sm font-extrabold hover:bg-white"><span aria-hidden="true">←</span> Kembali ke dasbor</a>
        <header className="mt-6 rounded-[24px] border border-[#e8ff92] bg-gradient-to-br from-[#efffc1] to-[#caf82c] p-5 sm:p-8">
          <p className="text-sm font-extrabold tracking-wider text-[#304016]">INFLUENCY / RUANG KERJA KOMISI</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Input Transaksi</h1>
          <p className="mt-2 text-sm font-semibold text-[#304016]">Catat customer, tanggal, TM, dan nominal komisi dalam satu langkah.</p>
        </header>
        <section className="mt-4 rounded-[24px] border border-white bg-[#fafbfe] p-5 shadow-sm sm:p-8">
          {access === 'allowed' ? <TransactionForm /> : <>
            <h2 className="text-xl font-extrabold">{access === 'locked' ? 'Masuk untuk mencatat transaksi' : 'Sesi admin belum dapat diperiksa'}</h2>
            <p className="mt-2 text-sm font-semibold text-[#525b75]">{access === 'locked' ? 'Gunakan akun admin CMS, lalu kembali ke halaman ini.' : 'Coba muat ulang halaman dalam beberapa saat.'}</p>
            <a href={access === 'locked' ? '/admin' : '/input-transaksi'} className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[#d7e0fe] px-4 text-sm font-extrabold text-[#243876]">{access === 'locked' ? 'Buka Admin CMS' : 'Muat ulang'}</a>
          </>}
        </section>
      </div>
    </main>
  )
}

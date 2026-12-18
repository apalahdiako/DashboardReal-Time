import type { Metadata } from 'next'
import Dashboard from './dashboard'

export const metadata: Metadata = {
  title: 'Komisi D — Influency',
  description: 'Dasbor operasional komisi dan transaksi Influency.',
}

export default function HomePage() {
  return <Dashboard />
}

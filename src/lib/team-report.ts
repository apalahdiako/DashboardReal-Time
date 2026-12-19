import { DAY, summarize, zone, type DashboardRow } from './commission-dashboard'

export type GroupMessage = {
  id: string | number
  kind: 'chat' | 'report'
  authorName: string
  body: string
  createdAt: string
}

const idr = new Intl.NumberFormat('id-ID')
const period = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: zone })

export function formatCommissionReport(rows: DashboardRow[], start: number, expected: number | null, note: string) {
  const { total, d, donors } = summarize(rows)
  const confirmed = rows.filter(row => row.status === 'confirmed').length
  const delta = total - (expected ?? total)
  return [
    `Laporan komisi · ${period.format(start)} – ${period.format(start + 6 * DAY)} (WIB)`,
    `Total terkonfirmasi: Rp ${idr.format(total)}`,
    `Komisi D: Rp ${idr.format(d)} · Lainnya: Rp ${idr.format(total - d)}`,
    `Transaksi terkonfirmasi: ${idr.format(confirmed)} dari ${idr.format(rows.length)} · Customer aktif: ${idr.format(donors)}`,
    ...(expected === null ? [] : [
      `Nominal pembanding: Rp ${idr.format(expected)}`,
      delta === 0 ? 'Selisih: Rp 0 (cocok)' : `Selisih: Rp ${idr.format(Math.abs(delta))} (${delta > 0 ? 'laporan lebih tinggi' : 'laporan lebih rendah'})`,
    ]),
    ...(note ? [`\nCatatan: ${note}`] : []),
  ].join('\n')
}

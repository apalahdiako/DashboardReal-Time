export const DAY = 86_400_000
const WIB = 7 * 60 * 60 * 1000
export const zone = 'Asia/Jakarta'
export const commissionSignal = 'influency:commission-saved'
export const toWibInput = (timestamp: number) => new Date(timestamp + WIB).toISOString().slice(0, 16)

export function weekStart(now: number) {
  const local = new Date(now + WIB)
  const saturdayOffset = (local.getUTCDay() + 1) % 7
  return Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - saturdayOffset) - WIB
}

export type DashboardRow = {
  id: string | number
  reference: string
  donor: string
  donorCode: string
  occurredAt: string
  category: 'd' | 'other'
  amount: number
  tm?: number | null
  status: 'pending' | 'confirmed' | 'cancelled'
}

export type DashboardData = {
  start: number
  rows: DashboardRow[]
  previous: { total: number; donors: number; conversion: number | null }
  target: number | null
  syncedAt: string
}

export function summarize(rows: DashboardRow[]) {
  const confirmed = rows.filter(row => row.status === 'confirmed')
  const total = confirmed.reduce((sum, row) => sum + row.amount, 0)
  const d = confirmed.reduce((sum, row) => sum + (row.category === 'd' ? row.amount : 0), 0)
  return {
    total, d,
    donors: new Set(confirmed.map(row => row.donorCode.trim().toLowerCase())).size,
    conversion: rows.length ? confirmed.length / rows.length * 100 : null,
  }
}

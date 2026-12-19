import type { Payload } from 'payload'
import type { User } from '@/payload-types'
import { DAY, type DashboardRow } from './commission-dashboard'

export async function commissionRows(payload: Payload, user: User & { collection: 'users' }, start: number, end = start + 7 * DAY): Promise<DashboardRow[]> {
  const { docs } = await payload.find({
    collection: 'commissions',
    overrideAccess: false,
    user,
    depth: 0,
    pagination: false,
    sort: '-occurredAt',
    where: { occurredAt: { greater_than_equal: new Date(start).toISOString(), less_than: new Date(end).toISOString() } },
    select: { reference: true, donor: true, donorCode: true, occurredAt: true, category: true, amount: true, status: true, tm: true },
  })
  return docs
}

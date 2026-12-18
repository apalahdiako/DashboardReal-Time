import { getPayload } from 'payload'
import config from '@/payload.config'
import { DAY, weekStart, summarize, type DashboardData, type DashboardRow } from '@/lib/commission-dashboard'

const headers = { 'Cache-Control': 'private, no-store' }

export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get('week') ?? '0'
  if (!/^(0|[1-9]\d{0,2})$/.test(raw) || Number(raw) > 520) {
    return Response.json({ error: 'Periode tidak valid.' }, { status: 400, headers })
  }
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: request.headers })
    if (user?.collection !== 'admins') {
      return Response.json({ error: 'Masuk sebagai admin untuk melihat data.' }, { status: 401, headers })
    }

    const start = weekStart(Date.now()) - Number(raw) * 7 * DAY
    const [transactions, settings] = await Promise.all([
      payload.find({
        collection: 'commissions',
        overrideAccess: false,
        user,
        depth: 0,
        pagination: false,
        sort: '-occurredAt',
        where: {
          occurredAt: {
            greater_than_equal: new Date(start - 7 * DAY).toISOString(),
            less_than: new Date(start + 7 * DAY).toISOString(),
          },
        },
        select: { reference: true, donor: true, donorCode: true, occurredAt: true, category: true, amount: true, status: true },
      }),
      payload.findGlobal({ slug: 'commission-settings', overrideAccess: false, user, depth: 0 }),
    ])
    const rows: DashboardRow[] = transactions.docs
    const result: DashboardData = {
      start,
      rows: rows.filter(row => Date.parse(row.occurredAt) >= start),
      previous: summarize(rows.filter(row => Date.parse(row.occurredAt) < start)),
      target: settings.weeklyTarget ?? null,
      syncedAt: new Date().toISOString(),
    }
    return Response.json(result, { headers })
  } catch {
    return Response.json({ error: 'Sinkronisasi data gagal.' }, { status: 503, headers })
  }
}

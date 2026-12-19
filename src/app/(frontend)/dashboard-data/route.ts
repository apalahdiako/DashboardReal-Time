import { getPayload } from 'payload'
import config from '@/payload.config'
import { DAY, weekStart, summarize, toWibInput, type DashboardData, type DashboardRow } from '@/lib/commission-dashboard'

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
        select: { reference: true, donor: true, donorCode: true, occurredAt: true, category: true, amount: true, status: true, tm: true },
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

export async function POST(request: Request) {
  const fail = (error: string, status: number) => Response.json({ error }, { status, headers })
  if (request.headers.get('x-commission-request') !== 'entry' || request.headers.get('sec-fetch-site') === 'cross-site') {
    return fail('Permintaan tidak diizinkan.', 403)
  }
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: request.headers })
    if (user?.collection !== 'admins') return fail('Sesi admin tidak aktif. Masuk kembali melalui CMS.', 401)

    const raw = await request.text()
    if (raw.length > 4096) return fail('Data terlalu panjang.', 413)
    const input = (() => { try { return JSON.parse(raw) } catch { return null } })()
    if (!input || typeof input !== 'object' || Array.isArray(input)) return fail('Data transaksi tidak valid.', 400)
    const donor = typeof input.donor === 'string' ? input.donor.trim() : ''
    const donorCode = typeof input.donorCode === 'string' ? input.donorCode.trim() : ''
    if (!donor || !donorCode || donor.length > 120 || donorCode.length > 120) return fail('Isi nama dan ID customer, maksimal 120 karakter.', 400)
    const { tm, amount, category, timestamp, key } = input
    if (typeof tm !== 'number' || !Number.isSafeInteger(tm) || tm < 0 || tm > 1_000_000) return fail('TM harus berupa bilangan bulat dari 0 sampai 1.000.000.', 400)
    if (typeof amount !== 'number' || !Number.isSafeInteger(amount) || amount < 0 || amount > 1_000_000_000_000) return fail('Nominal komisi tidak valid.', 400)
    if (category !== 'd' && category !== 'other') return fail('Kategori komisi tidak valid.', 400)
    if (typeof key !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(key)) return fail('Referensi input tidak valid.', 400)
    const when = typeof timestamp === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(timestamp) ? Date.parse(`${timestamp}:00+07:00`) : NaN
    const now = Date.now()
    if (!Number.isFinite(when) || toWibInput(when) !== timestamp || when > now || when < weekStart(now) - 520 * 7 * DAY) return fail('Pilih tanggal dan waktu WIB yang valid dan tidak di masa depan.', 400)

    const reference = `TRX-${key}`
    const occurredAt = new Date(when).toISOString()
    try {
      await payload.create({ collection: 'commissions', overrideAccess: false, user, depth: 0, data: {
        reference, donor, donorCode, occurredAt, category, amount, tm, status: 'confirmed',
      } })
    } catch (error) {
      const { docs: [saved] } = await payload.find({ collection: 'commissions', overrideAccess: false, user, depth: 0, limit: 1, where: { reference: { equals: reference } } })
      if (!saved) throw error
      if (saved.donor !== donor || saved.donorCode !== donorCode || Date.parse(saved.occurredAt) !== when || saved.category !== category || saved.amount !== amount || saved.tm !== tm) return fail('Referensi ini sudah tersimpan dengan data berbeda.', 409)
    }
    return Response.json({ week: (weekStart(now) - weekStart(when)) / (7 * DAY) }, { status: 201, headers })
  } catch {
    return fail('Penyimpanan belum dapat dikonfirmasi. Coba lagi dengan data yang sama.', 503)
  }
}

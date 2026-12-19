import { getPayload } from 'payload'
import config from '@/payload.config'
import { appAuth } from '@/lib/app-auth'
import { commissionRows } from '@/lib/commission-query'
import { DAY, weekStart } from '@/lib/commission-dashboard'
import { formatCommissionReport, type GroupMessage } from '@/lib/team-report'
import { fail, json, readObject, teamWrite } from '@/lib/team-http'

export async function GET(request: Request) {
  try {
    const user = await appAuth.currentUser()
    if (!user) return fail('Masuk untuk melihat grup.', 401)
    const raw = new URL(request.url).searchParams.get('page') ?? '1'
    if (!/^[1-9]\d{0,4}$/.test(raw)) return fail('Halaman tidak valid.', 400)
    const payload = await getPayload({ config })
    const result = await payload.find({
      collection: 'group-messages', user, overrideAccess: false, depth: 0, sort: ['-createdAt', '-id'],
      limit: 30, page: Number(raw), select: { body: true, authorName: true, kind: true, createdAt: true },
    })
    const messages: GroupMessage[] = result.docs
    return json({ messages, hasNextPage: result.hasNextPage })
  } catch { return fail('Chat belum dapat dimuat.', 503) }
}

export async function POST(request: Request) {
  if (!teamWrite(request)) return fail('Permintaan tidak diizinkan.', 403)
  try {
    const user = await appAuth.currentUser()
    if (!user) return fail('Sesi habis. Masuk lagi sebelum mengirim.', 401)
    const input = await readObject(request)
    const action = input?.action
    if (!input || (action !== 'chat' && action !== 'preview' && action !== 'report')) return fail('Permintaan tidak valid.', 400)
    const payload = await getPayload({ config })
    let body: string
    if (action === 'chat') {
      body = typeof input.body === 'string' ? input.body.trim() : ''
      if (!body || body.length > 3000) return fail('Isi chat antara 1 dan 3.000 karakter.', 400)
    } else {
      const current = weekStart(Date.now())
      const start = input.start
      if (typeof start !== 'number' || !Number.isSafeInteger(start) || start > current || start < current - 520 * 7 * DAY || (current - start) % (7 * DAY) !== 0) return fail('Periode tidak valid.', 400)
      const expected = input.expected
      if (expected !== null && (typeof expected !== 'number' || !Number.isSafeInteger(expected) || expected < 0 || expected > 1_000_000_000_000)) return fail('Nominal pembanding tidak valid.', 400)
      const note = typeof input.note === 'string' ? input.note.trim() : ''
      if (note.length > 1000) return fail('Catatan maksimal 1.000 karakter.', 400)
      const rows = await commissionRows(payload, user, start)
      body = formatCommissionReport(rows, start, expected, note)
      if (action === 'preview') return json({ body })
      if (input.preview !== body) return fail('Data laporan berubah. Buat pratinjau baru sebelum mengirim.', 409)
    }
    const { id, createdAt, authorName, kind } = await payload.create({
      collection: 'group-messages', user, overrideAccess: false, depth: 0, context: { teamGroupPost: true },
      data: { body, kind: action === 'chat' ? 'chat' : 'report', author: user.id, authorName: user.name },
    })
    return json({ message: { id, body, createdAt, authorName, kind } satisfies GroupMessage }, 201)
  } catch { return fail('Permintaan belum dapat diproses. Periksa riwayat grup sebelum mencoba lagi.', 503) }
}

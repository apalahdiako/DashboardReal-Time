import { appAuth } from '@/lib/app-auth'
import { fail, json, readObject, teamWrite } from '@/lib/team-http'

export async function POST(request: Request) {
  if (!teamWrite(request)) return fail('Permintaan tidak diizinkan.', 403)
  const data = await readObject(request)
  if (data?.action === 'logout') {
    try { await appAuth.logout(request) } catch { /* Browser cookie has already been expired. */ }
    return json({ ok: true })
  }
  if (data?.action !== 'login') return fail('Permintaan tidak valid.', 400)
  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : ''
  const password = typeof data.password === 'string' ? data.password : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !password || password.length > 1024) {
    return fail('Isi email dan kata sandi yang valid.', 400)
  }
  try {
    if (await appAuth.login(email, password)) return json({ ok: true })
  } catch {
    // Do not disclose whether an account exists.
  }
  return fail('Tidak dapat masuk. Periksa kredensial atau coba lagi nanti.', 401)
}

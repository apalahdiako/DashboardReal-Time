import { cookies } from 'next/headers'
import { createPayloadRequestFromWebRequest, getPayload, logoutOperation } from 'payload'
import config from '@/payload.config'

export function createAppAuth(collection: 'users') {
  const cookie = 'app-session'
  const tokenHeaders = (token: string) => new Headers({ Authorization: `JWT ${token}` })
  const cookieOptions = {
    path: '/',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' || process.env.FIGMA === '1',
    sameSite: 'lax' as const,
  }
  async function currentUser() {
    const token = (await cookies()).get(cookie)?.value
    if (!token) return null
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: tokenHeaders(token) })
    return user?.collection === collection ? user : null
  }
  async function login(email: string, password: string) {
    const payload = await getPayload({ config })
    const result = await payload.login({ collection, data: { email, password }, depth: 0, overrideAccess: false })
    if (!result.token || !result.exp) return false
    ;(await cookies()).set(cookie, result.token, { ...cookieOptions, expires: new Date(result.exp * 1000) })
    return true
  }
  async function logout(request: Request) {
    const jar = await cookies()
    const token = jar.get(cookie)?.value
    jar.set(cookie, '', { ...cookieOptions, maxAge: 0 })
    if (!token) return
    const req = await createPayloadRequestFromWebRequest({ config, request: new Request(request.url, { headers: tokenHeaders(token) }), canSetHeaders: false })
    if (req.user?.collection === collection) {
      await logoutOperation({ req, collection: req.payload.collections[collection] })
    }
  }
  return { currentUser, login, logout }
}

export const appAuth = createAppAuth('users')

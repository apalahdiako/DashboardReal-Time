const headers = { 'Cache-Control': 'private, no-store' }

export const json = (data: unknown, status = 200) => Response.json(data, { headers, status })
export const fail = (error: string, status: number) => json({ error }, status)

export function teamWrite(request: Request) {
  return request.headers.get('x-influency-request') === 'team' &&
    request.headers.get('sec-fetch-site') !== 'cross-site' &&
    request.headers.get('content-type')?.split(';')[0] === 'application/json'
}

export async function readObject(request: Request): Promise<Record<string, unknown> | null> {
  const raw = await request.text()
  if (raw.length > 16_384) return null
  try {
    const result = JSON.parse(raw)
    return result && typeof result === 'object' && !Array.isArray(result) ? result : null
  } catch { return null }
}

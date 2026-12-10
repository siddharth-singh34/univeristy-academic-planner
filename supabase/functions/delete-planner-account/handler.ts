type AccountDeletionDependencies = {
  origins: ReadonlySet<string>
  authenticate: (token: string) => Promise<string | null>
  isRecent: (token: string) => Promise<boolean>
  remove: (owner: string) => Promise<void>
}

async function hasConfirmation(request: Request) {
  const reader = request.body?.getReader()
  if (!reader) return false
  const decoder = new TextDecoder()
  let bytes = 0
  let body = ''
  while (true) {
    const chunk = await reader.read()
    if (chunk.done) break
    bytes += chunk.value.byteLength
    if (bytes > 64) {
      await reader.cancel()
      return false
    }
    body += decoder.decode(chunk.value, { stream: true })
  }
  return body.trim() === '{"confirmation":"DELETE"}'
}

export function accountDeletionHandler(dependencies: AccountDeletionDependencies) {
  return async (request: Request) => {
    const origin = request.headers.get('Origin')
    if (!origin || !dependencies.origins.has(origin)) return new Response(null, { status: 403 })
    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
      'Cache-Control': 'no-store',
      'Vary': 'Origin',
    }
    const reply = (status: number, code: string) => Response.json({ code }, { status, headers })
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    if (request.method !== 'POST') return reply(405, 'method-not-allowed')

    const token = /^Bearer (\S+)$/.exec(request.headers.get('Authorization') ?? '')?.[1]
    if (!token) return reply(401, 'sign-in-required')
    try {
      if (!await hasConfirmation(request)) return reply(400, 'confirmation-required')
      const owner = await dependencies.authenticate(token)
      if (!owner) return reply(401, 'sign-in-required')
      if (!await dependencies.isRecent(token)) return reply(403, 'recent-sign-in-required')
      await dependencies.remove(owner)
      return new Response(null, { status: 204, headers })
    } catch {
      return reply(503, 'deletion-unavailable')
    }
  }
}

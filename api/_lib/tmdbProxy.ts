/**
 * TMDB proxy core. Kept free of Vercel and Redis specifics so it can be unit tested.
 *
 * The browser calls /api/tmdb?path=/person/123/combined_credits (plus any allowed params).
 * We check the path against an allowlist, look in the cache, and only call TMDB on a miss.
 * The TMDB token stays on the server.
 */

export const TMDB_BASE_URL = 'https://api.themoviedb.org/3'
export const CACHE_TTL_SECONDS = 7 * 24 * 60 * 60

/** The only TMDB endpoints the app needs (spec section 3). */
const ALLOWED_PATHS: RegExp[] = [
  /^\/search\/person$/,
  /^\/person\/\d+\/combined_credits$/,
  /^\/movie\/\d+\/credits$/,
  /^\/tv\/\d+\/aggregate_credits$/,
]

/** Query params we pass through. Anything else is dropped so it can't fragment the cache. */
const ALLOWED_PARAMS = ['query', 'page', 'include_adult', 'language'] as const

export interface Cache {
  get(key: string): Promise<unknown>
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>
}

export interface ProxyDeps {
  token: string | undefined
  cache: Cache | null
  fetchFn?: typeof fetch
}

export function isAllowedPath(path: string): boolean {
  return ALLOWED_PATHS.some((re) => re.test(path))
}

/** Builds the TMDB path + sorted query string. Also used as the cache key. */
export function buildRequestKey(path: string, params: URLSearchParams): string {
  const kept = new URLSearchParams()
  for (const name of [...ALLOWED_PARAMS].sort()) {
    const value = params.get(name)
    if (value !== null && value !== '') kept.set(name, value)
  }
  const qs = kept.toString()
  return qs ? `${path}?${qs}` : path
}

function json(body: unknown, status: number, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...headers },
  })
}

// Browsers may keep a successful answer for a day; the server cache holds it for 7.
const BROWSER_CACHE = 'public, max-age=86400'

export async function handleTmdbRequest(request: Request, deps: ProxyDeps): Promise<Response> {
  if (request.method !== 'GET') {
    return json({ error: 'Method not allowed' }, 405, { allow: 'GET' })
  }

  const url = new URL(request.url)
  const path = url.searchParams.get('path') ?? ''
  if (!isAllowedPath(path)) {
    return json({ error: 'Path not allowed' }, 400)
  }

  if (!deps.token) {
    return json({ error: 'Server is missing TMDB_TOKEN' }, 500)
  }

  const key = buildRequestKey(path, url.searchParams)
  const cacheKey = `tmdb:${key}`

  if (deps.cache) {
    try {
      const cached = await deps.cache.get(cacheKey)
      if (cached !== null && cached !== undefined) {
        return json(cached, 200, { 'x-cache': 'HIT', 'cache-control': BROWSER_CACHE })
      }
    } catch (err) {
      // A cache outage should not take the app down; fall through to TMDB.
      console.error('cache get failed', err)
    }
  }

  const fetchFn = deps.fetchFn ?? fetch
  let upstream: Response
  try {
    upstream = await fetchFn(`${TMDB_BASE_URL}${key}`, {
      headers: { authorization: `Bearer ${deps.token}`, accept: 'application/json' },
    })
  } catch (err) {
    console.error('TMDB fetch failed', err)
    return json({ error: 'Could not reach TMDB' }, 502)
  }

  if (!upstream.ok) {
    // Pass TMDB's status through (404 for unknown IDs, 429 for rate limits) but never cache it.
    const status = upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502
    return json({ error: `TMDB responded ${upstream.status}` }, status)
  }

  const data: unknown = await upstream.json()

  if (deps.cache) {
    try {
      await deps.cache.set(cacheKey, data, CACHE_TTL_SECONDS)
    } catch (err) {
      console.error('cache set failed', err)
    }
  }

  return json(data, 200, { 'x-cache': 'MISS', 'cache-control': BROWSER_CACHE })
}

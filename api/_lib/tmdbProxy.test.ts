// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import {
  CACHE_TTL_SECONDS,
  buildRequestKey,
  handleTmdbRequest,
  isAllowedPath,
  type Cache,
} from './tmdbProxy.js'

function memoryCache(initial: Record<string, unknown> = {}) {
  const store = new Map(Object.entries(initial))
  const cache: Cache & { store: Map<string, unknown> } = {
    store,
    get: vi.fn(async (key: string) => store.get(key) ?? null),
    set: vi.fn(async (key: string, value: unknown) => {
      store.set(key, value)
    }),
  }
  return cache
}

function okFetch(body: unknown) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status: 200 }))
}

const req = (qs: string, method = 'GET') =>
  new Request(`https://example.test/api/tmdb?${qs}`, { method })

describe('isAllowedPath', () => {
  it.each([
    '/search/person',
    '/person/287/combined_credits',
    '/movie/550/credits',
    '/tv/1399/aggregate_credits',
  ])('allows %s', (path) => expect(isAllowedPath(path)).toBe(true))

  it.each([
    '',
    '/person/287',
    '/movie/abc/credits',
    '/account',
    '/search/person/../../account',
    'https://evil.test/search/person',
  ])('rejects %s', (path) => expect(isAllowedPath(path)).toBe(false))
})

describe('buildRequestKey', () => {
  it('keeps only allowed params, sorted, and drops empty ones', () => {
    const params = new URLSearchParams('path=/search/person&query=tom&page=2&api_key=x&language=')
    expect(buildRequestKey('/search/person', params)).toBe('/search/person?page=2&query=tom')
  })

  it('returns the bare path when there are no params', () => {
    expect(buildRequestKey('/movie/550/credits', new URLSearchParams())).toBe('/movie/550/credits')
  })
})

describe('handleTmdbRequest', () => {
  it('rejects non-GET methods', async () => {
    const res = await handleTmdbRequest(req('path=/search/person', 'POST'), {
      token: 't',
      cache: null,
    })
    expect(res.status).toBe(405)
  })

  it('rejects paths outside the allowlist without calling TMDB', async () => {
    const fetchFn = okFetch({})
    const res = await handleTmdbRequest(req('path=/account'), { token: 't', cache: null, fetchFn })
    expect(res.status).toBe(400)
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('returns 500 when the token is missing', async () => {
    const res = await handleTmdbRequest(req('path=/search/person&query=a'), {
      token: undefined,
      cache: null,
    })
    expect(res.status).toBe(500)
  })

  it('on a miss, calls TMDB with the bearer token and caches the answer for 7 days', async () => {
    const cache = memoryCache()
    const fetchFn = okFetch({ results: [1] })
    const res = await handleTmdbRequest(req('path=/search/person&query=tom'), {
      token: 'secret',
      cache,
      fetchFn,
    })

    expect(res.status).toBe(200)
    expect(res.headers.get('x-cache')).toBe('MISS')
    expect(await res.json()).toEqual({ results: [1] })
    expect(fetchFn).toHaveBeenCalledWith(
      'https://api.themoviedb.org/3/search/person?query=tom',
      expect.objectContaining({
        headers: expect.objectContaining({ authorization: 'Bearer secret' }),
      }),
    )
    expect(cache.set).toHaveBeenCalledWith(
      'tmdb:/search/person?query=tom',
      { results: [1] },
      CACHE_TTL_SECONDS,
    )
  })

  it('on a hit, answers from cache without calling TMDB', async () => {
    const cache = memoryCache({ 'tmdb:/movie/550/credits': { cast: [] } })
    const fetchFn = okFetch({})
    const res = await handleTmdbRequest(req('path=/movie/550/credits'), {
      token: 't',
      cache,
      fetchFn,
    })
    expect(res.headers.get('x-cache')).toBe('HIT')
    expect(await res.json()).toEqual({ cast: [] })
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('passes TMDB errors through and does not cache them', async () => {
    const cache = memoryCache()
    const fetchFn = vi.fn(async () => new Response('{}', { status: 404 }))
    const res = await handleTmdbRequest(req('path=/movie/999999/credits'), {
      token: 't',
      cache,
      fetchFn,
    })
    expect(res.status).toBe(404)
    expect(cache.set).not.toHaveBeenCalled()
  })

  it('returns 502 when TMDB cannot be reached', async () => {
    const fetchFn = vi.fn(async () => {
      throw new Error('network down')
    })
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = await handleTmdbRequest(req('path=/search/person&query=a'), {
      token: 't',
      cache: null,
      fetchFn,
    })
    expect(res.status).toBe(502)
  })

  it('still works when the cache is down', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const cache: Cache = {
      get: vi.fn(async () => {
        throw new Error('redis down')
      }),
      set: vi.fn(async () => {
        throw new Error('redis down')
      }),
    }
    const res = await handleTmdbRequest(req('path=/search/person&query=a'), {
      token: 't',
      cache,
      fetchFn: okFetch({ results: [] }),
    })
    expect(res.status).toBe(200)
  })
})

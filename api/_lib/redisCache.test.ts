// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createRedisCache } from './redisCache.js'

describe('createRedisCache', () => {
  it('returns null when no Redis settings are present', () => {
    expect(createRedisCache({})).toBeNull()
  })

  it('uses the SHARED_SCREEN_CACHE_ prefixed variables from Vercel', () => {
    const cache = createRedisCache({
      SHARED_SCREEN_CACHE_KV_REST_API_URL: 'https://example.upstash.io',
      SHARED_SCREEN_CACHE_KV_REST_API_TOKEN: 'token',
    })
    expect(cache).not.toBeNull()
  })
})

import { Redis } from '@upstash/redis'
import type { Cache } from './tmdbProxy.js'

/**
 * Upstash Redis cache. Our Vercel project's Upstash connection uses the SHARED_SCREEN_CACHE_ prefix.
 * Unprefixed KV_REST_API_* and direct-Upstash UPSTASH_REDIS_REST_* names also work.
 * Returns null when neither is configured, so the proxy still runs (uncached) in local dev.
 */
export function createRedisCache(env: Record<string, string | undefined>): Cache | null {
  const url =
    env.SHARED_SCREEN_CACHE_KV_REST_API_URL ?? env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL
  const token =
    env.SHARED_SCREEN_CACHE_KV_REST_API_TOKEN ??
    env.KV_REST_API_TOKEN ??
    env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null

  const redis = new Redis({ url, token })
  return {
    get: (key) => redis.get(key),
    set: async (key, value, ttlSeconds) => {
      await redis.set(key, value, { ex: ttlSeconds })
    },
  }
}

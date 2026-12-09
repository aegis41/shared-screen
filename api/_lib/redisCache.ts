import { Redis } from '@upstash/redis'
import type { Cache } from './tmdbProxy'

/**
 * Upstash Redis cache. Vercel's Upstash integration sets KV_REST_API_URL / KV_REST_API_TOKEN;
 * a direct Upstash setup uses UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN. Either works.
 * Returns null when neither is configured, so the proxy still runs (uncached) in local dev.
 */
export function createRedisCache(env: Record<string, string | undefined>): Cache | null {
  const url = env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL
  const token = env.KV_REST_API_TOKEN ?? env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null

  const redis = new Redis({ url, token })
  return {
    get: (key) => redis.get(key),
    set: async (key, value, ttlSeconds) => {
      await redis.set(key, value, { ex: ttlSeconds })
    },
  }
}

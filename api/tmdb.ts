import { createRedisCache } from './_lib/redisCache.js'
import { handleTmdbRequest } from './_lib/tmdbProxy.js'

const cache = createRedisCache(process.env)

export function GET(request: Request): Promise<Response> {
  return handleTmdbRequest(request, { token: process.env.TMDB_TOKEN, cache })
}

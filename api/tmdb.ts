import { createRedisCache } from './_lib/redisCache'
import { handleTmdbRequest } from './_lib/tmdbProxy'

const cache = createRedisCache(process.env)

export function GET(request: Request): Promise<Response> {
  return handleTmdbRequest(request, { token: process.env.TMDB_TOKEN, cache })
}

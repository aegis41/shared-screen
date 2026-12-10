/** Client for our /api/tmdb proxy. The browser never talks to TMDB directly. */

import { createLimiter } from './limit'

const limit = createLimiter(8)

export class TmdbError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'TmdbError'
    this.status = status
  }
}

export async function tmdbGet<T>(
  path: string,
  params: Record<string, string> = {},
  signal?: AbortSignal,
): Promise<T> {
  const qs = new URLSearchParams({ path, ...params })
  return limit(async () => {
    signal?.throwIfAborted()
    const res = await fetch(`/api/tmdb?${qs.toString()}`, { signal })
    if (!res.ok) {
      throw new TmdbError(res.status, `TMDB request failed (${res.status})`)
    }
    return (await res.json()) as T
  })
}

const IMAGE_BASE = 'https://image.tmdb.org/t/p'

/** TMDB image URL, or null when TMDB has no image. Sizes: w45, w92, w185, etc. */
export function tmdbImage(path: string | null | undefined, size = 'w92'): string | null {
  return path ? `${IMAGE_BASE}/${size}${path}` : null
}

export function tmdbPersonUrl(id: number): string {
  return `https://www.themoviedb.org/person/${id}`
}

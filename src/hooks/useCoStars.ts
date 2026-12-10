import { useQueries } from '@tanstack/react-query'
import { useMemo } from 'react'
import { tmdbGet } from '../api/tmdb'
import type {
  CastMember,
  Credit,
  MovieCreditsResponse,
  TitleCast,
  TvAggregateCreditsResponse,
} from '../api/types'
import { DEFAULT_MIN_EPISODES, movieCast, tallyCoStars, tvCast } from '../domain/coStars'

function castQuery(credit: Credit) {
  return {
    queryKey: ['title-cast', credit.key],
    queryFn: async ({ signal }: { signal: AbortSignal }): Promise<CastMember[]> =>
      credit.mediaType === 'movie'
        ? movieCast(await tmdbGet<MovieCreditsResponse>(`/movie/${credit.id}/credits`, {}, signal))
        : tvCast(
            await tmdbGet<TvAggregateCreditsResponse>(
              `/tv/${credit.id}/aggregate_credits`,
              {},
              signal,
            ),
          ),
    staleTime: Infinity,
  }
}

/**
 * Loads the cast of each of A's titles and tallies co-stars as results arrive,
 * so the list can fill in live. `loaded` / `total` drive the progress bar.
 */
export function useCoStars(
  actorId: number | null | undefined,
  credits: Credit[] | undefined,
  minEpisodes = DEFAULT_MIN_EPISODES,
) {
  const titles = useMemo(() => credits ?? [], [credits])
  const results = useQueries({ queries: titles.map(castQuery) })

  const loadedCasts: TitleCast[] = []
  let failed = 0
  results.forEach((r, i) => {
    if (r.data) loadedCasts.push({ credit: titles[i], cast: r.data })
    if (r.isError) failed++
  })

  // Recompute only when a cast arrives or the slider moves.
  const dataKey = results.map((r) => r.dataUpdatedAt).join(',')
  const coStars = useMemo(
    () => (actorId == null ? [] : tallyCoStars(actorId, loadedCasts, minEpisodes)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [actorId, dataKey, minEpisodes],
  )

  return {
    coStars,
    loaded: loadedCasts.length,
    failed,
    total: titles.length,
    done: loadedCasts.length + failed === titles.length,
    retryFailed: () => results.forEach((r) => r.isError && r.refetch()),
  }
}

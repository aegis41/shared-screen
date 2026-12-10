import { useQuery } from '@tanstack/react-query'
import { tmdbGet } from '../api/tmdb'
import type { CombinedCreditsResponse } from '../api/types'
import { toCredits } from '../domain/credits'

/** An actor's filtered acting credits. Cached for the whole visit. */
export function usePersonCredits(personId: number | null | undefined) {
  return useQuery({
    queryKey: ['person-credits', personId],
    queryFn: ({ signal }) =>
      tmdbGet<CombinedCreditsResponse>(`/person/${personId}/combined_credits`, {}, signal),
    enabled: personId != null,
    select: toCredits,
    staleTime: Infinity,
  })
}

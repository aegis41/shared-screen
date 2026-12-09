import { useQuery } from '@tanstack/react-query'
import { tmdbGet } from '../api/tmdb'
import type { Person, PersonSearchResponse } from '../api/types'
import { useDebouncedValue } from './useDebouncedValue'

export const MIN_QUERY_LENGTH = 2
export const SEARCH_DEBOUNCE_MS = 250

/** Acting results first, then by popularity, most popular first. */
export function rankPeople(people: Person[]): Person[] {
  return [...people].sort((a, b) => {
    const aActs = a.known_for_department === 'Acting' ? 1 : 0
    const bActs = b.known_for_department === 'Acting' ? 1 : 0
    if (aActs !== bActs) return bActs - aActs
    return b.popularity - a.popularity
  })
}

export function usePersonSearch(rawQuery: string) {
  const query = useDebouncedValue(rawQuery.trim(), SEARCH_DEBOUNCE_MS)
  const enabled = query.length >= MIN_QUERY_LENGTH

  const result = useQuery({
    queryKey: ['search-person', query.toLowerCase()],
    queryFn: ({ signal }) =>
      tmdbGet<PersonSearchResponse>('/search/person', { query, include_adult: 'false' }, signal),
    enabled,
    select: (data) => rankPeople(data.results).slice(0, 10),
    staleTime: Infinity,
  })

  return { ...result, enabled, query }
}

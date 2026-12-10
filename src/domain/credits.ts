import {
  EXCLUDED_TV_GENRES,
  type CombinedCreditsResponse,
  type Credit,
  type RawCastCredit,
} from '../api/types'

import { isSelfRole } from './selfRole'

const excludedGenres = new Set<number>(Object.values(EXCLUDED_TV_GENRES))

export function creditKey(mediaType: 'movie' | 'tv', id: number): string {
  return `${mediaType}:${id}`
}

function yearOf(date: string | undefined): number | null {
  const year = Number(date?.slice(0, 4))
  return Number.isFinite(year) && year > 0 ? year : null
}

function isExcluded(raw: RawCastCredit): boolean {
  return raw.media_type === 'tv' && (raw.genre_ids ?? []).some((g) => excludedGenres.has(g))
}

/**
 * Turns TMDB combined_credits into our credit list:
 * - acting (cast) credits only, crew is ignored
 * - TV with Talk, News or Reality genres removed
 * - appearances as "Self" / "Himself" / "Herself" removed
 * - each movie or show appears once; multiple roles are merged and TV episodes summed
 * Sorted newest first, undated last.
 */
export function toCredits(response: CombinedCreditsResponse): Credit[] {
  const byKey = new Map<string, Credit>()

  for (const raw of response.cast) {
    if (raw.media_type !== 'movie' && raw.media_type !== 'tv') continue
    if (isExcluded(raw)) continue
    // Appearing as themselves (documentaries, award shows) is not an acting credit.
    if (isSelfRole(raw.character)) continue

    const key = creditKey(raw.media_type, raw.id)
    const character = raw.character?.trim()
    const existing = byKey.get(key)

    if (existing) {
      if (character && !existing.characters.includes(character)) {
        existing.characters.push(character)
      }
      if (existing.episodeCount !== null) {
        existing.episodeCount += raw.episode_count ?? 0
      }
      continue
    }

    byKey.set(key, {
      key,
      id: raw.id,
      mediaType: raw.media_type,
      title: (raw.media_type === 'movie' ? raw.title : raw.name) ?? raw.title ?? raw.name ?? '',
      year: yearOf(raw.media_type === 'movie' ? raw.release_date : raw.first_air_date),
      posterPath: raw.poster_path,
      characters: character ? [character] : [],
      episodeCount: raw.media_type === 'tv' ? (raw.episode_count ?? 0) : null,
      popularity: raw.popularity ?? 0,
    })
  }

  return [...byKey.values()].sort((a, b) => (b.year ?? -1) - (a.year ?? -1))
}

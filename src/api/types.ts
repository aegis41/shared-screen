/** An actor as returned by TMDB /search/person (only the fields we use). */
export interface Person {
  id: number
  name: string
  profile_path: string | null
  popularity: number
  known_for_department?: string
  known_for?: Array<{ title?: string; name?: string }>
}

export interface PersonSearchResponse {
  page: number
  results: Person[]
  total_results: number
}

/** TMDB TV genre ids we exclude (spec section 1). */
export const EXCLUDED_TV_GENRES = {
  News: 10763,
  Reality: 10764,
  Talk: 10767,
} as const

/** One acting credit from /person/{id}/combined_credits (only the fields we use). */
export interface RawCastCredit {
  id: number
  media_type: 'movie' | 'tv'
  credit_id: string
  character?: string
  title?: string
  name?: string
  release_date?: string
  first_air_date?: string
  poster_path: string | null
  genre_ids?: number[]
  popularity?: number
  episode_count?: number
}

export interface CombinedCreditsResponse {
  id: number
  cast: RawCastCredit[]
  crew: unknown[]
}

/** A filtered, de-duplicated credit. A TV show appears once, however many roles or episodes. */
export interface Credit {
  /** Unique across media types, e.g. "movie:550" or "tv:1399". */
  key: string
  id: number
  mediaType: 'movie' | 'tv'
  title: string
  year: number | null
  posterPath: string | null
  characters: string[]
  /** TV only: total episodes this person appears in. */
  episodeCount: number | null
  popularity: number
}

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

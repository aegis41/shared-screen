import type {
  CastMember,
  CoStar,
  MovieCreditsResponse,
  TitleCast,
  TvAggregateCreditsResponse,
} from '../api/types'

import { isSelfRole } from './selfRole'

export const DEFAULT_MIN_EPISODES = 3

/** Slider range for the minimum episodes both actors need on a show. */
export const MIN_EPISODES_RANGE = [1, 20] as const

/** Cast members playing a role. People appearing as themselves are left out. */
export function movieCast(response: MovieCreditsResponse): CastMember[] {
  return response.cast
    .filter((m) => !isSelfRole(m.character))
    .map((m) => ({
      id: m.id,
      name: m.name,
      profilePath: m.profile_path,
      popularity: m.popularity ?? 0,
      characters: m.character ? [m.character] : [],
      episodeCount: null,
    }))
}

/** Cast members playing a role. Self roles are dropped and their episodes not counted. */
export function tvCast(response: TvAggregateCreditsResponse): CastMember[] {
  return response.cast.flatMap((m) => {
    const allRoles = m.roles ?? []
    const roles = allRoles.filter((r) => !isSelfRole(r.character))
    if (allRoles.length > 0 && roles.length === 0) return []
    const hadSelfRoles = roles.length < allRoles.length
    return {
      id: m.id,
      name: m.name,
      profilePath: m.profile_path,
      popularity: m.popularity ?? 0,
      characters: roles.map((r) => r.character?.trim() ?? '').filter(Boolean),
      episodeCount:
        hadSelfRoles || m.total_episode_count == null
          ? roles.reduce((sum, r) => sum + (r.episode_count ?? 0), 0)
          : m.total_episode_count,
    }
  })
}

/**
 * Counts how many titles actor A shares with each co-star.
 *
 * A movie counts for everyone in its cast. A TV show counts only when both A and the
 * co-star appear in at least `minEpisodes` episodes. A's episodes come from the show's
 * cast list, falling back to A's own credit if A is missing from it.
 *
 * Sorted by shared titles (most first), then popularity, then name.
 */
export function tallyCoStars(
  actorId: number,
  titles: TitleCast[],
  minEpisodes = DEFAULT_MIN_EPISODES,
): CoStar[] {
  const byId = new Map<number, CoStar>()

  for (const { credit, cast } of titles) {
    if (credit.mediaType === 'tv') {
      const aEpisodes = cast.find((m) => m.id === actorId)?.episodeCount ?? credit.episodeCount ?? 0
      if (aEpisodes < minEpisodes) continue
    }

    const seen = new Set<number>()
    for (const member of cast) {
      if (member.id === actorId || seen.has(member.id)) continue
      if (credit.mediaType === 'tv' && (member.episodeCount ?? 0) < minEpisodes) continue
      seen.add(member.id)

      const existing = byId.get(member.id)
      if (existing) {
        existing.sharedKeys.push(credit.key)
        existing.popularity = Math.max(existing.popularity, member.popularity)
      } else {
        byId.set(member.id, {
          id: member.id,
          name: member.name,
          profilePath: member.profilePath,
          popularity: member.popularity,
          sharedKeys: [credit.key],
        })
      }
    }
  }

  return [...byId.values()].sort(
    (x, y) =>
      y.sharedKeys.length - x.sharedKeys.length ||
      y.popularity - x.popularity ||
      x.name.localeCompare(y.name),
  )
}

import type { Credit } from '../api/types'
import { DEFAULT_MIN_EPISODES } from './coStars'

export interface SharedCredit {
  key: string
  /** A's credit (their characters and episodes). */
  a: Credit
  /** B's credit for the same title. */
  b: Credit
}

export interface VennRegions {
  onlyA: Credit[]
  both: SharedCredit[]
  onlyB: Credit[]
}

function meetsMinimum(credit: Credit, minEpisodes: number): boolean {
  return credit.mediaType !== 'tv' || (credit.episodeCount ?? 0) >= minEpisodes
}

/**
 * Splits two filtered credit lists into only A, both, and only B, matching on TMDB id and
 * media type. A show is shared only when both actors have at least `minEpisodes` episodes;
 * otherwise it stays in each actor's own region, since it is still part of their work.
 * Each region keeps the input order (newest first).
 */
export function splitVenn(
  aCredits: Credit[],
  bCredits: Credit[],
  minEpisodes = DEFAULT_MIN_EPISODES,
): VennRegions {
  const bByKey = new Map(bCredits.map((c) => [c.key, c]))
  const sharedKeys = new Set<string>()
  const both: SharedCredit[] = []

  for (const a of aCredits) {
    const b = bByKey.get(a.key)
    if (b && meetsMinimum(a, minEpisodes) && meetsMinimum(b, minEpisodes)) {
      both.push({ key: a.key, a, b })
      sharedKeys.add(a.key)
    }
  }

  return {
    onlyA: aCredits.filter((c) => !sharedKeys.has(c.key)),
    both,
    onlyB: bCredits.filter((c) => !sharedKeys.has(c.key)),
  }
}

export type VennRegion = 'onlyA' | 'both' | 'onlyB'

export function regionLabel(region: VennRegion, nameA: string, nameB: string): string {
  if (region === 'onlyA') return `Only ${nameA}`
  if (region === 'onlyB') return `Only ${nameB}`
  return 'Both'
}

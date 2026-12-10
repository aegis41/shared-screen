import type { CoStar } from '../api/types'

export type CoStarSort = 'shared' | 'name' | 'popularity'

export const SORT_LABELS: Record<CoStarSort, string> = {
  shared: 'Shared titles',
  name: 'Name (A to Z)',
  popularity: 'Popularity',
}

const byName = (a: CoStar, b: CoStar) =>
  a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })

/** Returns a new array; the input is left alone. Ties fall back to the other keys. */
export function sortCoStars(coStars: CoStar[], sort: CoStarSort): CoStar[] {
  const list = [...coStars]
  switch (sort) {
    case 'name':
      return list.sort(byName)
    case 'popularity':
      return list.sort(
        (a, b) =>
          b.popularity - a.popularity || b.sharedKeys.length - a.sharedKeys.length || byName(a, b),
      )
    case 'shared':
    default:
      return list.sort(
        (a, b) =>
          b.sharedKeys.length - a.sharedKeys.length || b.popularity - a.popularity || byName(a, b),
      )
  }
}

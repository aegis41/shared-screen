import { describe, expect, it } from 'vitest'
import type { CoStar } from '../api/types'
import { sortCoStars } from './sortCoStars'

const c = (name: string, shared: number, popularity: number): CoStar => ({
  id: name.length * 100 + shared,
  name,
  profilePath: null,
  popularity,
  sharedKeys: Array.from({ length: shared }, (_, i) => `movie:${i}`),
})

const list = [c('bob', 2, 5), c('Amy', 5, 1), c('Zed', 2, 9), c('Cal', 1, 9)]

describe('sortCoStars', () => {
  it('sorts by shared titles, then popularity', () => {
    expect(sortCoStars(list, 'shared').map((x) => x.name)).toEqual(['Amy', 'Zed', 'bob', 'Cal'])
  })

  it('sorts by name, ignoring case', () => {
    expect(sortCoStars(list, 'name').map((x) => x.name)).toEqual(['Amy', 'bob', 'Cal', 'Zed'])
  })

  it('sorts by popularity, then shared titles', () => {
    expect(sortCoStars(list, 'popularity').map((x) => x.name)).toEqual(['Zed', 'Cal', 'bob', 'Amy'])
  })

  it('does not change the input', () => {
    const copy = [...list]
    sortCoStars(list, 'name')
    expect(list).toEqual(copy)
  })
})

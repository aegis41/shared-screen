import { describe, expect, it } from 'vitest'
import type { Person } from '../api/types'
import { rankPeople } from './usePersonSearch'

const p = (id: number, popularity: number, dept = 'Acting'): Person => ({
  id,
  name: `P${id}`,
  profile_path: null,
  popularity,
  known_for_department: dept,
})

describe('rankPeople', () => {
  it('puts actors first, then sorts by popularity', () => {
    const ranked = rankPeople([p(1, 5), p(2, 50, 'Directing'), p(3, 20), p(4, 1)])
    expect(ranked.map((x) => x.id)).toEqual([3, 1, 4, 2])
  })
})

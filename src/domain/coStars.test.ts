import { describe, expect, it } from 'vitest'
import type { CastMember, Credit, TitleCast } from '../api/types'
import { movieCast, tallyCoStars, tvCast } from './coStars'

const A = 1

const credit = (
  mediaType: 'movie' | 'tv',
  id: number,
  episodeCount: number | null = null,
): Credit => ({
  key: `${mediaType}:${id}`,
  id,
  mediaType,
  title: `${mediaType} ${id}`,
  year: 2000,
  posterPath: null,
  characters: [],
  episodeCount: mediaType === 'tv' ? (episodeCount ?? 0) : null,
  popularity: 0,
})

const member = (id: number, extra: Partial<CastMember> = {}): CastMember => ({
  id,
  name: `Person ${id}`,
  profilePath: null,
  popularity: id,
  characters: [],
  episodeCount: null,
  ...extra,
})

const movie = (id: number, castIds: number[]): TitleCast => ({
  credit: credit('movie', id),
  cast: [member(A), ...castIds.map((c) => member(c))],
})

describe('tallyCoStars', () => {
  it('counts shared movies per co-star and leaves A out', () => {
    const result = tallyCoStars(A, [movie(10, [2, 3]), movie(11, [2]), movie(12, [4])])
    expect(result.map((c) => [c.id, c.sharedKeys])).toEqual([
      [2, ['movie:10', 'movie:11']],
      [4, ['movie:12']],
      [3, ['movie:10']],
    ])
  })

  it('breaks ties by popularity, then name', () => {
    const titles: TitleCast[] = [
      {
        credit: credit('movie', 1),
        cast: [
          member(A),
          member(5, { name: 'Zed', popularity: 1 }),
          member(6, { name: 'Amy', popularity: 1 }),
          member(7, { name: 'Bob', popularity: 9 }),
        ],
      },
    ]
    expect(tallyCoStars(A, titles).map((c) => c.name)).toEqual(['Bob', 'Amy', 'Zed'])
  })

  it('counts a person once per title even if listed twice', () => {
    const titles: TitleCast[] = [
      { credit: credit('movie', 1), cast: [member(A), member(2), member(2)] },
    ]
    expect(tallyCoStars(A, titles)[0].sharedKeys).toEqual(['movie:1'])
  })

  describe('TV episode minimum', () => {
    const show = (aEpisodes: number, others: Array<[number, number]>): TitleCast => ({
      credit: credit('tv', 99, aEpisodes),
      cast: [
        member(A, { episodeCount: aEpisodes }),
        ...others.map(([id, eps]) => member(id, { episodeCount: eps })),
      ],
    })

    it('counts co-stars with at least N episodes when A also has N', () => {
      const result = tallyCoStars(
        A,
        [
          show(10, [
            [2, 3],
            [3, 2],
            [4, 50],
          ]),
        ],
        3,
      )
      expect(result.map((c) => c.id).sort()).toEqual([2, 4])
    })

    it('skips the show entirely when A has fewer than N episodes', () => {
      expect(tallyCoStars(A, [show(2, [[2, 50]])], 3)).toEqual([])
    })

    it('uses A’s own credit when A is missing from the cast list', () => {
      const titles: TitleCast[] = [
        { credit: credit('tv', 99, 5), cast: [member(2, { episodeCount: 5 })] },
      ]
      expect(tallyCoStars(A, titles, 3)).toHaveLength(1)
    })

    it('a minimum of 1 counts every appearance', () => {
      expect(tallyCoStars(A, [show(1, [[2, 1]])], 1)).toHaveLength(1)
    })

    it('does not apply the minimum to movies', () => {
      expect(tallyCoStars(A, [movie(1, [2])], 10)).toHaveLength(1)
    })
  })
})

describe('cast mappers', () => {
  it('maps movie cast', () => {
    expect(
      movieCast({ id: 1, cast: [{ id: 2, name: 'B', profile_path: '/b.jpg', character: 'Sam' }] }),
    ).toEqual([
      {
        id: 2,
        name: 'B',
        profilePath: '/b.jpg',
        popularity: 0,
        characters: ['Sam'],
        episodeCount: null,
      },
    ])
  })

  it('maps TV aggregate cast, summing role episodes when no total is given', () => {
    const [m] = tvCast({
      id: 1,
      cast: [
        {
          id: 2,
          name: 'B',
          profile_path: null,
          popularity: 4,
          roles: [
            { character: 'Ned', episode_count: 4 },
            { character: 'Ned (flashback)', episode_count: 2 },
          ],
        },
      ],
    })
    expect(m.episodeCount).toBe(6)
    expect(m.characters).toEqual(['Ned', 'Ned (flashback)'])
  })
})

describe('self appearances', () => {
  it('leaves people appearing as themselves out of movie casts', () => {
    const cast = movieCast({
      id: 1,
      cast: [
        { id: 2, name: 'Steven Spielberg', profile_path: null, character: 'Himself' },
        { id: 3, name: 'Robin Wright', profile_path: null, character: 'Jenny' },
      ],
    })
    expect(cast.map((m) => m.name)).toEqual(['Robin Wright'])
  })

  it('drops self roles on TV and does not count their episodes', () => {
    const cast = tvCast({
      id: 1,
      cast: [
        {
          id: 2,
          name: 'Only Self',
          profile_path: null,
          total_episode_count: 20,
          roles: [{ character: 'Self - Guest', episode_count: 20 }],
        },
        {
          id: 3,
          name: 'Mixed',
          profile_path: null,
          total_episode_count: 12,
          roles: [
            { character: 'Doctor', episode_count: 2 },
            { character: 'Herself', episode_count: 10 },
          ],
        },
      ],
    })
    expect(cast.map((m) => [m.name, m.episodeCount])).toEqual([['Mixed', 2]])
  })
})

import { describe, expect, it } from 'vitest'
import type { CombinedCreditsResponse, RawCastCredit } from '../api/types'
import { toCredits } from './credits'

let n = 0
const movie = (id: number, extra: Partial<RawCastCredit> = {}): RawCastCredit => ({
  id,
  media_type: 'movie',
  credit_id: `c${n++}`,
  title: `Movie ${id}`,
  release_date: '2000-01-01',
  poster_path: null,
  genre_ids: [18],
  character: 'Hero',
  ...extra,
})
const tv = (id: number, extra: Partial<RawCastCredit> = {}): RawCastCredit => ({
  id,
  media_type: 'tv',
  credit_id: `c${n++}`,
  name: `Show ${id}`,
  first_air_date: '2010-05-01',
  poster_path: null,
  genre_ids: [18],
  character: 'Lead',
  episode_count: 10,
  ...extra,
})
const response = (cast: RawCastCredit[]): CombinedCreditsResponse => ({
  id: 1,
  cast,
  crew: [{ job: 'Director' }],
})

describe('toCredits', () => {
  it('maps movies and shows to our shape', () => {
    const [show, film] = toCredits(response([movie(550), tv(1399)]))
    expect(film).toEqual({
      key: 'movie:550',
      id: 550,
      mediaType: 'movie',
      title: 'Movie 550',
      year: 2000,
      posterPath: null,
      characters: ['Hero'],
      episodeCount: null,
      popularity: 0,
    })
    expect(show).toMatchObject({ key: 'tv:1399', title: 'Show 1399', year: 2010, episodeCount: 10 })
  })

  it('ignores crew credits', () => {
    expect(toCredits(response([]))).toEqual([])
  })

  it.each([
    ['Talk', 10767],
    ['News', 10763],
    ['Reality', 10764],
  ])('excludes %s TV', (_name, genre) => {
    const credits = toCredits(response([tv(1, { genre_ids: [35, genre] }), tv(2)]))
    expect(credits.map((c) => c.id)).toEqual([2])
  })

  it('does not exclude movies by those genre ids', () => {
    expect(toCredits(response([movie(1, { genre_ids: [10767] })]))).toHaveLength(1)
  })

  it('counts a TV show once, merging roles and summing episodes', () => {
    const credits = toCredits(
      response([
        tv(1399, { character: 'Ned', episode_count: 9 }),
        tv(1399, { character: 'Ned (voice)', episode_count: 1 }),
        tv(1399, { character: 'Ned', episode_count: 2 }),
      ]),
    )
    expect(credits).toHaveLength(1)
    expect(credits[0].characters).toEqual(['Ned', 'Ned (voice)'])
    expect(credits[0].episodeCount).toBe(12)
  })

  it('keeps a movie and a show with the same id apart', () => {
    expect(toCredits(response([movie(5), tv(5)]))).toHaveLength(2)
  })

  it('sorts newest first with undated titles last', () => {
    const credits = toCredits(
      response([
        movie(1, { release_date: '1990-01-01' }),
        movie(2, { release_date: '' }),
        movie(3, { release_date: '2020-06-01' }),
      ]),
    )
    expect(credits.map((c) => [c.id, c.year])).toEqual([
      [3, 2020],
      [1, 1990],
      [2, null],
    ])
  })

  it('handles missing characters', () => {
    expect(toCredits(response([movie(1, { character: '' })]))[0].characters).toEqual([])
  })
})

describe('self appearances', () => {
  it('drops credits where the actor appears as themselves', () => {
    const credits = toCredits(
      response([
        movie(1, { character: 'Himself', genre_ids: [99] }),
        tv(2, { character: 'Self - Presenter', genre_ids: [] }),
        movie(3, { character: 'Forrest Gump' }),
      ]),
    )
    expect(credits.map((c) => c.id)).toEqual([3])
  })

  it('keeps a show where the actor also had a real role, counting only those episodes', () => {
    const credits = toCredits(
      response([
        tv(9, { character: 'Herself', episode_count: 5 }),
        tv(9, { character: 'Dr. Lee', episode_count: 4 }),
      ]),
    )
    expect(credits[0].characters).toEqual(['Dr. Lee'])
    expect(credits[0].episodeCount).toBe(4)
  })
})

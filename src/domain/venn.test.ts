import { describe, expect, it } from 'vitest'
import type { Credit } from '../api/types'
import { splitVenn } from './venn'

const credit = (mediaType: 'movie' | 'tv', id: number, extra: Partial<Credit> = {}): Credit => ({
  key: `${mediaType}:${id}`,
  id,
  mediaType,
  title: `${mediaType} ${id}`,
  year: 2000,
  posterPath: null,
  characters: [],
  episodeCount: mediaType === 'tv' ? 10 : null,
  popularity: 0,
  ...extra,
})

const keys = (list: Array<{ key: string }>) => list.map((c) => c.key)

describe('splitVenn', () => {
  it('splits movies into only A, both, only B', () => {
    const r = splitVenn(
      [credit('movie', 1), credit('movie', 2), credit('movie', 3)],
      [credit('movie', 2), credit('movie', 4)],
    )
    expect(keys(r.onlyA)).toEqual(['movie:1', 'movie:3'])
    expect(keys(r.both)).toEqual(['movie:2'])
    expect(keys(r.onlyB)).toEqual(['movie:4'])
  })

  it('keeps both actors’ characters for shared titles', () => {
    const r = splitVenn(
      [credit('movie', 1, { characters: ['Woody'] })],
      [credit('movie', 1, { characters: ['Buzz Lightyear'] })],
    )
    expect(r.both[0].a.characters).toEqual(['Woody'])
    expect(r.both[0].b.characters).toEqual(['Buzz Lightyear'])
  })

  it('does not match a movie and a show with the same id', () => {
    const r = splitVenn([credit('movie', 5)], [credit('tv', 5)])
    expect(r.both).toEqual([])
    expect(r.onlyA).toHaveLength(1)
    expect(r.onlyB).toHaveLength(1)
  })

  it('shares a show only when both meet the episode minimum', () => {
    const a = [credit('tv', 1, { episodeCount: 10 }), credit('tv', 2, { episodeCount: 10 })]
    const b = [credit('tv', 1, { episodeCount: 3 }), credit('tv', 2, { episodeCount: 2 })]
    const r = splitVenn(a, b, 3)
    expect(keys(r.both)).toEqual(['tv:1'])
    expect(keys(r.onlyA)).toEqual(['tv:2'])
    expect(keys(r.onlyB)).toEqual(['tv:2'])
  })

  it('follows the slider value', () => {
    const a = [credit('tv', 1, { episodeCount: 1 })]
    const b = [credit('tv', 1, { episodeCount: 1 })]
    expect(splitVenn(a, b, 1).both).toHaveLength(1)
    expect(splitVenn(a, b, 2).both).toHaveLength(0)
  })

  it('handles empty lists', () => {
    expect(splitVenn([], [])).toEqual({ onlyA: [], both: [], onlyB: [] })
  })
})

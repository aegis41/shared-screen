import { describe, expect, it } from 'vitest'
import { isSelfRole } from './selfRole'

describe('isSelfRole', () => {
  it.each([
    'Self',
    'self',
    'Himself',
    'Herself',
    'Themselves',
    'Self - Host',
    'Self (archive footage)',
    'Himself (uncredited)',
    'Narrator / Himself',
  ])('treats %s as a self appearance', (c) => expect(isSelfRole(c)).toBe(true))

  it.each(['Forrest Gump', 'Selfridge', 'Woody (voice)', '', undefined, null])(
    'treats %s as a role',
    (c) => expect(isSelfRole(c)).toBe(false),
  )
})

import { describe, it, expect } from 'vitest'
import { JAKE_PICKS, jakeWhy, isJakePick, jakeFirst } from './jake.js'
import { EXIDX } from './exercises.js'

describe('recommended by Jake', () => {
  it('every pick is a library exercise with a reason', () => {
    for (const [id, why] of Object.entries(JAKE_PICKS)) {
      expect(EXIDX[id], id).toBeTruthy()
      expect(why.length).toBeGreaterThan(10)
    }
  })
  it('knows a pick from the rest, and is safe on odd ids', () => {
    expect(isJakePick('0599')).toBe(true)
    expect(jakeWhy('0599')).toMatch(/Seated/)
    expect(isJakePick('0032')).toBe(false)
    expect(jakeWhy('constructor')).toBe('')
    expect(jakeWhy(undefined)).toBe('')
  })
  it('floats the picks first and keeps both halves in order', () => {
    const list = [{ id: '0032' }, { id: '0599' }, { id: 'x1' }, { id: '0585' }]
    expect(jakeFirst(list).map(e => e.id)).toEqual(['0599', '0585', '0032', 'x1'])
    const none = [{ id: 'a' }, { id: 'b' }]
    expect(jakeFirst(none)).toBe(none)
  })
})

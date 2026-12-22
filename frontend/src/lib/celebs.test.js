import { describe, it, expect } from 'vitest'
import { celebCompare, CELEB_LIFTS } from './celebs.js'

describe('celebCompare', () => {
  it('names the next famous lift up, the kilos to go and the share already lifted', () => {
    const c = celebCompare('0025', 68)
    expect(c.next).toMatchObject({ name: 'Chris Hemsworth', kg: 136, gap: 68, pct: 50 })
    expect(c.passed).toBeNull()
    expect(c.smith).toBe(false)
  })
  it('reports the last one passed', () => {
    const c = celebCompare('0770', 130)
    expect(c.passed.name).toBe('Kevin Hart')
    expect(c.next.name).toBe('Hugh Jackman')
    expect(c.smith).toBe(true)
  })
  it('past the whole list, nothing next', () => {
    expect(celebCompare('0043', 300).next).toBeNull()
  })
  it('nothing for an exercise without a list, or without a max', () => {
    expect(celebCompare('0599', 80)).toBeNull()
    expect(celebCompare('0025', 0)).toBeNull()
  })
  it('every figure carries its source', () => {
    for (const l of Object.values(CELEB_LIFTS)) for (const c of l) expect(c.src).toBeTruthy()
  })
})

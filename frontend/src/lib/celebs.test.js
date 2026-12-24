import { describe, it, expect } from 'vitest'
import { celebCompare, thingNear, CELEB_LIFTS, THINGS } from './celebs.js'

describe('celebCompare', () => {
  it('names the next mark up, the kilos to go and the share already lifted', () => {
    const c = celebCompare('0025', 53.5)
    expect(c.next).toMatchObject({ kg: 80, gap: 26.5, pct: 67 })
    expect(c.passed.kg).toBe(26)
    expect(c.smith).toBe(false)
  })
  it('reports the last one passed and a ladder around you', () => {
    const c = celebCompare('0770', 130)
    expect(c.passed.kg).toBe(125)
    expect(c.next.kg).toBe(138.5)
    expect(c.around.map(x => x.kg)).toEqual([125, 125, 138.5, 140, 161])
    expect(c.smith).toBe(true)
  })
  it('pull-ups compare reps in a set', () => {
    const c = celebCompare('0652', 5)
    expect(c.reps).toBe(true)
    expect(c.passed.kg).toBe(5)
    expect(c.next).toMatchObject({ kg: 8, gap: 3 })
  })
  it('past the whole list, nothing next', () => {
    expect(celebCompare('0043', 600).next).toBeNull()
    expect(celebCompare('0652', 2000).next).toBeNull()
  })
  it('nothing for an exercise without a list, or without a max', () => {
    expect(celebCompare('0599', 80)).toBeNull()
    expect(celebCompare('0025', 0)).toBeNull()
  })
  it('every lift figure carries its source and category', () => {
    for (const l of Object.values(CELEB_LIFTS)) for (const c of l) {
      expect(c.src).toBeTruthy()
      expect(['famous', 'fiction', 'record']).toContain(c.cat)
    }
  })
})

describe('thingNear', () => {
  it('picks the closest thing within 25 %', () => {
    expect(thingNear(47.5)).toMatchObject({ kg: 50, ratio: 1 })
    expect(thingNear(19)).toMatchObject({ kg: 19.2 })
  })
  it('falls back to the heaviest thing under the weight', () => {
    expect(thingNear(400)).toMatchObject({ kg: 230, ratio: 1.7 })
  })
  it('nothing for no weight', () => {
    expect(thingNear(0)).toBeNull()
  })
  it('the list is sorted by weight', () => {
    expect(THINGS.map(x => x.kg)).toEqual([...THINGS.map(x => x.kg)].sort((a, b) => a - b))
  })
})

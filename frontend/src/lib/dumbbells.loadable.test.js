import { describe, it, expect } from 'vitest'
import {
  loadableWeights, loadableOf, dumbbellsOf, fixedDumbbellsOf, loadableDumbbellsOf,
  withDumbbells, withLoadable, ownedWeightsFor, ownsDumbbells
} from './dumbbells.js'
import { EXDB } from './exercises.js'

const DB = EXDB.find(e => e.eq === 'dumbbell' && /dumbbell biceps curl$/.test(e.n)).id
const kg = extra => ({ unit: 'kg', ...extra })

describe('loadableWeights', () => {
  it('builds every symmetric load on a pair of handles', () => {
    // 2 kg handles, four 1.25s and four 2.5s: each handle takes 0 or 1 of each per side
    const ws = loadableWeights({ handle: 2, handles: 2, plates: { 1.25: 4, 2.5: 4 } })
    expect(ws).toEqual([2, 4.5, 7, 9.5])
  })
  it('lets a single handle use every pair it has', () => {
    const ws = loadableWeights({ handle: 2, handles: 1, plates: { 1.25: 4 } })
    expect(ws).toEqual([2, 4.5, 7])
  })
  it('never uses an odd disc out', () => {
    // five 2.5s on a pair of handles: four go on, the fifth stays on the floor
    expect(loadableWeights({ handle: 2, handles: 2, plates: { 2.5: 5 } })).toEqual([2, 7])
    // a lone 5 is no use to a pair at all
    expect(loadableWeights({ handle: 2, handles: 2, plates: { 5: 1 } })).toEqual([2])
  })
  it('stacks several discs of one size', () => {
    expect(loadableWeights({ handle: 2.5, handles: 2, plates: { 2.5: 8 } })).toEqual([2.5, 7.5, 12.5])
  })
  it('is empty without a handle weight', () => {
    expect(loadableWeights({ handle: 0, handles: 2, plates: { 2.5: 4 } })).toEqual([])
    expect(loadableWeights(null)).toEqual([])
  })
})

describe('inventory with loadable handles', () => {
  const S = kg({ dumbbells: withLoadable(kg(), { handle: 2, handles: 2, plates: { 1.25: 4, 2.5: 4 } }, 1) })

  it('joins fixed bells and built weights into one list', () => {
    const both = kg({ dumbbells: withDumbbells(S, [10, 12.5], 2) })
    expect(fixedDumbbellsOf(both)).toEqual([10, 12.5])
    expect(dumbbellsOf(both)).toEqual([2, 4.5, 7, 9.5, 10, 12.5])
    expect(ownsDumbbells(both)).toBe(true)
  })
  it('keeps the loadable setup when the fixed list changes, and the other way round', () => {
    const next = kg({ dumbbells: withDumbbells(S, [], 2) })
    expect(loadableDumbbellsOf(next)).toMatchObject({ handle: 2, handles: 2 })
    const off = kg({ dumbbells: withLoadable(kg({ dumbbells: withDumbbells(S, [20], 2) }), null, 3) })
    expect(loadableDumbbellsOf(off)).toBeNull()
    expect(dumbbellsOf(off)).toEqual([20])
    expect(off.dumbbells.kg._ts).toBe(3)
  })
  it('cleans what it stores', () => {
    expect(loadableOf({ loadable: { handle: '2', handles: 7, plates: { 2.5: '4', 1: 0, x: 3 } } }))
      .toEqual({ handle: 2, handles: 2, plates: { 2.5: 4 } })
  })
  it('puts progression on the weights the handles can be built to', () => {
    expect(ownedWeightsFor(S, { id: DB })).toEqual([2, 4.5, 7, 9.5])
  })
})

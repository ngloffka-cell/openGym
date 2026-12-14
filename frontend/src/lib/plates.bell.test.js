import { describe, it, expect } from 'vitest'
import { bellBuild, stackLabel, baseWeightFor, rowLoad, inventoryFor, sameLoad } from './plates.js'
import { barWeightFor, barDefaultFor, ownBarDefault, withBarDefault } from './bar.js'
import { dbLoadFor, withDumbbells, withLoadable } from './dumbbells.js'
import { EXDB } from './exercises.js'

const pick = re => EXDB.find(e => re.test(e.n)).id
const CURL = pick(/^dumbbell biceps curl$/)          // two bells
const ROW = pick(/^dumbbell one arm bent-over row$/)  // one bell
const BENCH = pick(/^barbell bench press$/)
const SMITH = pick(/^smith squat$/)

// 1.5 kg handles, a pair; sixteen 2.5s, eight 1.25s, eight 0.5s; fixed 5s and 8s.
const home = () => {
  let S = { unit: 'kg' }
  S = { ...S, dumbbells: withDumbbells(S, [5, 8], 1) }
  S = { ...S, dumbbells: withLoadable(S, { handle: 1.5, handles: 2, plates: { 2.5: 16, 1.25: 8, 0.5: 8 } }, 2) }
  return S
}

describe('bar defaults', () => {
  it('a home 15 kg barbell moves every barbell lift off the olympic 20', () => {
    const S = { unit: 'kg', barDefaults: withBarDefault({ unit: 'kg' }, 'barbell', 15, 1) }
    expect(barDefaultFor(S, 'barbell')).toBe(15)
    expect(barWeightFor(S, BENCH)).toBe(15)
    expect(baseWeightFor(S, BENCH)).toBe(15)
    // 50 on a 15 kg bar is 17.5 a side: 15 + 2.5
    expect(rowLoad('pairs', 50, baseWeightFor(S, BENCH), inventoryFor(S)).plates).toEqual([15, 2.5])
  })
  it('leaves other bar types and per-exercise overrides alone', () => {
    const S = { unit: 'kg', barDefaults: withBarDefault({ unit: 'kg' }, 'barbell', 15, 1), barWeights: { [BENCH]: 10 } }
    expect(barWeightFor(S, SMITH)).toBe(9)
    expect(barWeightFor(S, BENCH)).toBe(10)
  })
  it('goes back to the standard bar', () => {
    const S1 = { unit: 'kg', barDefaults: withBarDefault({ unit: 'kg' }, 'barbell', 15, 1) }
    const S2 = { ...S1, barDefaults: withBarDefault(S1, 'barbell', null, 2) }
    expect(ownBarDefault(S2, 'barbell')).toBeNull()
    expect(barWeightFor(S2, BENCH)).toBe(20)
    expect(S2.barDefaults.kg._ts).toBe(2)
  })
})

describe('dumbbell weight meaning default', () => {
  it('applies to every bell unless the exercise or routine says otherwise', () => {
    const S = { unit: 'kg', dbLoadDefault: 'each' }
    expect(dbLoadFor(S, CURL)).toBe('each')
    expect(dbLoadFor({ ...S, dbLoad: { [CURL]: { mode: 'total' } } }, CURL)).toBe('total')
    expect(dbLoadFor(S, { id: CURL, dbLoad: 'as' })).toBe('as')
    expect(dbLoadFor({ unit: 'kg' }, CURL)).toBe('as')
    // a bar is not a bell: the default never reaches it
    expect(dbLoadFor(S, BENCH)).toBe('as')
  })
})

describe('bellBuild', () => {
  it('names a fixed bell when the weight is one', () => {
    expect(bellBuild(home(), { id: CURL }, 8, 'each')).toMatchObject({ each: 8, fixed: true })
  })
  it('lists the discs per side of each handle', () => {
    // 15 each: 1.5 handle + 13.5 → 6.75 a side = 2.5 + 2.5 + 1.25 + 0.5
    const b = bellBuild(home(), { id: CURL }, 15, 'each')
    expect(b).toMatchObject({ kind: 'bell', each: 15, missing: 0 })
    expect(b.plates).toEqual([2.5, 2.5, 1.25, 0.5])
    expect(stackLabel(b.plates)).toBe('2×2.5 + 1.25 + 0.5')
  })
  it('halves a weight meant as both bells together', () => {
    expect(bellBuild(home(), { id: CURL }, 30, 'total')).toMatchObject({ each: 15, missing: 0 })
  })
  it('lets a one-arm lift use the discs of both handles', () => {
    // 28.5 is the heaviest pair; one bell can take more of the 2.5s
    const S = home()
    expect(bellBuild(S, { id: CURL }, 31.5, 'each').missing).toBeGreaterThan(0)
    expect(bellBuild(S, { id: ROW }, 31.5, 'each')).toMatchObject({ missing: 0 })
  })
  it('says when the handle alone is the weight', () => {
    expect(bellBuild(home(), { id: CURL }, 1.5, 'each')).toMatchObject({ handleOnly: true })
  })
  it('has nothing to say for a weight that is neither fixed nor buildable from a handle', () => {
    expect(bellBuild({ unit: 'kg', dumbbells: withDumbbells({ unit: 'kg' }, [10], 1) }, { id: CURL }, 12, 'each')).toBeNull()
    expect(bellBuild(home(), { id: BENCH }, 50, 'each')).toBeNull()
  })
  it('tells two different fixed bells apart', () => {
    const S = home()
    expect(sameLoad(bellBuild(S, { id: CURL }, 5, 'each'), bellBuild(S, { id: CURL }, 8, 'each'))).toBe(false)
  })
})

describe('stackLabel', () => {
  it('counts repeated plates', () => {
    expect(stackLabel([20, 5, 5, 1.25])).toBe('20 + 2×5 + 1.25')
    expect(stackLabel([])).toBe('')
  })
})

// A short handle: four discs a side fit, whatever else is in the drawer (sixteen 2.5s would
// otherwise build 21.5 + more on top). The heaviest bell is then 1.5 + 2 × 4 × 2.5 = 21.5.
describe('loadable dumbbells with a disc limit per side', () => {
  const capped = () => {
    const S = home()
    return { ...S, dumbbells: withLoadable(S, { ...S.dumbbells.kg.loadable, maxPerSide: 4 }, 3) }
  }
  it('lists no weight that needs more discs than fit', async () => {
    const { loadableWeights, loadableDumbbellsOf } = await import('./dumbbells.js')
    const w = loadableWeights(loadableDumbbellsOf(capped()))
    expect(Math.max(...w)).toBe(21.5)
    expect(w).toContain(19)            // 3 × 2.5 + 1.25 a side: four discs
    expect(w).not.toContain(22.5)
    expect(Math.max(...loadableWeights(loadableDumbbellsOf(home())))).toBe(28.5)
  })
  it('builds a weight beyond the limit as the heaviest that fits, with the rest short', () => {
    const L = bellBuild(capped(), { id: CURL }, 25)
    expect(L.plates).toEqual([2.5, 2.5, 2.5, 2.5])
    expect(L.missing).toBe(3.5)
  })
  it('leaves a weight within the limit as it was', () => {
    expect(bellBuild(capped(), { id: CURL }, 15).plates).toEqual(bellBuild(home(), { id: CURL }, 15).plates)
  })
})

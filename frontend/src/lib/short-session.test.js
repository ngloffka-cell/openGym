import { describe, it, expect } from 'vitest'
import { shortenSession, sessionSeconds } from './short-session.js'
import { readSession } from './progression.js'

const row = (r = 10) => ({ w: 20, r, done: false })
const entry = (id, sets, restSec, extra = {}) => ({
  id, target: { sets, reps: 10, weight: 20, restSec }, planned: { sets, reps: 10 },
  sets: Array.from({ length: sets }, () => row()), ...extra,
})
// Smith squat, bench, leg extension, lateral raise, single-leg calf raise
const day = () => [entry('0770', 3, 180), entry('0025', 3, 180), entry('0585', 3, 90), entry('0334', 3, 60), entry('1178', 2, 60)]

describe('shortenSession', () => {
  it('leaves a session that already fits alone', () => {
    const d = day()
    expect(shortenSession(d, 120, 90).entries).toEqual(d)
  })
  it('gets under the limit and never mutates the original', () => {
    const d = day(), before = structuredClone(d)
    for (const min of [45, 30, 20]) {
      const out = shortenSession(d, min, 90)
      expect(out.fits).toBe(true)
      expect(sessionSeconds(out.entries, 90)).toBeLessThanOrEqual(min * 60)
    }
    expect(d).toEqual(before)
  })
  it('drops what the rest already trains before the only exercise for a muscle', () => {
    const plan = shortenSession(day(), 15, 90).plan
    expect(plan.find(p => p.id === '0585').keep).toBe(0)
    expect(plan.find(p => p.id === '0770').keep).toBeGreaterThan(0)
    expect(plan.find(p => p.id === '0025').keep).toBeGreaterThan(0)
  })
  it('keeps the order, the warm-ups and the set to failure', () => {
    const e = entry('0025', 3, 180)
    e.sets = [{ w: 20, r: 5, done: false, phase: 'warmup' }, row(8), row(9), { ...row(10), failure: true }]
    const out = shortenSession([e], 6, 90)
    expect(out.entries[0].sets[0].phase).toBe('warmup')
    expect(out.entries[0].sets.at(-1).failure).toBe(true)
    expect(out.entries[0].sets.length).toBeLessThan(4)
  })
  it('shortens the rests between warm-ups before taking any work off', () => {
    const e = entry('0025', 2, 180)
    e.sets.unshift({ w: 20, r: 5, done: false, phase: 'warmup' }, { w: 20, r: 3, done: false, phase: 'warmup' })
    const full = sessionSeconds([e], 90)
    const out = shortenSession([e], (full - 100) / 60, 90)
    expect(out.plan[0].keep).toBe(2)
    expect(out.entries[0].target.warmupRestSec).toBe(60)
  })
  it('does not read the sets it took off as missed', () => {
    const { entries: [e] } = shortenSession([entry('0025', 3, 180)], 6, 90)
    e.sets.forEach(s => { s.done = true })
    expect(e.target.sets).toBe(e.sets.length)
    expect(readSession(e).ok).toBe(true)
  })
  it('never touches an exercise already started, or the one on screen', () => {
    const d = day()
    d[3].sets[0].done = true
    const out = shortenSession(d, 5, 90, 4)
    expect(out.plan[3].keep).toBe(3)
    expect(out.plan[4].keep).toBeGreaterThan(0)
    expect(out.entries).toContain(d[3])
  })
  it('keeps exercises whose sets each have their own job whole', () => {
    const d = [entry('0025', 3, 180)]
    d[0].target.rowReps = [10, 10, 8]
    const out = shortenSession(d, 5, 90)
    expect(out.entries).toEqual(d)
    expect(out.fits).toBe(false)
  })
  it('copes with an empty session', () => {
    expect(shortenSession([], 30, 90)).toMatchObject({ entries: [], fits: true })
  })
})

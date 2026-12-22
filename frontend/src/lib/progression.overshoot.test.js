import { describe, it, expect } from 'vitest'
import { nextPrescription, readSession, OVERSHOOT_REPS } from './progression.js'
import { EXDB, isAssisted } from './exercises.js'

// Same pick as progression.autoreg.test.js: a plainly loaded upper-body lift.
const LIFT = EXDB.find(e => e.bp !== 'cardio' && !['upper legs', 'lower legs', 'back', 'hips', 'glutes'].includes(e.bp) && !['body weight', 'band', 'resistance band'].includes(e.eq) && !isAssisted(e.id)).id

// One session: the plan's aim, then each set as [reps, rir].
const hist = (w, aim, sets) => ({
  unit: 'kg',
  workouts: [{
    d: '2026-01-01',
    entries: [{ id: LIFT, target: { sets: sets.length, reps: aim, repsMin: 8, weight: w },
      sets: sets.map(([r, rir]) => ({ w, r, done: true, ...(rir != null ? { rir } : {}) })) }]
  }]
})

// Two sets in 8-10, the last to failure (the reported case: 47.5 × 9 @3, then 47.5 × 15 @0).
const CFG = { id: LIFT, prog: 'double', sets: 2, reps: 10, repsMin: 8, inc: 2.5, lastToFailure: true }

describe('double progression — a last set far past the range', () => {
  it('reads the last set on its own', () => {
    const s = readSession(hist(47.5, 9, [[9, 3], [15, 0]]).workouts[0].entries[0])
    expect(s.lastRir).toBe(0)
    expect(s.amrap).toBe(15)
  })
  it('raises the weight toward the Epley load, capped at 10 %', () => {
    // Epley: 47.5 × 1.5 / 1.333 = 53.4 kg, capped at 52.25 → 50 on a 2.5 grid.
    const p = nextPrescription(hist(47.5, 9, [[9, 3], [15, 0]]), CFG)
    expect(p).toMatchObject({ kind: 'up', weight: 50, reps: 8, autoreg: 'overshoot' })
  })
  it('stops at the Epley load when that is under the cap', () => {
    // 100 × (1 + 13/30) / (1 + 10/30) = 107.5 → 107.5 (cap 110).
    const p = nextPrescription(hist(100, 9, [[9, 2], [13, 0]]), CFG)
    expect(p).toMatchObject({ kind: 'up', weight: 107.5, autoreg: 'overshoot' })
  })
  it('needs the overshoot: a last set just past the top keeps the normal climb', () => {
    const p = nextPrescription(hist(47.5, 9, [[9, 3], [10 + OVERSHOOT_REPS - 1, 0]]), CFG)
    expect(p.autoreg).not.toBe('overshoot')
    expect(p.weight).toBe(47.5)
  })
  it('needs a rating on the last set', () => {
    const p = nextPrescription(hist(47.5, 9, [[9, 3], [15, null]]), CFG)
    expect(p.autoreg).not.toBe('overshoot')
  })
  it('leaves a session that missed its aim alone', () => {
    const p = nextPrescription(hist(47.5, 9, [[7, 0], [15, 0]]), CFG)
    expect(p.autoreg).not.toBe('overshoot')
    expect(p.weight).toBe(47.5)
  })
  it('does not touch linear progression', () => {
    const p = nextPrescription(hist(47.5, 9, [[9, 3], [15, 0]]), { ...CFG, prog: 'linear', reps: 9 })
    expect(p.autoreg).not.toBe('overshoot')
  })
})

describe('bodyweight double progression with a range', () => {
  // Pull-up 0652 at 3-10: two sessions of 5 and 5 used to ask for 10 again, forever.
  const PULL = { id: '0652', prog: 'double', sets: 2, reps: 10, repsMin: 3, lastToFailure: true }
  const bw = sets => ({ unit: 'kg', workouts: [{ d: '2026-01-01', entries: [{ id: '0652',
    target: { sets: 2, reps: 10, repsMin: 3 }, sets: sets.map(r => ({ w: 0, r, done: true, rir: 0 })) }] }] })
  it('aims one rep past the weakest set', () => {
    expect(nextPrescription(bw([5, 4]), PULL)).toMatchObject({ weight: 0, reps: 5 })
    expect(nextPrescription(bw([5, 5]), PULL)).toMatchObject({ weight: 0, reps: 6 })
  })
  it('never asks for less than the bottom of the range', () => {
    expect(nextPrescription(bw([2, 1]), PULL).reps).toBe(3)
  })
  it('at the top of the range in every set, asks for load or a harder variation', () => {
    expect(nextPrescription(bw([10, 10]), PULL)).toMatchObject({ kind: 'hold', reps: 10 })
  })
})

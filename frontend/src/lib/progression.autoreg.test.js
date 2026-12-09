import { describe, it, expect } from 'vitest'
import { nextPrescription, readSession, autoregulate, targetRirFor } from './progression.js'
import { EXDB, isAssisted } from './exercises.js'

// A plainly loaded upper-body lift, the same pick progression.test.js makes.
const LIFT = EXDB.find(e => e.bp !== 'cardio' && !['upper legs', 'lower legs', 'back', 'hips', 'glutes'].includes(e.bp) && !['body weight', 'band', 'resistance band'].includes(e.eq) && !isAssisted(e.id)).id

// One session per row: [weight, ...sets], each set [reps, rir] (rir null = not rated).
const hist = (rows, target, field = 'rir') => ({
  unit: 'kg',
  workouts: rows.map((row, i) => ({
    d: '2026-01-0' + (i + 1),
    entries: [{
      id: LIFT,
      target: target || { sets: 3, reps: 5, weight: row[0] },
      sets: row.slice(1).map(([r, e]) => ({ w: row[0], r, done: true, ...(e != null ? { [field]: e } : {}) }))
    }]
  }))
})

const LINEAR = { id: LIFT, prog: 'linear', sets: 3, reps: 5, inc: 2.5 }
const DOUBLE = { id: LIFT, prog: 'double', sets: 3, reps: 12, repsMin: 8, inc: 2.5 }

describe('readSession effort', () => {
  it('averages the rated sets in RIR, converting RPE', () => {
    const s = readSession({ id: LIFT, target: { sets: 2, reps: 5 }, sets: [{ w: 50, r: 5, done: true, rir: 1 }, { w: 50, r: 5, done: true, rpe: 7 }] })
    expect(s.rir).toBe(2)
    expect(s.rated).toBe(2)
  })
  it('reports no effort when nothing was rated', () => {
    const s = readSession({ id: LIFT, target: { sets: 1, reps: 5 }, sets: [{ w: 50, r: 5, done: true }] })
    expect(s.rir).toBeNull()
    expect(s.rated).toBe(0)
  })
})

describe('autoregulation — linear', () => {
  it('leaves an unrated session to the rule', () => {
    const p = nextPrescription(hist([[60, [5], [5], [5]]]), LINEAR)
    expect(p).toMatchObject({ kind: 'up', weight: 62.5 })
    expect(p.autoreg).toBeUndefined()
  })
  it('raises normally at the target effort', () => {
    const p = nextPrescription(hist([[60, [5, 2], [5, 2], [5, 2]]]), LINEAR)
    expect(p).toMatchObject({ kind: 'up', weight: 62.5 })
    expect(p.autoreg).toBeUndefined()
  })
  it('holds the weight when every rep was made at failure', () => {
    const p = nextPrescription(hist([[60, [5, 0], [5, 0], [5, 0]]]), LINEAR)
    expect(p).toMatchObject({ kind: 'hold', weight: 60, autoreg: 'consolidate' })
  })
  it('reads RPE 10 as failure too', () => {
    const p = nextPrescription(hist([[60, [5, 10], [5, 10], [5, 10]]], null, 'rpe'), LINEAR)
    expect(p).toMatchObject({ kind: 'hold', weight: 60, autoreg: 'consolidate' })
  })
  it('takes a double jump with plenty left in the tank', () => {
    const p = nextPrescription(hist([[60, [5, 4], [5, 5], [5, 4]]]), LINEAR)
    expect(p).toMatchObject({ kind: 'up', weight: 65, autoreg: 'double-jump' })
  })
  it('keeps the single step when a double jump would be more than 10 %', () => {
    const p = nextPrescription(hist([[40, [5, 5], [5, 5], [5, 5]]]), LINEAR)
    expect(p).toMatchObject({ kind: 'up', weight: 42.5 })
    expect(p.autoreg).toBeUndefined()
  })
  it('never softens a deload', () => {
    const p = nextPrescription(hist([[60, [4, 0], [4, 0], [3, 0]], [60, [4, 0], [3, 0], [3, 0]], [60, [3, 0], [3, 0], [3, 0]]]), LINEAR)
    expect(p.kind).toBe('deload')
    expect(p.autoreg).toBeUndefined()
  })
  it('leaves a missed session alone, whatever the rating', () => {
    const p = nextPrescription(hist([[60, [5, 4], [5, 4], [3, 4]]]), LINEAR)
    expect(p).toMatchObject({ kind: 'hold', weight: 60 })
    expect(p.autoreg).toBeUndefined()
  })
})

describe('autoregulation — double progression (8–12)', () => {
  const aim8 = { sets: 3, reps: 8, repsMin: 8 }
  it('climbs one rep at the target effort, as before', () => {
    const p = nextPrescription(hist([[40, [8, 2], [8, 2], [8, 2]]], aim8), DOUBLE)
    expect(p).toMatchObject({ kind: 'hold', weight: 40, reps: 9 })
    expect(p.autoreg).toBeUndefined()
  })
  it('aims for the reps left in the tank, less two', () => {
    const p = nextPrescription(hist([[40, [8, 5], [8, 5], [8, 5]]], aim8), DOUBLE)
    expect(p).toMatchObject({ kind: 'hold', weight: 40, reps: 11, autoreg: 'more-reps' })
  })
  it('raises the weight early when the tank already clears the top of the range', () => {
    const p = nextPrescription(hist([[40, [10, 6], [10, 6], [10, 6]]], { sets: 3, reps: 10, repsMin: 8 }), DOUBLE)
    expect(p).toMatchObject({ kind: 'up', weight: 42.5, reps: 8, autoreg: 'early-raise' })
  })
  it('holds at the top when it was reached at failure', () => {
    const p = nextPrescription(hist([[40, [12, 0], [12, 0], [12, 0]]], { sets: 3, reps: 12, repsMin: 8 }), DOUBLE)
    expect(p).toMatchObject({ kind: 'hold', weight: 40, reps: 12, autoreg: 'consolidate' })
  })
  it('does not push reps after a session that missed its aim', () => {
    const p = nextPrescription(hist([[40, [9, 5], [8, 5], [7, 5]]], { sets: 3, reps: 9, repsMin: 8 }), DOUBLE)
    expect(p.autoreg).toBeUndefined()
  })
})

describe('autoregulate', () => {
  it('passes through anything it has no say over', () => {
    const p = { kind: 'deload', weight: 50 }
    expect(autoregulate(p, { policy: 'linear', last: { rir: 0, rated: 3 }, weight: 60 })).toBe(p)
    const g = { kind: 'up', weight: 62.5 }
    expect(autoregulate(g, { policy: 'greyskull', last: { rir: 5, rated: 3, ok: true }, weight: 60 })).toBe(g)
  })
})

describe('autoregulation — exercises prescribed to failure', () => {
  const ONE = { id: LIFT, prog: 'double', sets: 1, reps: 12, repsMin: 8, inc: 2.5, lastToFailure: true }
  const aim8 = { sets: 1, reps: 8, repsMin: 8 }
  it('aims a single set to failure at RIR 0, several at 1, everything else at 2', () => {
    expect(targetRirFor(ONE)).toBe(0)
    expect(targetRirFor({ ...ONE, sets: 3 })).toBe(1)
    expect(targetRirFor({ sets: 3 })).toBe(2)
  })
  it('does not hold the weight for a failure set that was meant to be one', () => {
    const p = nextPrescription(hist([[40, [12, 0]]], { sets: 1, reps: 12, repsMin: 8 }), ONE)
    expect(p).toMatchObject({ kind: 'up', weight: 42.5 })
    expect(p.autoreg).toBeUndefined()
  })
  it('reads two reps left on a failure set as easy', () => {
    const p = nextPrescription(hist([[40, [8, 2]]], aim8), ONE)
    expect(p).toMatchObject({ kind: 'hold', reps: 10, autoreg: 'more-reps' })
  })
  it('still climbs one rep at a time when the set really went to failure', () => {
    const p = nextPrescription(hist([[40, [8, 0]]], aim8), ONE)
    expect(p).toMatchObject({ kind: 'hold', reps: 9 })
    expect(p.autoreg).toBeUndefined()
  })
})

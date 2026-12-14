import { describe, it, expect } from 'vitest'
import { reviewRows } from './session-review.js'

const row = o => ({ id: 'x', today: [{ w: 50, r: 10 }, { w: 50, r: 10 }], plan: { w: 50, reps: 10, repsMin: 8 }, rir: 1, best: 50, first: false, next: { w: 52.5, r: 8, kind: 'up' }, ...o })
const keys = r => r.notes.map(n => n[0])

describe('reviewRows', () => {
  it('a light session that moves up twice the step says so, with the numbers', () => {
    const [r] = reviewRows([row({ rir: 3.5, next: { w: 55, r: 8, kind: 'up' } })])
    expect(r.tone).toBe('up')
    expect(r.notes).toContainEqual(['The weight was light (RIR {0}): next time {1} kg, {2} kg more, for {3} reps.', 3.5, 55, 5, 8])
  })

  it('topping the range at the planned effort is a plain step up', () => {
    const [r] = reviewRows([row()])
    expect(r.notes).toEqual([['You hit the top of the range: next time {0} kg (+{1} kg) for {2} reps.', 52.5, 2.5, 8]])
  })

  it('a new heaviest weight leads with the record and keeps the record tone', () => {
    const [r] = reviewRows([row({ today: [{ w: 55, r: 9 }], best: 52.5, next: { w: 55, r: 10, kind: 'hold' } })])
    expect(r.tone).toBe('record')
    expect(r.notes[0]).toEqual(['New all-time best: {0} kg (was {1} kg).', 55, 52.5])
  })

  it('short of the range bottom: far from the plan, and lighter or the same weight to own it', () => {
    const [down] = reviewRows([row({ today: [{ w: 50, r: 5 }, { w: 50, r: 4 }], next: { w: 45, r: 8, kind: 'down' } })])
    expect(down.tone).toBe('down')
    expect(keys(down)).toEqual([
      'Far from the plan: {0} reps on your weakest set, the plan asked for at least {1}.',
      'We go lighter: {0} kg next time. Focus on technique more than numbers.'])
    expect(down.notes[0]).toEqual(['Far from the plan: {0} reps on your weakest set, the plan asked for at least {1}.', 4, 8])
    const [hold] = reviewRows([row({ today: [{ w: 50, r: 6 }], next: { w: 50, r: 8, kind: 'hold' } })])
    expect(keys(hold)).toContain('Same weight next time: own every rep before adding more.')
  })

  it('less weight than planned is named', () => {
    const [r] = reviewRows([row({ today: [{ w: 21.5, r: 15 }], plan: { w: 25, reps: 15, repsMin: 10 }, best: 25, next: { w: 21.5, r: 15, kind: 'hold' } })])
    expect(r.notes[0]).toEqual(['You used less than planned: {0} kg of {1} kg.', 21.5, 25])
  })

  it('a hold within the range asks for more reps; a first session sets the mark', () => {
    const [r] = reviewRows([row({ today: [{ w: 50, r: 9 }, { w: 50, r: 8 }], next: { w: 50, r: 10, kind: 'hold' } })])
    expect(r.notes).toEqual([['Same weight next time, aim for {0} reps on every set.', 10]])
    const [f] = reviewRows([row({ best: 0, first: true, next: null })])
    expect(f.tone).toBe('first')
  })

  it('a body-weight lift talks reps, not kilos', () => {
    const [r] = reviewRows([row({ today: [{ w: 0, r: 7 }, { w: 0, r: 5 }], plan: { w: 0, reps: 10, repsMin: 3 }, best: 0, next: { w: null, r: 8, kind: 'hold' } })])
    expect(r.notes).toEqual([['Next time aim for {0} reps.', 8]])
  })

  it('a past session reads what the next one did instead of the forecast', () => {
    const [up] = reviewRows([row({ next: null, after: { w: 52.5, r: 9 } })])
    expect(up.notes).toEqual([['Next session: {0} kg × {1}, {2} kg more.', 52.5, 9, 2.5]])
    const [same] = reviewRows([row({ next: null, after: { w: 50, r: 10 } })])
    expect(same.notes).toEqual([['Next session: same {0} kg, {1} reps.', 50, 10]])
    const [bw] = reviewRows([row({ today: [{ w: 0, r: 6 }], plan: {}, best: 0, next: null, after: { w: 0, r: 8 } })])
    expect(bw.notes).toEqual([['Next session: {0} reps.', 8]])
  })

  it('with nothing before or after, it still names the best set', () => {
    const [r] = reviewRows([row({ today: [{ w: 40, r: 8 }, { w: 45, r: 6 }], best: 45, plan: {}, next: null })])
    expect(r.notes).toEqual([['Best set: {0} kg × {1}.', 45, 6]])
  })
})

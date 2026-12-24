import { describe, it, expect } from 'vitest'
import { topSetOf, topSetSeries } from './top-set.js'

const set = (w, r, extra = {}) => ({ w, r, done: true, ...extra })
const wk = (d, sets, id = '0025') => ({ d, start: Date.parse(d + 'T10:00:00'), entries: [{ id, sets }] })

describe('topSetOf', () => {
  it('heaviest ticked work set, ties broken by reps; warm-ups and open sets ignored', () => {
    expect(topSetOf({ sets: [set(60, 8, { warmup: true }), set(50, 8), set(50, 10), { w: 70, r: 5, done: false }] })).toEqual({ w: 50, r: 10 })
  })
  it('reads each ticked side of a per-side set', () => {
    expect(topSetOf({ sets: [{ sides: { L: { w: 15, r: 15, done: true }, R: { w: 17.5, r: 12, done: true } } }] })).toEqual({ w: 17.5, r: 12 })
  })
  it('nothing without a loaded ticked set', () => {
    expect(topSetOf({ sets: [set(0, 10)] })).toBeNull()
  })
})

describe('topSetSeries', () => {
  const H = [wk('2026-12-14', [set(47.5, 8), set(47.5, 14)]), wk('2026-12-21', [set(47.5, 9), set(47.5, 15)])]
  it('one point per session, oldest first', () => {
    const { pts } = topSetSeries(H, '0025')
    expect(pts.map(p => [p.y, p.r])).toEqual([[47.5, 14], [47.5, 15]])
  })
  it('more reps at the same top weight is a record', () => {
    expect(topSetSeries(H, '0025').record).toBe(true)
  })
  it('the session in progress joins as a live point and can set a record', () => {
    const live = { d: '2026-12-24', entries: [{ id: '0025', sets: [set(50, 8), { w: 50, r: 8, done: false }] }] }
    const { pts, record } = topSetSeries(H, '0025', live)
    expect(pts[pts.length - 1]).toMatchObject({ y: 50, r: 8, live: true })
    expect(record).toBe(true)
  })
  it('a lighter live set is no record', () => {
    const live = { d: '2026-12-24', entries: [{ id: '0025', sets: [set(45, 10)] }] }
    expect(topSetSeries(H, '0025', live).record).toBe(false)
  })
  it('a live session with nothing ticked adds no point', () => {
    const live = { d: '2026-12-24', entries: [{ id: '0025', sets: [{ w: 50, r: 8, done: false }] }] }
    expect(topSetSeries(H, '0025', live).pts).toHaveLength(2)
  })
})

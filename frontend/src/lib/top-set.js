// Personal build: the heaviest work set of each session of one exercise, for the curve in a
// workout (in place of the estimated 1RM), so a new heaviest set shows the moment it is ticked.
// The session in progress joins as the last point (`live`), from its ticked work sets only.
// Pure.
import { isWarmupRow, isSideSet } from './workout-model.js'
import { workoutAt } from './history.js'

// The heaviest ticked work set of one entry: by weight, then reps. A per-side set reads each
// side that was ticked.
export function topSetOf(entry) {
  let best = null
  for (const s of (entry && entry.sets) || []) {
    if (isWarmupRow(s)) continue
    const rows = isSideSet(s) ? Object.values(s.sides || {}) : [s]
    for (const x of rows) {
      if (!x || !x.done) continue
      const w = Number(x.w) || 0, r = Number(x.r) || 0
      if (!(w > 0) || !(r > 0)) continue
      if (!best || w > best.w || (w === best.w && r > best.r)) best = { w, r }
    }
  }
  return best
}

/**
 * One point per session that trained `exId` with load: { t, d, y (kg), r, live }. `active` is
 * the workout in progress, or null. `record` is true when the last point is heavier than every
 * earlier one, or as heavy for more reps.
 */
export function topSetSeries(workouts, exId, active = null) {
  const pts = []
  const add = (w, live) => {
    let best = null
    for (const e of (w && w.entries) || []) {
      if (e.id !== exId) continue
      const b = topSetOf(e)
      if (b && (!best || b.w > best.w || (b.w === best.w && b.r > best.r))) best = b
    }
    if (best) pts.push({ t: live ? Date.now() : workoutAt(w), d: w.d, y: best.w, r: best.r, live })
  }
  ;(workouts || []).forEach(w => add(w, false))
  pts.sort((a, b) => a.t - b.t)
  if (active) add(active, true)
  const last = pts[pts.length - 1]
  const before = pts.slice(0, -1)
  const record = !!last && before.length > 0 && before.every(p => last.y > p.y || (last.y === p.y && last.r > p.r))
  return { pts, record }
}

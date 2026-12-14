// Personal build: the finish summary's coach notes — one or two plain sentences per lift about
// how it went against the plan and what the next session does about it. No AI: every sentence
// comes from numbers the app already holds — what was planned for today (entry.target), what was
// logged (the work sets and their RIR), the best weight ever logged before today, and what the
// next session will open at (finishCompare's `next`, which is buildPlannedEntry: the same call
// Start makes, so a note can never promise a number the next session won't use).
//
// reviewRows is pure over prepared rows, so the wording rules are tested without a store.
import { finishCompare } from './finish-compare.js'
import { isWarmupRow } from './workout-model.js'
import { rirOf } from './effort.js'
import { workoutAt } from './history.js'

const r1 = n => Math.round(n * 100) / 100

/**
 * rows: [{ id, today: [{w,r}], plan: { w, reps, repsMin }, rir, best, next: { w, r, kind } }]
 *   plan  what today's session asked for (weight, top of the rep range, bottom of it)
 *   rir   average RIR over today's rated work sets, or null
 *   best  heaviest work weight logged before today, or 0 when there is none
 * → [{ id, tone, notes: [[key, ...args], …] }]  tone: record | up | hold | down | first
 */
export function reviewRows(rows) {
  return (rows || []).map(row => {
    const sets = row.today || []
    if (!sets.length) return null
    const top = Math.max(...sets.map(s => s.w))
    const low = Math.min(...sets.map(s => s.r))
    const total = sets.reduce((n, s) => n + s.r, 0)
    const p = row.plan || {}
    const notes = []
    let tone = 'hold'
    const loaded = top > 0

    // 1. A record first: it is the line you want to read.
    if (loaded && row.best > 0 && top > row.best + 1e-9) {
      tone = 'record'
      notes.push(['New all-time best: {0} kg (was {1} kg).', top, row.best])
    } else if (loaded && !(row.best > 0) && row.first) {
      tone = 'first'
      notes.push(['First time logged: {0} kg × {1} is your starting mark.', top, low])
    }

    // 2. Against the plan: below the weight asked for, or short of the bottom of the range.
    const short = p.repsMin > 0 && low < p.repsMin
    if (loaded && p.w > 0 && top < p.w - 1e-9) notes.push(['You used less than planned: {0} kg of {1} kg.', top, p.w])
    if (short) {
      tone = tone === 'record' ? tone : 'down'
      notes.push(['Far from the plan: {0} reps on your weakest set, the plan asked for at least {1}.', low, p.repsMin])
    }

    // 3. What the next session does about it.
    const n = row.next
    if (n) {
      const dw = n.w != null && loaded ? r1(n.w - top) : 0
      if (n.kind === 'up' && dw > 0) {
        if (tone !== 'record') tone = 'up'
        if (row.rir != null && row.rir >= 3) notes.push(['The weight was light (RIR {0}): next time {1} kg, {2} kg more, for {3} reps.', row.rir, n.w, dw, n.r ?? p.reps])
        else notes.push(['You hit the top of the range: next time {0} kg (+{1} kg) for {2} reps.', n.w, dw, n.r ?? p.reps])
      } else if (n.kind === 'down' || n.kind === 'deload') {
        if (tone !== 'record') tone = 'down'
        notes.push(['We go lighter: {0} kg next time. Focus on technique more than numbers.', n.w])
      } else if (short) {
        notes.push(['Same weight next time: own every rep before adding more.'])
      } else if (!loaded) {
        notes.push(['Next time aim for {0} reps.', n.r ?? p.reps])
      } else {
        const more = n.r != null && n.r > low ? n.r : null
        notes.push(more ? ['Same weight next time, aim for {0} reps on every set.', more] : ['Same weight next time: more reps before more weight.'])
      }
    }
    // A past session, read from the history: what the next session actually did, not a plan.
    const a = row.after
    if (a) {
      if (a.w > 0 && loaded) {
        const d = r1(a.w - top)
        notes.push(d > 0 ? ['Next session: {0} kg × {1}, {2} kg more.', a.w, a.r, d]
          : d < 0 ? ['Next session: {0} kg × {1}, {2} kg less.', a.w, a.r, -d]
            : ['Next session: same {0} kg, {1} reps.', a.w, a.r])
      } else notes.push(['Next session: {0} reps.', a.r])
    }
    if (!loaded && !n && !a) notes.push(['{0} reps in total.', total])
    // Nothing to compare with and nothing after it (an imported session, a lift not in any
    // routine): at least the set that mattered.
    if (!notes.length && loaded) notes.push(['Best set: {0} kg × {1}.', top, Math.max(...sets.filter(x => x.w === top).map(x => x.r))])
    return { id: row.id, tone, notes }
  }).filter(Boolean)
}

/** The rows reviewRows reads, from the state right after `w` was saved. */
export function reviewSession(st, w) {
  const cmp = finishCompare(st, w)
  const before = (st?.workouts || []).filter(x => x && x !== w && x.id !== w?.id && workoutAt(x) < workoutAt(w))
  // Opened from the history, a session usually has later ones: for an exercise trained again
  // since, "next time" is what that next session did, and the plan's forecast (which is about
  // the session still to come) is left out. The latest session of a lift keeps the forecast.
  const later = (st?.workouts || []).filter(x => x && x !== w && x.id !== w?.id && workoutAt(x) > workoutAt(w))
    .sort((a, b) => workoutAt(a) - workoutAt(b))
  const afterOf = id => {
    for (const x of later) {
      let top = -1, reps = 0
      for (const e of x.entries || []) if (e?.id === id) for (const s of e.sets || []) {
        if (!s?.done || isWarmupRow(s) || !(Number(s.r) > 0)) continue
        const kg = Number(s.w) || 0, r = Math.round(Number(s.r))
        if (kg > top || (kg === top && r > reps)) { top = kg; reps = r }
      }
      if (top >= 0) return { w: top, r: reps }
    }
    return null
  }
  return reviewRows(cmp.map(row => {
    const entry = (w.entries || []).find(e => e?.id === row.id) || {}
    const tg = entry.target || {}
    const rated = (entry.sets || []).filter(s => s?.done && !isWarmupRow(s)).map(rirOf).filter(v => v != null)
    let best = 0
    for (const x of before) for (const e of x.entries || []) {
      if (e?.id !== row.id) continue
      for (const s of e.sets || []) if (s?.done && !isWarmupRow(s) && Number(s.w) > best) best = Number(s.w)
    }
    const after = afterOf(row.id)
    return {
      id: row.id, today: row.today, next: after ? null : row.next, after, best, first: !row.last,
      rir: rated.length ? Math.round(rated.reduce((a, b) => a + b, 0) / rated.length * 10) / 10 : null,
      plan: { w: Number(tg.weight) || 0, reps: Number(tg.reps) || 0, repsMin: Number(tg.repsMin) || 0 },
    }
  }))
}

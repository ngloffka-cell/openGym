// "Short on time": fits a session into the minutes you have. It never touches the routine, only
// the session's own entries, and never an exercise that already has a logged set.
//
// What goes first: the long rests between warm-up sets, then third and fourth sets (the first hard sets give most of the stimulus), then
// exercises whose muscles the rest of the session already trains, then second sets, then whatever
// adds least, small muscles before big ones. Warm-ups stay: a rushed heavy set needs them more.
import { exOr } from './exercises.js'
import { modeOf, isPerSide, supersetUnits } from './history.js'
import { musclesOf } from './muscles.js'
import { isWarmupRow } from './workout-model.js'
import { restSecFor, warmupRestSecFor } from './supersetFlow.js'
import { isPyramid } from './pyramid.js'

const SETUP_SEC = 45     // walking over, loading the bar, adjusting the bench
const REP_SEC = 3.5
const WARMUP_REST = 60  // between warm-up sets; the rest before the first work set is untouched
const BIG = new Set(['chest', 'upper-back', 'quadriceps', 'hamstring', 'gluteal'])
const REDUNDANT = 0.5    // adds less than half a small muscle's worth on top of the rest

const rowsOf = entry => (Array.isArray(entry?.sets) ? entry.sets : [])
const started = entry => rowsOf(entry).some(s => s.done)
const workRows = entry => rowsOf(entry).filter(s => !isWarmupRow(s))

const setSec = (entry, s) => {
  const mode = modeOf({ ...entry.target, id: entry.id })
  if (mode === 'cardio') return (Number(s.min) || 0) * 60
  if (mode === 'time') return Number(s.sec) || Number(entry.target?.sec) || 30
  // A per-side row's own `r` is already both sides' reps together (lib/history.js isPerSide).
  return Math.max(15, (Number(s.r) || 0) * REP_SEC)
}

/** Seconds the sets still to do will take, rests and set-up included. */
export function sessionSeconds(entries, defaultRestSec = 0) {
  let sec = 0
  for (const unit of supersetUnits(entries)) {
    const rest = restSecFor(entries, unit, defaultRestSec)
    for (const [k, idx] of unit.entries()) {
      const entry = entries[idx]
      const left = rowsOf(entry).map((s, i) => ({ s, i })).filter(x => !x.s.done)
      if (!left.length) continue
      if (!started(entry)) sec += SETUP_SEC
      for (const { s, i } of left) {
        sec += setSec(entry, s)
        // A superset rests once a round: after its last member.
        if (k === unit.length - 1) sec += warmupRestSecFor(entry, i, rest)
      }
    }
  }
  return sec
}

export const sessionMinutes = (entries, defaultRestSec) => Math.round(sessionSeconds(entries, defaultRestSec) / 60)

// Sets can only be taken off plain straight sets. Where each set has its own job (a pyramid, a
// back-off, triple progression's aims, a hold per side, rest-pause) the exercise stays whole.
const trimmable = entry => {
  const target = entry.target || {}
  return !started(entry) && modeOf({ ...target, id: entry.id }) !== 'cardio' && !isPyramid(target) && !target.backoffStep &&
    !target.rowReps && !target.intensifier && !(modeOf({ ...target, id: entry.id }) === 'time' && isPerSide(target))
}

/** The entry with its ramp resting a minute at most: light sets need no more, and nothing is lost. */
function quickWarmup(entry) {
  if (started(entry) || !rowsOf(entry).some(isWarmupRow)) return entry
  const own = Number(entry.target?.warmupRestSec)
  return { ...entry, target: { ...entry.target, warmupRestSec: own > 0 ? Math.min(own, WARMUP_REST) : WARMUP_REST } }
}

/** The entry with only `n` of its work sets: the last ones, so a set to failure stays the last. */
function withSets(entry, n) {
  const work = workRows(entry)
  if (n >= work.length) return entry
  const keep = new Set(work.slice(work.length - n))
  // The target follows, or the next session would read the missing sets as failed ones.
  return { ...entry, sets: rowsOf(entry).filter(s => isWarmupRow(s) || keep.has(s)), target: { ...entry.target, sets: n } }
}

/**
 * The session cut to `minutes`. Returns `{ entries, plan, minutes, fits }`: the entries that
 * stay, in order; `plan`, one row per original entry with the work sets it keeps (`keep`, 0 is
 * left out) out of `sets`; the estimate; and whether it got under the limit. `locked` is the
 * index of an entry that has to stay (the one on screen).
 */
export function shortenSession(entries, minutes, defaultRestSec = 0, locked = -1) {
  const given = Array.isArray(entries) ? entries : []
  const list = sessionSeconds(given, defaultRestSec) > minutes * 60 ? given.map(quickWarmup) : given
  const full = list.map(e => workRows(e).length)
  const keep = [...full]
  const inn = list.map(() => true)
  const limit = minutes * 60
  const build = () => list.flatMap((e, i) => (inn[i] ? [trimmable(e) ? withSets(e, keep[i]) : e] : []))
  const over = () => sessionSeconds(build(), defaultRestSec) > limit
  const muscles = list.map(e => musclesOf(exOr(e.id)))
  const droppable = i => inn[i] && i !== locked && !started(list[i]) && inn.filter(Boolean).length > 1

  // What entry i trains that no other entry still in the session does.
  const worth = i => Object.entries(muscles[i]).reduce((sum, [m, w]) => {
    const others = list.reduce((best, _, j) => (j !== i && inn[j] ? Math.max(best, muscles[j][m] || 0) : best), 0)
    return sum + Math.max(0, w - others) * (BIG.has(m) ? 2 : 1)
  }, 0)
  const cutSet = floor => {
    let at = -1
    list.forEach((e, i) => { if (inn[i] && keep[i] > floor && trimmable(e) && (at < 0 || keep[i] >= keep[at])) at = i })
    if (at >= 0) keep[at]--
    return at >= 0
  }
  const drop = below => {
    let at = -1, least = below
    list.forEach((_, i) => { if (droppable(i)) { const v = worth(i); if (v <= least) { at = i; least = v } } })
    if (at >= 0) inn[at] = false
    return at >= 0
  }
  while (over() && (cutSet(2) || drop(REDUNDANT) || cutSet(1) || drop(Infinity))) { /* until it fits */ }

  // Dropping something long can leave room: the most useful things that fit come back.
  if (!over()) {
    const left = list.map((_, i) => i).filter(i => !inn[i])
    while (left.length) {
      const [i] = left.splice(left.reduce((b, x, k) => (worth(x) > worth(left[b]) ? k : b), 0), 1)
      const was = keep[i]
      inn[i] = true
      if (over() && trimmable(list[i])) keep[i] = Math.min(1, full[i])
      if (over()) { inn[i] = false; keep[i] = was }
    }
    list.forEach((_, i) => { while (inn[i] && keep[i] < full[i]) { keep[i]++; if (over()) { keep[i]--; break } } })
  }
  const out = build()
  return {
    entries: out,
    plan: list.map((e, i) => ({ id: e.id, sets: full[i], keep: inn[i] ? (trimmable(e) ? keep[i] : full[i]) : 0 })),
    minutes: sessionMinutes(out, defaultRestSec),
    fits: !over(),
    warmups: list.some((e, i) => e !== given[i] && inn[i]),   // their rests were shortened
  }
}

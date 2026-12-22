// Personal build: the cards that make Home worth opening. Benchmarked against what the training
// apps put first (Hevy: weekly stats against last week and a week streak; Fitbod: today's
// session and the muscles it hits; Apple Fitness: one bold ring of progress) and against what
// the motivation research says lasts: feedback on your own performance and goals, more than
// generic quotes. So: today's session as the hero, the week against its target, your strength
// curves with the records, twelve weeks of hard sets, and one principle of the plan.
import { useMemo } from 'react'
import { exOr } from '../lib/exercises.js'
import { exerciseNameText, fmtNum, fmtDate, isoOf, startOfWeek, weekStartOf } from '../lib/format.js'
import { t } from '../lib/i18n.js'
import { e1rmSeries } from '../lib/onerm.js'
import { celebCompare, thingNear, CELEB_EX, THINGS } from '../lib/celebs.js'
import { musclesOf, MUSCLE_NAME } from '../lib/muscles.js'
import { isWarmupRow } from '../lib/workout-model.js'
import { buildCombinedEntries } from '../lib/session-merge.js'
import { sessionMinutes } from '../lib/short-session.js'
import Icon from './Icon.jsx'
import { Thumb } from './Media.jsx'
import { jakeWhy } from '../lib/jake.js'
import { workoutAt } from '../lib/history.js'
import { Button } from './ui.jsx'
import { useUI } from '../store/useUI.js'
import { useStore } from '../store/useStore.js'

const DAY = 864e5
const shortName = id => exerciseNameText(exOr(id)).replace(/\s*\(.*\)\s*$/, '')

/** Good morning / afternoon / evening, by the clock. */
export function greeting(now = new Date()) {
  const h = now.getHours()
  return h < 12 ? t('Good morning') : h < 20 ? t('Good afternoon') : t('Good evening')
}

/** Today's session, big: what it is, how long, which muscles, one button. */
export function HeroToday({ S, routineIds, name, state, onStart, onShort, onOther, nextLabel }) {
  const info = useMemo(() => {
    if (!routineIds?.length) return null
    const { entries } = buildCombinedEntries(S, routineIds)
    const sets = entries.reduce((n, e) => n + (e.sets || []).filter(s => !isWarmupRow(s)).length, 0)
    const score = {}
    entries.forEach(e => Object.entries(musclesOf(exOr(e.id)) || {}).forEach(([k, v]) => {
      if (MUSCLE_NAME[k] && k !== 'cardiovascular system') score[k] = (score[k] || 0) + v
    }))
    const muscles = Object.entries(score).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => k)
    // Time: your own when this routine has been done before (the median of its last three,
    // so one interrupted session does not skew it), else the estimate from sets, reps and rests.
    const past = (S.workouts || []).filter(w => routineIds.length === 1 && (Array.isArray(w.routineIds) ? w.routineIds : [w.routineId]).includes(routineIds[0]) && w.end > w.start)
      .slice(-3).map(w => (w.end - w.start) / 60000).sort((a, b) => a - b)
    const own = past.length >= 2 ? Math.round(past[Math.floor(past.length / 2)]) : null
    return { n: entries.length, sets, min: own ?? sessionMinutes(entries, S.restSec), ownTime: own != null, muscles: muscles.slice(0, 4), ids: entries.map(e => e.id) }
  }, [S, routineIds])

  const label = state === 'active' ? t('In progress') : state === 'done' ? t('Done today') : info ? t('Today') : t('Rest day')
  return <div className={'hero card' + (state === 'done' ? ' done' : '') + (!info && state !== 'active' ? ' rest' : '')}>
    <div className="hero-lbl">{label}</div>
    <div className="hero-ttl">{name || t('Recover and come back stronger')}</div>
    {info && state !== 'done' && <>
      <div className="hero-meta">
        <span><Icon name="dumbbell" />{t('{0} exercises', info.n)}</span>
        <span><Icon name="list" />{t('{0} sets', info.sets)}</span>
        {info.min > 0 && <span title={info.ownTime ? t('Your recent sessions') : t('Estimated')}><Icon name="clock" />~{info.min} min</span>}
      </div>
      <div className="hero-thumbs">{info.ids.map((id, i) => <div key={i} className="hero-th" title={shortName(id)}><Thumb ex={exOr(id)} /></div>)}</div>
      <div className="hero-mus">{info.muscles.map(k => <span key={k} className="tag">{t(MUSCLE_NAME[k])}</span>)}</div>
    </>}
    {!info && state !== 'active' && nextLabel && <div className="hero-ex">{nextLabel}</div>}
    {state === 'done' && <div className="hero-ex">{t('Session logged. Rest, eat, sleep: that is where you grow.')}</div>}
    {(info || state === 'active') && state !== 'done' && <button className="hero-go" onClick={onStart}>
      <Icon name="play" />{state === 'active' ? t('Resume') : t('Start')}
    </button>}
    <div className="hero-alt">
      {info && state === 'ready' && onShort && <button onClick={onShort}><Icon name="clock" />{t('Short on time')}</button>}
      {state !== 'active' && <button onClick={onOther}><Icon name="swap" />{t('Choose a different workout')}</button>}
    </div>
  </div>
}

// The week's target. A rotation of A and B plans two sessions a pass, but three a week (ABA,
// then BAB) is the plan, so the target is your own number when you set one (S.weeklyGoal),
// else what the schedule plans.
function GoalSheet({ close }) {
  const cur = useStore(s => s.S.weeklyGoal) || 0
  const set = n => useStore.getState().update(s => { s.weeklyGoal = n || null })
  return <>
    <h2 style={{ marginTop: 0 }}>{t('Workouts per week')}</h2>
    <div className="small dim" style={{ marginBottom: 12 }}>{t('Your weekly target, for the ring on Home. Automatic follows the plan: two with a rotation of A and B.')}</div>
    <div className="goal-pick">
      <button className={!cur ? 'on' : ''} onClick={() => set(0)}>{t('Auto')}</button>
      {[1, 2, 3, 4, 5, 6].map(n => <button key={n} className={cur === n ? 'on' : ''} onClick={() => set(n)}>{n}</button>)}
    </div>
    <Button variant="primary" onClick={close}>{t('Done')}</Button>
  </>
}
const openGoal = () => useUI.getState().openSheet(close => <GoalSheet close={close} />)

/** This week against its target, and the streak of weeks. */
export function WeekCard({ done, planned, streak, goal: own, children }) {
  const goal = Math.max(own || planned || 0, 1)
  const pct = Math.min(1, done / goal)
  const left = Math.max(0, goal - done)
  const R = 26, C = 2 * Math.PI * R
  return <div className="card weekcard">
    <div className="wk-top">
      <button className="wk-ringbtn" onClick={openGoal} aria-label={t('Workouts per week')}>
      <svg width="68" height="68" viewBox="0 0 68 68" className="wk-ring" aria-hidden="true">
        <circle cx="34" cy="34" r={R} fill="none" stroke="var(--surface-3)" strokeWidth="8" />
        {pct > 0 && <circle cx="34" cy="34" r={R} fill="none" stroke={pct >= 1 ? 'var(--green)' : 'var(--acc)'} strokeWidth="8" strokeLinecap="round"
          strokeDasharray={`${C * pct} ${C}`} transform="rotate(-90 34 34)" />}
        <text x="34" y="35" textAnchor="middle" dominantBaseline="central" fontSize="17" fontWeight="800" fill="var(--label)">{done}/{goal}</text>
      </svg>
      </button>
      <div className="wk-txt">
        <div className="wk-big">{pct >= 1 ? t('Week complete') : t('{0} to go this week', left)}</div>
        <div className="wk-streak"><Icon name="flame" style={{ color: 'var(--orange)' }} />{t('{0} week streak', streak)}</div>
      </div>
    </div>
    {children}
  </div>
}

/** Strength: the weight you actually lift for a working set, lift by lift — the heaviest work
 *  set of each session and its reps — and how it moved over about two months. */
function workSeries(S, id) {
  const pts = []
  for (const w of S.workouts || []) {
    let top = -1, reps = 0
    for (const e of w.entries || []) {
      if (e?.id !== id) continue
      for (const s of e.sets || []) {
        if (!s?.done || isWarmupRow(s) || !(Number(s.r) > 0)) continue
        const kg = Number(s.w) || 0, r = Math.round(Number(s.r))
        if (kg > top || (kg === top && r > reps)) { top = kg; reps = r }
      }
    }
    if (top >= 0) pts.push({ t: workoutAt(w), d: w.d, w: top, r: reps, y: top > 0 ? top : reps })
  }
  return pts
}
export function StrengthCard({ S }) {
  const data = useMemo(() => {
    const now = Date.now()
    const ids = [...new Set((S.routines || []).flatMap(r => (r.ex || []).map(e => e.id)))]
    const lifts = []
    ids.forEach(id => {
      const pts = workSeries(S, id)
      if (pts.length < 2 || !(pts.at(-1).w > 0)) return
      const last = pts[pts.length - 1]
      const base = pts.find(p => p.t >= now - 56 * DAY && p !== last) || pts[0]
      lifts.push({ id, pts: pts.slice(-10), last, base, dw: Math.round((last.w - base.w) * 100) / 100 })
    })
    lifts.sort((a, b) => b.last.w - a.last.w)
    // Records in the last 30 days: a session whose working weight beat every earlier one.
    const all = new Set((S.workouts || []).flatMap(w => (w.entries || []).map(e => e.id)))
    let records = 0
    all.forEach(id => {
      let best = 0
      workSeries(S, id).forEach((p, i) => { if (p.w > best) { if (i > 0 && p.t >= now - 30 * DAY) records++; best = p.w } })
    })
    return { lifts: lifts.slice(0, 5), records }
  }, [S.workouts, S.routines])
  if (!data.lifts.length) return null
  return <div className="card strength">
    <div className="row between" style={{ marginBottom: 8 }}>
      <h2 style={{ margin: 0 }}>{t('Your strength')}</h2>
      {data.records > 0 && <span className="tag nocap exprog-rec"><Icon name="trophy" />{t('{0} records this month', data.records)}</span>}
    </div>
    {data.lifts.map(l => <div key={l.id} className="lift">
      <div className="lift-n">{shortName(l.id)}<span>{t('since {0}', fmtDate(l.base.d, true))}</span></div>
      <Spark pts={l.pts} up={l.dw >= 0} />
      <div className="lift-v">{fmtNum(l.last.w)}<span> {S.unit} × {l.last.r}</span>
        <div className={'lift-d' + (l.dw > 0 ? ' up' : l.dw < 0 ? ' down' : '')}>{(l.dw > 0 ? '+' : l.dw < 0 ? '−' : '±') + fmtNum(Math.abs(l.dw)) + ' ' + S.unit}</div>
      </div>
    </div>)}
    <div className="small dim" style={{ marginTop: 6 }}>{t('Your heaviest working set last session, and how it moved.')}</div>
  </div>
}

function Spark({ pts, up }) {
  const W = 84, H = 30
  const ys = pts.map(p => p.y), lo = Math.min(...ys), hi = Math.max(...ys), span = hi - lo || 1
  const xy = pts.map((p, i) => [i / (pts.length - 1) * (W - 4) + 2, H - 3 - (p.y - lo) / span * (H - 6)])
  const d = xy.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(' ')
  const col = up ? 'var(--green)' : 'var(--orange)'
  return <svg className="spark" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
    <path d={d} fill="none" stroke={col} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    <circle cx={xy.at(-1)[0]} cy={xy.at(-1)[1]} r="2.6" fill={col} />
  </svg>
}

// A line from the plan's philosophy, one a day, in italics and nothing else. On a training day
// it is about one of today's exercises when the philosophy has something to say about it (the
// "Recommended by Jake" reasons, lib/jake.js, with their episode); otherwise one of the plan's
// ideas. Paraphrases of the podcast's topics and the plan, never quotes of anyone.
const IDEAS = [
  'Few sets, but real ones: the last one to failure.',
  'Hit the top of the rep range on every set, then add weight.',
  'Stable exercises let you reach failure safely.',
  'Rest long enough on the big lifts: more reps in the next set.',
  'Weeks of consistency beat one perfect session.',
  'Control the way down: the stretch under load counts too.',
  'Rate the RIR: it sets next time’s weight.',
  'Sleep and protein: the muscle grows outside the gym.'
]
export function QuoteLine({ ids }) {
  const day = Math.floor(Date.now() / DAY)
  const picks = (ids || []).map(jakeWhy).filter(Boolean)
  const pool = [...picks, ...picks, ...IDEAS]   // today's exercises come up twice as often
  const raw = t(pool[day % pool.length])
  const m = raw.match(/^(.*?)\s*\(([^)]*(?:ep\.|Beardsley)[^)]*)\)\s*$/)
  const text = m ? m[1] : raw, src = m ? m[2] : null
  return <div className="quote"><em>{text}</em>{src && <span className="quote-src">{src}</span>}</div>
}

// Your lifts next to famous, fictional and record marks, and your working weight next to things
// of about that weight (lib/celebs.js). The figures are unofficial, and the screen says so.
const latestOf = (S, id) => { const pts = e1rmSeries(S, id); return pts.length ? pts[pts.length - 1].y : 0 }
const LIFT_IDS = lift => Object.keys(CELEB_EX).filter(id => CELEB_EX[id].lift === lift)
// Home: the lift's version in your routines (bench 0025 over the Smith one if that is what you
// train), else whichever was logged most recently.
function liftIdFor(S, lift) {
  const ids = LIFT_IDS(lift)
  const planned = new Set((S.routines || []).flatMap(r => (r.ex || []).map(e => e.id)))
  const inPlan = ids.filter(id => planned.has(id) && latestOf(S, id) > 0)
  if (inPlan.length) return inPlan[0]
  let best = null, at = -1
  for (const id of ids) { const pts = e1rmSeries(S, id); const p = pts[pts.length - 1]; if (p && p.t > at) { at = p.t; best = id } }
  return best
}
const CAT = { famous: 'Famous', fiction: 'Fiction', record: 'Record', thing: 'Object' }

function celebText(c, unit) {
  if (!c) return null
  if (!c.next) return t('Past every mark on the list. Last one: {0} ({1} {2}).', c.passed.name, fmtNum(c.passed.kg), unit)
  return t('{0}% of {1} ({2} {3}). {4} {5} to go.', c.next.pct, c.next.name, fmtNum(c.next.kg), unit, fmtNum(c.next.gap), unit)
}
const thingText = (th, kg, unit, perBell) => {
  const lead = perBell ? t('Each dumbbell ({0})', fmtNum(kg) + ' ' + unit) : t('Your working weight ({0})', fmtNum(kg) + ' ' + unit)
  return th.ratio >= 1.15 ? t('{0} ≈ {1} × {2}', lead, fmtNum(th.ratio), th.name) : t('{0} ≈ {1}', lead, th.name)
}

/** Under an exercise in the workout: the famous mark to chase (bench, squat) and what today's
 *  working weight compares with (any loaded exercise). */
export function CelebLine({ S, exId, kg, perBell }) {
  const c = useMemo(() => (CELEB_EX[exId] ? celebCompare(exId, latestOf(S, exId)) : null), [S.workouts, exId])
  const th = thingNear(kg)
  if (!c && !th) return null
  return <div className="celeb small">
    {c && <div className="celeb-l"><Icon name="trophy" /><span>{celebText(c, S.unit)}{c.passed && c.next ? ' ' + t('You already pass {0}.', c.passed.name) : ''}
      <span className="celeb-note"> {t(CAT[c.next?.cat || c.passed?.cat])} · {t('Unofficial estimate')}{c.smith ? ' · ' + t('Smith vs free weight') : ''}</span></span></div>}
    {th && <div className="celeb-l"><Icon name="dumbbell" /><span>{thingText(th, kg, S.unit, perBell)}{th.src ? <span className="celeb-note"> · {th.src}</span> : <span className="celeb-note"> · {t('approx.')}</span>}</span></div>}
  </div>
}

/** Home: bench and squat on a ladder of famous, fictional and record marks. */
export function CelebCard({ S }) {
  const rows = useMemo(() => ['bench', 'squat'].map(lift => {
    const id = liftIdFor(S, lift)
    const est = id ? latestOf(S, id) : 0
    return est > 0 ? { lift, id, est, c: celebCompare(id, est) } : null
  }).filter(Boolean), [S.workouts, S.routines])
  if (!rows.length) return null
  return <div className="card celeb-card">
    <div className="row between" style={{ marginBottom: 4 }}><h2 style={{ margin: 0 }}>{t('You vs famous lifts')}</h2></div>
    {rows.map(({ lift, id, est, c }) => {
      const me = { name: t('You'), kg: Math.round(est * 10) / 10, me: true }
      // A thing just under and just over you, so the ladder has a step near where you are.
      const under = THINGS.filter(x => x.kg <= est).pop()
      const over = THINGS.find(x => x.kg > est)
      const things = [under, over].filter(Boolean).filter(x => !c.next || x.kg < c.next.kg).map(x => ({ ...x, cat: 'thing' }))
      const ladder = [...c.around, ...things, me].sort((a, b) => b.kg - a.kg)
      return <div key={lift} className="celeb-row">
        <div className="celeb-hd"><strong>{lift === 'bench' ? t('Bench press') : t('Squat')}{CELEB_EX[id].smith ? ' (Smith)' : ''}</strong><span>{fmtNum(me.kg)} {S.unit} {t('est. 1RM')}</span></div>
        {c.next && <div className="celeb-bar"><i style={{ width: Math.min(100, c.next.pct) + '%' }} /></div>}
        <div className="small muted">{celebText(c, S.unit)}</div>
        <div className="ladder">{ladder.map((m, k) => <div key={k} className={'ladder-r' + (m.me ? ' me' : '')}>
          <span className="ladder-kg">{fmtNum(m.kg)}{m.hi ? '–' + fmtNum(m.hi) : ''}</span>
          <span className="ladder-n">{m.name}</span>
          {!m.me && <span className={'ladder-c ' + m.cat}>{t(CAT[m.cat])}</span>}
        </div>)}</div>
      </div>
    })}
    <div className="celeb-note">{t('Marks are unofficial: self-reports and estimates from fitness sites (Turtle Strength, The Barbell, Men’s Health AU, Man of Many), fan readings of comics, and competition marks as reported (powerliftingrecords.com, fitnessvolt.com, BarBend, El Tipógrafo). Smith lifts are compared as if free weight.')}</div>
  </div>
}

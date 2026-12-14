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
import { musclesOf, MUSCLE_NAME } from '../lib/muscles.js'
import { isWarmupRow } from '../lib/workout-model.js'
import { buildCombinedEntries } from '../lib/session-merge.js'
import { sessionMinutes } from '../lib/short-session.js'
import Icon from './Icon.jsx'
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
    return { n: entries.length, sets, min: sessionMinutes(entries, S.restSec), muscles, names: entries.map(e => shortName(e.id)) }
  }, [S, routineIds])

  const label = state === 'active' ? t('In progress') : state === 'done' ? t('Done today') : info ? t('Today') : t('Rest day')
  return <div className={'hero card' + (state === 'done' ? ' done' : '') + (!info && state !== 'active' ? ' rest' : '')}>
    <div className="hero-lbl">{label}</div>
    <div className="hero-ttl">{name || t('Recover and come back stronger')}</div>
    {info && state !== 'done' && <>
      <div className="hero-meta">
        <span><Icon name="dumbbell" />{t('{0} exercises', info.n)}</span>
        <span><Icon name="list" />{t('{0} sets', info.sets)}</span>
        {info.min > 0 && <span><Icon name="clock" />~{info.min} min</span>}
      </div>
      <div className="hero-mus">{info.muscles.map(k => <span key={k} className="tag">{t(MUSCLE_NAME[k])}</span>)}</div>
      <div className="hero-ex">{info.names.join(' · ')}</div>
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

/** Strength: the estimated 1RM curves of the lifts you train now, and the records. */
export function StrengthCard({ S }) {
  const data = useMemo(() => {
    const now = Date.now()
    const ids = new Set((S.routines || []).flatMap(r => (r.ex || []).map(e => e.id)))
    const lifts = []
    ids.forEach(id => {
      const pts = e1rmSeries(S, id)
      if (pts.length < 2) return
      const last = pts[pts.length - 1]
      // Against about two months ago: the oldest point inside 8 weeks, else the first one.
      const base = pts.find(p => p.t >= now - 56 * DAY && p !== last) || pts[0]
      lifts.push({ id, pts: pts.slice(-10), last, base, pct: base.y ? (last.y - base.y) / base.y * 100 : 0 })
    })
    lifts.sort((a, b) => b.last.y - a.last.y)
    // Records in the last 30 days, across everything logged: a session that beat every earlier one.
    const all = new Set((S.workouts || []).flatMap(w => (w.entries || []).map(e => e.id)))
    let records = 0
    all.forEach(id => {
      let best = 0
      e1rmSeries(S, id).forEach((p, i) => { if (p.y > best) { if (i > 0 && p.t >= now - 30 * DAY) records++; best = p.y } })
    })
    return { lifts: lifts.slice(0, 4), records }
  }, [S.workouts, S.routines])
  if (!data.lifts.length) return null
  return <div className="card strength">
    <div className="row between" style={{ marginBottom: 8 }}>
      <h2 style={{ margin: 0 }}>{t('Your strength')}</h2>
      {data.records > 0 && <span className="tag nocap exprog-rec"><Icon name="trophy" />{t('{0} records this month', data.records)}</span>}
    </div>
    {data.lifts.map(l => <div key={l.id} className="lift">
      <div className="lift-n">{shortName(l.id)}<span>{t('since {0}', fmtDate(l.base.d, true))}</span></div>
      <Spark pts={l.pts} up={l.pct >= 0} />
      <div className="lift-v">{fmtNum(Math.round(l.last.y))}<span> {S.unit}</span>
        <div className={'lift-d' + (l.pct > 0.5 ? ' up' : l.pct < -0.5 ? ' down' : '')}>{(l.pct >= 0 ? '+' : '−') + Math.abs(Math.round(l.pct)) + '%'}</div>
      </div>
    </div>)}
    <div className="small dim" style={{ marginTop: 6 }}>{t('Estimated 1RM: it rises whether you add weight or reps.')}</div>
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

/** Twelve weeks of hard sets (work sets done, warm-ups out), this week lit. */
export function ActivityCard({ S }) {
  const weeks = useMemo(() => {
    const ws = weekStartOf(S)
    const cur = startOfWeek(isoOf(new Date()), ws).getTime()
    const out = Array.from({ length: 12 }, (_, i) => ({ t: cur - (11 - i) * 7 * DAY, sets: 0, n: 0 }))
    ;(S.workouts || []).forEach(w => {
      const k = Math.round((startOfWeek(w.d, ws).getTime() - out[0].t) / (7 * DAY))
      if (k < 0 || k > 11) return
      out[k].n++
      ;(w.entries || []).forEach(e => (e.sets || []).forEach(s => {
        if (s.done && !isWarmupRow(s)) out[k].sets++
      }))
    })
    return out
  }, [S.workouts, S.weekStart])
  const max = Math.max(...weeks.map(w => w.sets), 1)
  const total = weeks.reduce((n, w) => n + w.n, 0)
  const thisW = weeks[11], lastW = weeks[10]
  return <div className="card activity">
    <div className="row between" style={{ marginBottom: 10 }}>
      <h2 style={{ margin: 0 }}>{t('Activity')}</h2>
      <span className="small dim">{t('{0} workouts in 12 weeks', total)}</span>
    </div>
    <div className="bars">
      {weeks.map((w, i) => <div key={i} className={'bar' + (i === 11 ? ' now' : '')} title={t('{0} sets', w.sets)}>
        <i style={{ height: Math.max(w.sets ? 6 : 2, w.sets / max * 64) }} />
      </div>)}
    </div>
    <div className="row between small" style={{ marginTop: 8 }}>
      <span className="dim">{t('Hard sets per week')}</span>
      <span><b>{thisW.sets}</b> <span className="dim">{t('this week')} · {lastW.sets} {t('last week')}</span></span>
    </div>
  </div>
}

// The plan's principles, one a day. Written for this app as a summary of the plan it follows
// (opengym-coach/FILOSOFIA.md), not quotes of anyone.
const PRINCIPLES = [
  'Few sets, but real ones: the last one to failure.',
  'Hit the top of the rep range on every set, then add weight.',
  'Stable exercises let you reach failure safely.',
  'Rest long enough on the big lifts: more reps in the next set.',
  'Weeks of consistency beat one perfect session.',
  'Control the way down: the stretch under load counts too.',
  'Rate the RIR: it sets next time’s weight.',
  'Sleep and protein: the muscle grows outside the gym.'
]
export function PrincipleCard() {
  const i = Math.floor(Date.now() / DAY) % PRINCIPLES.length
  return <div className="card principle">
    <Icon name="lightbulb" />
    <div><div className="hero-lbl" style={{ color: 'var(--yellow)' }}>{t('Principle of the day')}</div><div>{t(PRINCIPLES[i])}</div></div>
  </div>
}

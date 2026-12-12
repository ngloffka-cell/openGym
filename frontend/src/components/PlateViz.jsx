import { fmtPlate } from '../lib/format.js'

// Plates drawn as plates (personal build): one coloured block per disc, heaviest next to the
// bar, its height growing with its weight, the number under it. Read at a glance mid-set
// instead of parsing "15 + 2.5 + 1.25". Colours follow the competition convention where it
// exists (25 red, 20 blue, 15 yellow, 10 green, 5 white), and stay apart for the small discs.
const KG = { 25: '#e5484d', 20: '#3b82f6', 15: '#facc15', 10: '#22c55e', 5: '#f2f2f7', 2.5: '#a855f7', 2: '#6366f1', 1.25: '#94a3b8', 1: '#14b8a6', 0.5: '#fb923c', 0.25: '#f472b6' }
const LB = { 55: '#e5484d', 45: '#3b82f6', 35: '#facc15', 25: '#22c55e', 10: '#f2f2f7', 5: '#a855f7', 2.5: '#94a3b8', 1.25: '#fb923c' }

export const plateColor = (w, unit) => (unit === 'lb' ? LB : KG)[w] || '#8e8e93'

function Plate({ w, unit, sign }) {
  const top = unit === 'lb' ? 45 : 20
  const h = Math.round(16 + 26 * Math.min(1, Math.sqrt(w / top)))
  const wd = w >= top / 4 ? 11 : 8
  return <span className="pv-p">
    <i style={{ height: h, width: wd, background: plateColor(w, unit) }} />
    <b>{sign}{fmtPlate(w)}</b>
  </span>
}

/** One side of the bar: the sleeve, then the plates. `lead` is what holds them (bar, handle). */
export default function PlateViz({ plates, unit, lead, tail }) {
  return <span className="pv">
    {lead && <span className="pv-lead">{lead}</span>}
    <span className="pv-sleeve" aria-hidden="true" />
    {(plates || []).map((w, i) => <Plate key={i} w={w} unit={unit} />)}
    {tail && <span className="pv-tail">{tail}</span>}
  </span>
}

/** What changes from the set before: plates off, plates on, each drawn small. */
export function PlateMoves({ strip, add, unit }) {
  return <span className="pv-moves">
    {strip.map((w, i) => <span key={'s' + i} className="pv-mv off" style={{ borderColor: plateColor(w, unit) }}>−{fmtPlate(w)}</span>)}
    {add.map((w, i) => <span key={'a' + i} className="pv-mv on" style={{ background: plateColor(w, unit) }}>+{fmtPlate(w)}</span>)}
  </span>
}

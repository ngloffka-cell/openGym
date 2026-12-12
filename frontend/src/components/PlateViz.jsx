import { fmtPlate } from '../lib/format.js'

// Plates drawn as plates (personal build): a side view of one end of the bar — shaft, collar,
// sleeve — with each disc standing on it, heaviest next to the collar. A disc's height follows
// its real diameter and its width its thickness, so 15 + 1.25 + 0.5 reads as one big disc and
// two thin ones at a glance. The weight is printed on the disc itself, turned like the print on
// a real plate. Colours follow the competition convention where it exists (25 red, 20 blue,
// 15 yellow, 10 green, 5 white) and stay apart for the small discs.
const KG = { 25: '#d6363c', 20: '#2563eb', 15: '#eab308', 10: '#16a34a', 5: '#e5e7eb', 2.5: '#9333ea', 2: '#4f46e5', 1.25: '#64748b', 1: '#0d9488', 0.5: '#f97316', 0.25: '#ec4899' }
const LB = { 55: '#d6363c', 45: '#2563eb', 35: '#eab308', 25: '#16a34a', 10: '#e5e7eb', 5: '#9333ea', 2.5: '#64748b', 1.25: '#f97316' }

export const plateColor = (w, unit) => (unit === 'lb' ? LB : KG)[w] || '#71717a'

// Light discs carry dark print, the rest white.
const inkFor = hex => {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#18181b' : '#ffffff'
}

// Diameter and thickness in drawing units, by the disc's share of the heaviest common plate.
// Big plates share one diameter (as on a real bar); below that they shrink, never to a sliver.
function dims(w, unit) {
  const top = unit === 'lb' ? 45 : 20
  const f = Math.min(1.25, w / top)
  const h = f >= 0.75 ? (f >= 1 ? 60 : 54) : Math.round(20 + 44 * Math.sqrt(f))
  const wd = Math.round(Math.max(9, Math.min(18, 9 + 9 * Math.sqrt(f))))
  return { h, wd }
}

const H = 64, MID = H / 2

/** One side of the bar: shaft, collar, sleeve, then the plates. `lead` is what holds them. */
export default function PlateViz({ plates, unit, lead, tail }) {
  const list = plates || []
  const shaft = 16, collar = 6, gap = 1.5
  let x = shaft + collar
  const drawn = list.map((w, i) => {
    const { h, wd } = dims(w, unit)
    const p = { w, x, h, wd, i }
    x += wd + gap
    return p
  })
  const sleeveEnd = x + 10
  const width = sleeveEnd + 2
  return <span className="pv">
    {lead && <span className="pv-lead">{lead}</span>}
    <svg className="pv-svg" width={width} height={H} viewBox={`0 0 ${width} ${H}`} role="img"
      aria-label={list.map(w => fmtPlate(w)).join(' + ')}>
      <defs>
        <linearGradient id="pv-steel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4f4f5" /><stop offset=".45" stopColor="#a1a1aa" /><stop offset="1" stopColor="#52525b" />
        </linearGradient>
        <linearGradient id="pv-shine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity=".38" /><stop offset=".35" stopColor="#fff" stopOpacity=".08" />
          <stop offset=".7" stopColor="#000" stopOpacity=".08" /><stop offset="1" stopColor="#000" stopOpacity=".38" />
        </linearGradient>
      </defs>
      {/* shaft (knurled part, thinner), collar, then the sleeve the plates slide onto */}
      <rect x="0" y={MID - 3} width={shaft} height="6" rx="1" fill="url(#pv-steel)" />
      <rect x={shaft} y={MID - 8} width={collar} height="16" rx="1.5" fill="url(#pv-steel)" />
      <rect x={shaft + collar} y={MID - 4.5} width={sleeveEnd - shaft - collar} height="9" rx="2" fill="url(#pv-steel)" />
      {drawn.map(p => {
        const col = plateColor(p.w, unit), y = MID - p.h / 2
        const label = fmtPlate(p.w)
        const fs = p.wd >= 13 ? 10 : 8.5
        const fits = p.h >= label.length * fs * 0.62 + 6
        return <g key={p.i}>
          <rect x={p.x} y={y} width={p.wd} height={p.h} rx="2.5" fill={col} />
          <rect x={p.x} y={y} width={p.wd} height={p.h} rx="2.5" fill="url(#pv-shine)" />
          {/* the raised rim and the hub, as on a cast plate */}
          <rect x={p.x + 0.5} y={y + 0.5} width={p.wd - 1} height={p.h - 1} rx="2" fill="none" stroke="#000" strokeOpacity=".45" />
          <rect x={p.x + 2} y={y + 3} width={p.wd - 4} height={p.h - 6} rx="1.5" fill="none" stroke="#fff" strokeOpacity=".18" />
          {fits && <text x={p.x + p.wd / 2} y={MID} transform={`rotate(-90 ${p.x + p.wd / 2} ${MID})`}
            textAnchor="middle" dominantBaseline="central" fontSize={fs} fontWeight="800"
            fill={inkFor(col)} style={{ fontVariantNumeric: 'tabular-nums' }}>{label}</text>}
        </g>
      })}
      {/* the sleeve's end cap */}
      <rect x={sleeveEnd - 2} y={MID - 5} width="3" height="10" rx="1" fill="#71717a" />
    </svg>
    {tail && <span className="pv-tail">{tail}</span>}
  </span>
}

/** What changes from the set before: plates off, plates on, each drawn as a small disc chip. */
export function PlateMoves({ strip, add, unit }) {
  return <span className="pv-moves">
    {strip.map((w, i) => <span key={'s' + i} className="pv-mv off" style={{ borderColor: plateColor(w, unit) }}>−{fmtPlate(w)}</span>)}
    {add.map((w, i) => <span key={'a' + i} className="pv-mv on" style={{ background: plateColor(w, unit), color: inkFor(plateColor(w, unit)) }}>+{fmtPlate(w)}</span>)}
  </span>
}

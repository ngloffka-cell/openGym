// Personal build: your lifts next to famous, fictional and record marks, and your working weight
// next to things of about that weight. Nothing here is a verified lift unless it says record,
// and even the records are as reported by the site named in `src`; the screen says "estimate".
// Where two sites disagree the lower figure is used and `hi` keeps the other one.
// Smith-machine lifts are compared with free-weight figures: an approximation, flagged too.
// Pure: data plus helpers.

// cat: 'famous' (actors, wrestlers: self-reports and fitness-site estimates), 'fiction' (comic
// and fan figures), 'record' (competition marks as reported).
export const CELEB_LIFTS = {
  bench: [
    { name: 'Hugh Jackman', kg: 107, cat: 'famous', src: "Men's Health AU" },
    { name: 'Chile, récord nacional sub-junior −66 kg', kg: 127.5, cat: 'record', src: 'El Tipógrafo, 2026' },
    { name: 'Chris Hemsworth', kg: 136, cat: 'famous', src: 'The Barbell / Turtle Strength' },
    { name: 'Henry Cavill', kg: 140, cat: 'famous', src: 'Turtle Strength' },
    { name: 'Chris Evans', kg: 142, cat: 'famous', src: 'Turtle Strength' },
    { name: 'Récord sudamericano y mundial de esa categoría juvenil', kg: 150, cat: 'record', src: 'El Tipógrafo, 2026 (categoría no del todo clara)' },
    { name: 'Mark Wahlberg', kg: 152, cat: 'famous', src: "Men's Health AU (lo dice él)" },
    { name: 'Dwayne Johnson', kg: 193, hi: 204, cat: 'famous', src: 'Turtle Strength / The Barbell' },
    { name: 'Chile, mejor banca raw registrada', kg: 233, cat: 'record', src: 'powerliftingrecords.com (OpenPowerlifting), Sudamericano 2026' },
    { name: 'Récord mundial raw', kg: 355, cat: 'record', src: 'fitnessvolt.com' },
    { name: 'Batman', kg: 363, hi: 454, cat: 'fiction', src: 'estimación de fans sobre los cómics' },
    { name: 'Capitán América', kg: 499, cat: 'fiction', src: 'Captain America #402, según fans' },
  ],
  squat: [
    { name: 'Kevin Hart', kg: 125, cat: 'famous', src: "Men's Health AU" },
    { name: 'Hugh Jackman', kg: 161, cat: 'famous', src: "Men's Health AU" },
    { name: 'Henry Cavill', kg: 165, cat: 'famous', src: "Men's Health AU" },
    { name: 'John Cena', kg: 277, hi: 287, cat: 'famous', src: "Men's Health AU / Man of Many" },
    { name: 'Récord mundial raw (no oficial IPF)', kg: 490, cat: 'record', src: 'BarBend (Ray Williams, 2019)' },
  ],
}

// Things of a known, approximate weight: the working weight of any exercise lands near one.
// Typical weights, not exact: the screen says "about". Fictional ones carry their source.
export const THINGS = [
  { name: 'el escudo del Capitán América', kg: 5.4, src: 'Marvel Official Handbook (12 lb)' },
  { name: 'un bidón de agua de 10 L', kg: 10 },
  { name: 'Mjölnir, el martillo de Thor', kg: 19.2, src: 'tarjeta oficial Marvel de 1991 (42,3 lb)' },
  { name: 'una barra olímpica', kg: 20 },
  { name: 'un saco de cemento', kg: 25 },
  { name: 'un golden retriever adulto', kg: 30 },
  { name: 'un niño de 10 años', kg: 35 },
  { name: 'un saco de papas de 50 kg', kg: 50 },
  { name: 'una lavadora', kg: 65 },
  { name: 'una persona adulta promedio', kg: 70 },
  { name: 'un refrigerador', kg: 80 },
  { name: 'un panda gigante adulto', kg: 100 },
  { name: 'una moto scooter', kg: 110 },
  { name: 'un león macho', kg: 190 },
  { name: 'un piano vertical', kg: 230 },
]

// Which of your exercises count as which lift, and whether it is the Smith-machine version.
export const CELEB_EX = {
  '0025': { lift: 'bench', smith: false },
  '0748': { lift: 'bench', smith: true },
  '0043': { lift: 'squat', smith: false },
  '0770': { lift: 'squat', smith: true },
}

/**
 * Where an estimated max sits among the marks for this exercise: the last one you have passed
 * (`passed`), the next one up (`next`, with the kilos to go and the share you already lift), and
 * the marks around you for a ladder (`around`: up to two below and three above).
 */
export function celebCompare(exId, e1rm) {
  const map = CELEB_EX[exId]
  if (!map || !(e1rm > 0)) return null
  const list = [...CELEB_LIFTS[map.lift]].sort((a, b) => a.kg - b.kg)
  const below = list.filter(c => e1rm >= c.kg)
  const above = list.filter(c => e1rm < c.kg)
  const passed = below.pop() || null
  const up = above[0] || null
  const next = up ? { ...up, gap: Math.round((up.kg - e1rm) * 10) / 10, pct: Math.round((e1rm / up.kg) * 100) } : null
  const around = [...list.filter(c => e1rm >= c.kg).slice(-2), ...above.slice(0, 3)]
  return { lift: map.lift, smith: map.smith, passed, next, around }
}

/**
 * The thing closest in weight to `kg` (within 25 %), or else the heaviest one under it.
 * `ratio` is kg over the thing's weight, rounded to a tenth, so "1.2 ×" reads naturally.
 */
export function thingNear(kg) {
  if (!(kg > 0)) return null
  const near = THINGS.filter(x => Math.abs(kg - x.kg) / x.kg <= 0.25)
    .sort((a, b) => Math.abs(kg - a.kg) - Math.abs(kg - b.kg))[0]
  const thing = near || THINGS.filter(x => x.kg <= kg).pop() || THINGS[0]
  return { ...thing, ratio: Math.round((kg / thing.kg) * 10) / 10 }
}

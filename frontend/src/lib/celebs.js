// Personal build: your estimated max next to famous people's. Every figure is an unofficial
// estimate or a self-report gathered by a fitness site, never a verified lift, and the screen
// says so. Each carries the site it came from. Where two sites disagree, the range is kept
// (lo..hi) and the comparison uses the lower end.
// Smith-machine lifts are compared with the free-weight figures: an approximation, flagged too.
// Pure: data plus one helper.

export const CELEB_LIFTS = {
  bench: [
    { name: 'Chris Hemsworth', kg: 136, src: 'The Barbell / Turtle Strength' },
    { name: 'Henry Cavill', kg: 140, src: 'Turtle Strength' },
    { name: 'Chris Evans', kg: 142, src: 'Turtle Strength' },
    { name: 'Dwayne Johnson', kg: 193, hi: 204, src: 'Turtle Strength / The Barbell' },
  ],
  squat: [
    { name: 'Kevin Hart', kg: 125, src: "Men's Health AU" },
    { name: 'Hugh Jackman', kg: 161, src: "Men's Health AU" },
    { name: 'Henry Cavill', kg: 165, src: "Men's Health AU" },
    { name: 'John Cena', kg: 277, hi: 287, src: "Men's Health AU / Man of Many" },
  ],
}

// Which of your exercises count as which lift, and whether it is the Smith-machine version.
export const CELEB_EX = {
  '0025': { lift: 'bench', smith: false },
  '0748': { lift: 'bench', smith: true },
  '0043': { lift: 'squat', smith: false },
  '0770': { lift: 'squat', smith: true },
}

/**
 * Where an estimated max sits among the famous figures for this exercise: the last one you
 * have passed (`passed`), the next one up (`next`, with the kilos to go and the share of it you
 * already lift), or null when the exercise has no list or there is no max yet.
 */
export function celebCompare(exId, e1rm) {
  const map = CELEB_EX[exId]
  if (!map || !(e1rm > 0)) return null
  const list = [...CELEB_LIFTS[map.lift]].sort((a, b) => a.kg - b.kg)
  const passed = list.filter(c => e1rm >= c.kg).pop() || null
  const up = list.find(c => e1rm < c.kg) || null
  const next = up ? { ...up, gap: Math.round((up.kg - e1rm) * 10) / 10, pct: Math.round((e1rm / up.kg) * 100) } : null
  return { lift: map.lift, smith: map.smith, passed, next }
}

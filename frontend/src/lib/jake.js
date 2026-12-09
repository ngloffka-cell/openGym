// "Recommended by Jake": the exercises this personal fork's coaching philosophy picks per muscle
// (Jake Doleschal and Chris Beardsley, Hypertrophy Past and Present; opengym-coach/FILOSOFIA.md).
// Each pick carries why, and where it comes from: "ep. N" is the podcast episode whose topic it
// is, "Beardsley" his published model. The transcripts are not public, so the reasons follow the
// show notes' stated rules (stable over unstable, lats in two planes, one side at a time…)
// rather than a quoted verdict.
// Pure: an id → reason table plus helpers the pickers use to badge and float the picks.

export const JAKE_PICKS = {
  // Back: lats in the frontal plane (vertical pull) and the sagittal plane (row), ep. 055
  '0652': 'Lats in the frontal plane. Great for back, not a biceps exercise (ep. 042, 055)',
  '0198': 'Lats in the frontal plane, stable and easy to load (ep. 055)',
  '9698': 'Row in the sagittal plane with the chest supported: the low back rests (ep. 055)',
  '0292': 'Row in the sagittal plane, one side at a time, braced on the bench (ep. 017, 055)',
  '1350': 'Machine row in the sagittal plane: stable and supported (ep. 032, 055)',
  '0581': 'Machine high row, between both planes (ep. 070)',
  '0406': 'Direct trap work, which back training alone leaves short (ep. 055, 070)',
  '0602': 'Rear delts on a machine: stable and supported (ep. 055)',
  '2487': 'Direct rear delt work (ep. 055)',
  '0489': 'Direct spinal erector work, controlled (ep. 055). With low back pain, only once it settles',
  // Chest
  '0025': 'Heavy press for chest and triceps, a heavy-day staple (Back to the Future)',
  '0748': 'Bench press on a guided bar: more stable, easier to take to failure (ep. 032)',
  '0314': 'Upper chest with a deep stretch at the bottom',
  '0576': 'Machine press: the most stable, nothing to balance (ep. 032)',
  '1030': 'Chest isolation on a machine (ep. 070)',
  '0251': 'Deep stretch for chest and triceps, a heavy-day staple (Back to the Future)',
  // Shoulders
  '0405': 'Seated and back supported: more stable than standing (ep. 032)',
  '0334': 'Side delts: a small muscle that tolerates more sets (ep. 068)',
  '0178': 'Side delts with tension through the whole range (ep. 068)',
  // Arms
  '0294': 'The basic curl: chin-ups do not replace it (ep. 042)',
  '0372': 'Arm braced on the pad: stable, biceps worked long (ep. 042)',
  '0318': 'Arm behind the body: biceps worked in the stretch (ep. 042)',
  '0313': 'Neutral grip biases the brachialis and brachioradialis (ep. 042)',
  '2188': 'Overhead: the triceps long head works stretched (Beardsley)',
  '0194': 'Overhead: the triceps long head works stretched (Beardsley)',
  '0351': 'Lying extension with the long head fairly stretched (ep. 042)',
  '0201': 'Stable and easy to take to failure (ep. 042)',
  // Legs
  '0770': 'Squat on a guided bar: stable, quads and glutes in the stretch (ep. 043)',
  '8375': 'Leg press: legs to failure with no balance and little low back (ep. 043)',
  '0743': 'Hack squat: stable, quads and glutes in the stretch (ep. 043)',
  '2290': 'One leg at a time: more recruitment, glutes in the stretch (ep. 017, 043)',
  '0768': 'One leg at a time on a guided bar: stable and unilateral (ep. 017)',
  '0585': 'Quad isolation; the rectus femoris needs it (ep. 017)',
  '0599': 'Seated beats lying: the hamstrings work long (Beardsley)',
  '0586': 'Hamstring isolation. If you have the seated one, it is better (Beardsley)',
  '0597': 'One of the best for the upper glutes (ep. 043)',
  '0605': 'Straight knee: biases the gastrocnemius (ep. 018)',
  '0417': 'Straight knee: biases the gastrocnemius (ep. 018)',
  '1178': 'Straight knee, one leg at a time: biases the gastrocnemius (ep. 017, 018)',
  '0594': 'Bent knee: biases the soleus (ep. 018)',
  '1379': 'Bent knee: biases the soleus (ep. 018)',
  // Abs
  '0472': 'Abs with the hips flexing: lower abs (ep. 073)',
  '1452': 'Machine crunch: upper abs, easy to load (ep. 073)',
  '0175': 'Kneeling crunch: upper abs, easy to load (ep. 073)',
}

/** Why the philosophy recommends this exercise, or '' when it does not. */
export function jakeWhy(id) {
  return Object.prototype.hasOwnProperty.call(JAKE_PICKS, id) ? JAKE_PICKS[id] : ''
}

export const isJakePick = id => !!jakeWhy(id)

/** The same list with the picks first, each half keeping its own order. */
export function jakeFirst(list) {
  const picks = [], rest = []
  for (const e of list || []) (e && isJakePick(e.id) ? picks : rest).push(e)
  return picks.length ? picks.concat(rest) : list
}

// Fitbod's CSV export ("Date,Exercise,Reps,Weight(kg),Duration(s),…,isWarmup,Note,multiplier")
// writes exercise names in the app's display language, so a Spanish export says "Remo con
// Mancuerna" where the word-bag matcher only knows English. This table pins Fitbod's names —
// Spanish and English — to a library id; anything it does not list falls through to the
// ordinary matcher, and from there to a custom exercise, exactly like every other import.
//
// Keys are compared normalised (see fitbodKey): accents dropped, lower case, single spaces.

const RAW = {
  // Spanish (app language set to Spanish)
  'Elevación de Piernas Colgado': '0472',             // hanging leg raise
  'Remo con Mancuerna': '0292',                       // dumbbell one arm bent-over row
  'Curl de Bíceps con Mancuernas': '0294',            // dumbbell biceps curl
  'Press en Banco con Barra': '0025',                 // barbell bench press
  'Dominada': '0652',                                 // pull-up
  'Extensión de Piernas': '0585',                     // lever leg extension
  'Skullcrusher con Mancuernas': '0351',              // dumbbell lying triceps extension
  'Press en Banco Inclinado con Mancuernas': '0314',  // dumbbell incline bench press
  'Press de Hombro con Mancuernas': '0405',           // dumbbell seated shoulder press
  'Peso Muerto': '0032',                              // barbell deadlift
  'Sentadilla en Máquina Smith': '0770',              // smith squat
  'Desplante con Barra': '0054',                      // barbell lunge
  'Extensión de Espalda Inclinado': '0489',           // hyperextension
  'Peso Muerto con Piernas Rígidas en Máquina Smith': '1597', // smith stiff legged deadlift
  'Curl Martillo': '0313',                            // dumbbell hammer curl
  'Peso Muerto Rumano con Mancuernas': '1459',        // dumbbell romanian deadlift
  'Press en Banco Inclinado con Barra': '0047',       // barbell incline bench press
  'Press de Banca con Agarre Cerrado': '0030',        // barbell close-grip bench press
  'Sentadilla de Rodillas': '6051',                   // weighted kneeling squat
  'Remo Inclinado con Barra': '0027',                 // barbell bent over row
  'Puente de Glúteo a Una Pierna': '0726',            // single leg bridge
  'Giro Ruso': '0687',                                // russian twist
  'Elevación de Deltoide Posterior con Mancuernas': '0380', // dumbbell rear lateral raise
  'Curl de Piernas Sentado': '0599',                  // lever seated leg curl
  'Sentadilla con Barra': '0043',                     // barbell full squat
  'Press Militar con Barra': '0091',                  // barbell seated overhead press
  'Flexiones': '0662',                                // push-up
  'Jalón al Pecho': '2330',                           // cable lat pulldown
  'Prensa de Piernas': '0739',                        // sled 45° leg press
  'Elevaciones Laterales con Mancuernas': '0334',     // dumbbell lateral raise

  // English names Fitbod uses that the word-bag matcher misses or gets wrong
  '45 Degree Weighted Oblique Extension': '1171',     // 45 degree twisting hyperextension
  'Dumbbell Skull Crusher': '0351',
  'Dumbbell Shoulder Press': '0405',
  'Smith Machine Stiff Leg Deadlift': '1597',
  'Hammer Curl': '0313',
  'Single Leg Glute Bridge': '0726',
  'Seated Leg Curl': '0599',
  'Back Extension': '0489',
  'Kneeling Squat': '6051',
}

export const fitbodKey = name =>
  String(name || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

export const FITBOD_IDS = new Map(Object.entries(RAW).map(([name, id]) => [fitbodKey(name), id]))

/** The library id Fitbod's exercise name stands for, or null to let the generic matcher try. */
export const matchFitbodName = name => FITBOD_IDS.get(fitbodKey(name)) || null

// Fitbod stamps each row in UTC ("2026-06-13 00:53:08 +0000"). Read as written, an evening
// workout west of Greenwich lands on the next day, so the stamp is moved to the device's own
// clock first and handed on as "YYYY-MM-DD HH:MM" — the wall-clock form parseWhen reads.
const pad = n => String(n).padStart(2, '0')
export function fitbodLocalStamp(s) {
  const m = String(s || '').trim().match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(?::\d{2})?)\s*([+-])(\d{2}):?(\d{2})$/)
  if (!m) return s
  const d = new Date(`${m[1]}T${m[2].length === 5 ? m[2] + ':00' : m[2]}${m[3]}${m[4]}:${m[5]}`)
  if (Number.isNaN(d.getTime())) return s
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

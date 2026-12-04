import { describe, it, expect } from 'vitest'
import { parseWorkoutCSV, detectSource } from './import-csv.js'
import { matchFitbodName, fitbodLocalStamp } from './fitbod-names.js'
import { EXIDX } from './exercises.js'

const HEADER = 'Date,Exercise,Reps,Weight(kg),Duration(s),Distance(m),Incline,Resistance,isWarmup,Note,multiplier'

// Local wall clock of a UTC instant, the way fitbodLocalStamp writes it.
const localOf = iso => {
  const d = new Date(iso)
  const p = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

describe('Fitbod CSV import', () => {
  it('is recognised by its header', () => {
    expect(detectSource(HEADER.split(','))).toBe('Fitbod')
  })

  it('maps every name the Spanish table lists onto a real library exercise', async () => {
    const { FITBOD_IDS } = await import('./fitbod-names.js')
    for (const id of FITBOD_IDS.values()) expect(EXIDX[id], id).toBeTruthy()
  })

  it('matches names regardless of accents and case', () => {
    expect(matchFitbodName('Curl de Bíceps con Mancuernas')).toBe('0294')
    expect(matchFitbodName('curl de biceps con mancuernas')).toBe('0294')
    expect(matchFitbodName('Something Fitbod never wrote')).toBeNull()
  })

  it('moves a UTC stamp onto the local calendar day', () => {
    expect(fitbodLocalStamp('2026-06-13 00:53:08 +0000').slice(0, 10)).toBe(localOf('2026-06-13T00:53:08Z'))
    expect(fitbodLocalStamp('not a date')).toBe('not a date')
  })

  it('reads sets, warm-ups, bodyweight reps and timed holds', () => {
    const csv = [
      HEADER,
      '2026-10-15 12:33:54 +0000,Sentadilla en Máquina Smith, 8,20.0,0.0,0.0,0.0,0.0,true,, 1.0',
      '2026-10-15 12:33:54 +0000,Sentadilla en Máquina Smith, 8,40.0,0.0,0.0,0.0,0.0,false,, 1.0',
      '2026-10-15 12:33:54 +0000,Sentadilla en Máquina Smith, 7,40.0,0.0,0.0,0.0,0.0,false,, 1.0',
      '2026-10-15 12:33:54 +0000,Dominada, 4,0.0,0.0,0.0,0.0,0.0,false,, 1.0',
      '2026-10-15 12:33:54 +0000,Puente de Glúteo a Una Pierna, 0,0.0,30.0,0.0,0.0,0.0,false,, 0.0',
      '2026-10-13 12:00:00 +0000,Remo con Mancuerna, 10,14.0,0.0,0.0,0.0,0.0,false,, 2.0',
    ].join('\n')
    const p = parseWorkoutCSV(csv, { unit: 'kg' })
    expect(p.source).toBe('Fitbod')
    expect(p.workouts).toHaveLength(2)
    expect(p.unmatchedNames).toEqual([])
    expect(p.warmups).toBe(1)

    const day = p.workouts.find(w => w.entries.some(e => e.id === '0770'))
    expect(day.name).toBe('Fitbod')
    const squat = day.entries.find(e => e.id === '0770')
    expect(squat.sets.map(s => [s.w, s.r, !!s.phase])).toEqual([[20, 8, true], [40, 8, false], [40, 7, false]])
    expect(squat.topW).toBe(40)
    expect(day.entries.find(e => e.id === '0652').sets[0]).toMatchObject({ w: 0, r: 4 })
    expect(day.entries.find(e => e.id === '0726').sets[0]).toMatchObject({ sec: 30 })
    // warm-ups stay out of the stored volume: 40×8 + 40×7
    expect(day.vol).toBe(600)
  })

  it('keeps two workouts on one day apart by their start time', () => {
    const csv = [
      HEADER,
      '2026-10-15 09:00:00 +0000,Peso Muerto, 5,60.0,0.0,0.0,0.0,0.0,false,, 1.0',
      '2026-10-15 18:00:00 +0000,Curl Martillo, 10,10.0,0.0,0.0,0.0,0.0,false,, 2.0',
    ].join('\n')
    const p = parseWorkoutCSV(csv, { unit: 'kg' })
    expect(p.workouts.length).toBeGreaterThanOrEqual(2)
  })
})

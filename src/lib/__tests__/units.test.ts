import { describe, expect, it } from 'vitest'
import {
  DISTANCES,
  KM_PER_MILE,
  kmToMile,
  kmToUnit,
  mileToKm,
  paceFromUnit,
  paceToUnit,
  speedToUnit,
  unitToKm,
} from '../units'

describe('거리 기준값', () => {
  it('공식 거리', () => {
    expect(DISTANCES['5k']).toBe(5)
    expect(DISTANCES['10k']).toBe(10)
    expect(DISTANCES.half).toBe(21.0975)
    expect(DISTANCES.full).toBe(42.195)
  })
})

describe('km ↔ mile', () => {
  it('1 mile = 1.609344 km', () => {
    expect(mileToKm(1)).toBe(KM_PER_MILE)
    expect(kmToMile(KM_PER_MILE)).toBeCloseTo(1, 12)
  })
  it('왕복 변환 일치', () => {
    for (const km of [0.1, 1, 5, 21.0975, 42.195, 100, 1234.567]) {
      expect(mileToKm(kmToMile(km))).toBeCloseTo(km, 10)
      expect(unitToKm(kmToUnit(km, 'mile'), 'mile')).toBeCloseTo(km, 10)
      expect(unitToKm(kmToUnit(km, 'km'), 'km')).toBe(km)
    }
  })
  it('페이스 왕복', () => {
    for (const p of [180, 270, 300.5, 600]) {
      expect(paceFromUnit(paceToUnit(p, 'mile'), 'mile')).toBeCloseTo(p, 10)
    }
    expect(paceToUnit(300, 'mile')).toBeCloseTo(482.8032, 4)
  })
  it('속도', () => {
    expect(speedToUnit(16.09344, 'mile')).toBeCloseTo(10, 10)
    expect(speedToUnit(12, 'km')).toBe(12)
  })
  it('풀코스는 약 26.2 mile', () => expect(kmToMile(42.195)).toBeCloseTo(26.219, 3))
})

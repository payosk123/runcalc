import { describe, expect, it } from 'vitest'
import { treadmillCalories } from '../calories'

describe('트레드밀 예상 칼로리 (ACSM)', () => {
  it('12 km/h, 70kg, 30분, 평지: VO2 43.5 → 약 457kcal', () => {
    const r = treadmillCalories(12, 70, 30)!
    expect(r.kcal).toBeCloseTo(456.75, 6)
    expect(r.km).toBe(6)
    expect(r.walking).toBe(false)
  })
  it('달리기 경사 5%: VO2 52.5', () => expect(treadmillCalories(12, 70, 30, 5)!.kcal).toBeCloseTo(551.25, 6))
  it('걷기 6 km/h 경사 10%: VO2 31.5', () => {
    const r = treadmillCalories(6, 60, 60, 10)!
    expect(r.walking).toBe(true)
    expect(r.kcal).toBeCloseTo(567, 6)
  })
  it('잘못된 입력은 null', () => {
    expect(treadmillCalories(0, 70, 30)).toBeNull()
    expect(treadmillCalories(12, 0, 30)).toBeNull()
    expect(treadmillCalories(NaN, 70, 30)).toBeNull()
  })
})

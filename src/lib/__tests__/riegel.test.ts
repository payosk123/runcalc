import { describe, expect, it } from 'vitest'
import { personalK, predictAll, riegelPredict } from '../riegel'
import { DISTANCES } from '../units'

describe('Riegel', () => {
  it('10K 45:00 → 하프 약 1:39:18 (k=1.06)', () => {
    const t = riegelPredict(10, 2700, DISTANCES.half)
    // 2700 × 2.10975^1.06
    expect(t).toBeCloseTo(2700 * Math.pow(2.10975, 1.06), 9)
    expect(t).toBeGreaterThan(5950)
    expect(t).toBeLessThan(5965)
  })
  it('같은 거리는 같은 시간', () => expect(riegelPredict(10, 2700, 10)).toBe(2700))
  it('k가 클수록 장거리 예측이 느림', () => {
    expect(riegelPredict(10, 2700, 42.195, 1.1)).toBeGreaterThan(riegelPredict(10, 2700, 42.195, 1.03))
  })
  it('개인 k 계산', () => {
    const t2 = riegelPredict(5, 1200, 21.0975, 1.08)
    expect(personalK(5, 1200, 21.0975, t2)).toBeCloseTo(1.08, 12)
    expect(personalK(5, 1200, 5, 1300)).toBeNaN()
  })
  it('기록 2개면 개인 k 사용', () => {
    const t2 = riegelPredict(5, 1200, 21.0975, 1.08)
    const r = predictAll(
      [
        { distanceKm: 5, timeSec: 1200 },
        { distanceKm: 21.0975, timeSec: t2 },
      ],
      [10, 42.195],
    )!
    expect(r.personalized).toBe(true)
    expect(r.k).toBeCloseTo(1.08, 9)
    expect(r.predictions[1].timeSec).toBeCloseTo(riegelPredict(5, 1200, 42.195, 1.08), 6)
  })
  it('비정상 k면 기본값 + 경고', () => {
    const r = predictAll(
      [
        { distanceKm: 5, timeSec: 1200 },
        { distanceKm: 10, timeSec: 2000 },
      ],
      [21.0975],
    )!
    expect(r.personalized).toBe(false)
    expect(r.warning).toBeTruthy()
  })
  it('기록 없으면 null', () => expect(predictAll([], [5])).toBeNull())
})

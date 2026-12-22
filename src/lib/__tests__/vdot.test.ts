import { describe, expect, it } from 'vitest'
import { calcVdot, intervalSuggestions, percentMax, restTier, speedAtVo2, trainingPaces, vo2AtSpeed } from '../vdot'

describe('VDOT 공식', () => {
  it('VO2 식과 역함수 왕복', () => {
    for (const v of [150, 200, 268, 350]) expect(speedAtVo2(vo2AtSpeed(v))).toBeCloseTo(v, 9)
  })
  it('%max는 짧을수록 큼', () => {
    expect(percentMax(10)).toBeGreaterThan(percentMax(60))
  })
  // 잭 다니엘스 VDOT 표의 대회 기록 등가값
  const known: [string, number, number, number][] = [
    ['5K 24:08 → 40', 5, 24 * 60 + 8, 40],
    ['5K 19:57 → 50', 5, 19 * 60 + 57, 50],
    ['10K 41:21 → 50', 10, 41 * 60 + 21, 50],
    ['마라톤 3:10:49 → 50', 42.195, 3 * 3600 + 10 * 60 + 49, 50],
    ['5K 17:03 → 60', 5, 17 * 60 + 3, 60],
    ['10K 35:22 → 60', 10, 35 * 60 + 22, 60],
    ['마라톤 2:43:25 → 60', 42.195, 2 * 3600 + 43 * 60 + 25, 60],
  ]
  for (const [name, d, t, expected] of known) {
    it(name, () => expect(Math.abs(calcVdot(d, t) - expected)).toBeLessThan(0.3))
  }
  it('잘못된 입력', () => expect(calcVdot(0, 100)).toBeNaN())
})

describe('훈련 페이스 (다니엘스 표 대비 ±3초/km)', () => {
  // 초/km: [E 빠른쪽, E 느린쪽, M, T, I, R]
  const table: Record<number, number[]> = {
    40: [355, 398, 326, 305.5, 281, 264],
    50: [296, 334, 271, 255, 234, 217],
    60: [254, 288, 232, 219.5, 202, 187],
  }
  for (const [vdot, ref] of Object.entries(table)) {
    it(`VDOT ${vdot}`, () => {
      const p = trainingPaces(Number(vdot))!
      const got = [p.E[0], p.E[1], p.M, p.T, p.I, p.R]
      got.forEach((g, i) => expect(Math.abs(g - ref[i])).toBeLessThanOrEqual(3))
    })
  }
  it('강도 순서: R < I < T < M < E', () => {
    const p = trainingPaces(45)!
    expect(p.R).toBeLessThan(p.I)
    expect(p.I).toBeLessThan(p.T)
    expect(p.T).toBeLessThan(p.M)
    expect(p.M).toBeLessThan(p.E[0])
    expect(p.E[0]).toBeLessThan(p.E[1])
  })
  it('범위 밖 VDOT', () => expect(trainingPaces(NaN)).toBeNull())
})

describe('인터벌 추천 (400·800·1000m)', () => {
  it('10K 40:00 → 세 거리 모두 I 페이스, 휴식은 1회 시간의 0.7·0.5·0.5배', () => {
    const tp = trainingPaces(calcVdot(10, 40 * 60))!
    const sugg = intervalSuggestions(tp)
    const [r400, r800, r1000] = sugg
    expect(r400).toMatchObject({ meters: 400, zone: 'I', reps: [10, 15] })
    expect(r800.reps).toEqual([6, 10])
    expect(r1000.reps).toEqual([5, 7])
    expect(r400.repSec).toBeCloseTo(tp.I * 0.4, 6)
    expect(r800.repSec).toBeCloseTo(tp.I * 0.8, 6)
    expect(r1000.repSec).toBeCloseTo(tp.I, 6)
    // 10K 40분(4:00/km)보다 빠른 페이스
    expect(r1000.pace).toBeLessThan(240)
    const ratios = [0.7, 0.5, 0.5]
    sugg.forEach((g, i) => {
      expect(g.restSec % 10).toBe(0)
      expect(Math.abs(g.restSec - g.repSec * ratios[i])).toBeLessThanOrEqual(5)
    })
  })
  it('10km 기록대별 휴식 비율 (경계 포함)', () => {
    const at = (km: number, sec: number) => {
      const t = restTier(calcVdot(km, sec))
      return [t.short, t.long]
    }
    expect(at(10, 40 * 60)).toEqual([0.7, 0.5])
    expect(at(10, 40 * 60 + 1)).toEqual([0.8, 0.65])
    expect(at(10, 50 * 60)).toEqual([0.8, 0.65])
    expect(at(10, 50 * 60 + 1)).toEqual([0.9, 0.75])
    expect(at(10, 60 * 60)).toEqual([0.9, 0.75])
    expect(at(10, 60 * 60 + 1)).toEqual([1, 0.9])
    // 다른 거리는 VDOT로 환산: 5km 19:00 ≈ 10km 39분대
    expect(at(5, 19 * 60)).toEqual([0.7, 0.5])
  })
  it('휴식 조깅 페이스: 400m는 200m, 800·1000m는 400m와 200m', () => {
    const sugg = intervalSuggestions(trainingPaces(calcVdot(10, 50 * 60)))
    expect(sugg.map((g) => g.jogs.map((j) => j.meters))).toEqual([[200], [400, 200], [400, 200]])
    expect(sugg.map((g) => g.restSec)).toEqual([90, 150, 180])
    // 1:30에 200m → 7:30/km, 2:30에 400m → 6:15/km·200m → 12:30/km, 3:00 → 7:30·15:00/km
    expect(sugg.map((g) => g.jogs.map((j) => j.pace))).toEqual([[450], [375, 750], [450, 900]])
  })
  it('200m 휴식이 8:00/km보다 느리면 걷기, 400m는 항상 조깅', () => {
    const walks = (vdot: number) => intervalSuggestions(trainingPaces(vdot)).map((g) => g.jogs.map((j) => j.walk))
    expect(walks(30)).toEqual([[true], [false, true], [false, true]])
    // VDOT 50: 400m 1회 94초 → 휴식 70초 → 200m 5:50/km
    expect(walks(50)).toEqual([[false], [false, true], [false, true]])
  })
  it('10km 40분 이내는 800·1000m도 200m 휴식만 표시', () => {
    const jogs = (sec: number) => intervalSuggestions(trainingPaces(calcVdot(10, sec))).map((g) => g.jogs.map((j) => j.meters))
    expect(jogs(40 * 60)).toEqual([[200], [200], [200]])
    expect(jogs(40 * 60 + 1)).toEqual([[200], [400, 200], [400, 200]])
  })
  it('범위 밖이면 빈 목록', () => expect(intervalSuggestions(null)).toEqual([]))
})

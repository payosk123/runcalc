import { describe, expect, it } from 'vitest'
import { calcBuildup, makeSegments } from '../buildup'

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

describe('구간 나누기', () => {
  it('구간 수', () => {
    const s = makeSegments(10, { by: 'count', count: 4 })
    expect(s.map((x) => x.to)).toEqual([2.5, 5, 7.5, 10])
  })
  it('구간 길이 + 자투리', () => {
    const s = makeSegments(42.195, { by: 'length', lengthKm: 5 })
    expect(s).toHaveLength(9)
    expect(s[8].to - s[8].from).toBeCloseTo(2.195, 9)
  })
  it('딱 나누어 떨어짐', () => expect(makeSegments(10, { by: 'length', lengthKm: 2 })).toHaveLength(5))
  it('0 거리', () => expect(makeSegments(0, { by: 'count', count: 3 })).toEqual([]))
})

describe('빌드업: 구간 시간의 합 = 목표 시간 (±0.5초)', () => {
  const cases = [
    { km: 10, t: 2700, seg: { by: 'count', count: 5 } as const },
    { km: 21.0975, t: 6300, seg: { by: 'length', lengthKm: 5 } as const },
    { km: 42.195, t: 10800, seg: { by: 'length', lengthKm: 1 } as const },
    { km: 7.3, t: 2400, seg: { by: 'length', lengthKm: 2 } as const },
  ]
  for (const c of cases) {
    it(`단계형 ${c.km}km`, () => {
      const r = calcBuildup(c.km, c.t, c.seg, { type: 'step', stepSecPerKm: 5 })!
      expect(Math.abs(sum(r.segments.map((s) => s.sec)) - c.t)).toBeLessThan(0.5)
      expect(r.segments[1].pace).toBeCloseTo(r.segments[0].pace - 5, 9)
    })
    it(`선형형 ${c.km}km`, () => {
      const r = calcBuildup(c.km, c.t, c.seg, { type: 'linear', startPace: 300, endPace: 240 })!
      expect(Math.abs(sum(r.segments.map((s) => s.sec)) - c.t)).toBeLessThan(0.5)
    })
    it(`네거티브 ${c.km}km`, () => {
      const r = calcBuildup(c.km, c.t, c.seg, { type: 'negative', percent: 3 })!
      expect(Math.abs(sum(r.segments.map((s) => s.sec)) - c.t)).toBeLessThan(0.5)
      expect(Math.abs(r.segments[r.segments.length - 1].cumSec - c.t)).toBeLessThan(0.5)
    })
  }
})

describe('빌드업 세부 규칙', () => {
  it('선형형: 시작·마무리 페이스가 목표와 맞으면 경고 없음', () => {
    // 4구간 10km, 5:00 → 4:00, 평균 4:30 → 45:00
    const r = calcBuildup(10, 2700, { by: 'count', count: 4 }, { type: 'linear', startPace: 300, endPace: 240 })!
    expect(r.warnings).toEqual([])
    expect(r.segments[0].pace).toBeCloseTo(300, 9)
    expect(r.segments[3].pace).toBeCloseTo(240, 9)
  })
  it('선형형: 맞지 않으면 경고 + 목표 시간 우선', () => {
    const r = calcBuildup(10, 2600, { by: 'count', count: 4 }, { type: 'linear', startPace: 300, endPace: 240 })!
    expect(r.warnings.length).toBeGreaterThan(0)
    expect(r.totalSec).toBeCloseTo(2600, 6)
    expect(r.segments[0].pace - r.segments[3].pace).toBeCloseTo(60, 9)
  })
  it('네거티브 스플릿: 후반이 X% 빠름', () => {
    const r = calcBuildup(10, 3000, { by: 'count', count: 2 }, { type: 'negative', percent: 4 })!
    expect(r.segments[1].pace / r.segments[0].pace).toBeCloseTo(0.96, 12)
  })
  it('포지티브 스플릿: 후반이 X% 느리고 목표 시간은 그대로', () => {
    const r = calcBuildup(10, 3000, { by: 'count', count: 2 }, { type: 'positive', percent: 4 })!
    expect(r.segments[1].pace / r.segments[0].pace).toBeCloseTo(1.04, 12)
    expect(r.totalSec).toBeCloseTo(3000, 6)
  })
  it('홀수 구간에서 중간 구간은 혼합 페이스', () => {
    const r = calcBuildup(9, 2700, { by: 'count', count: 3 }, { type: 'negative', percent: 10 })!
    expect(r.segments[1].pace).toBeLessThan(r.segments[0].pace)
    expect(r.segments[1].pace).toBeGreaterThan(r.segments[2].pace)
  })
  it('변화량이 너무 크면 경고', () => {
    const r = calcBuildup(10, 1500, { by: 'count', count: 10 }, { type: 'step', stepSecPerKm: 60 })!
    expect(r.segments).toEqual([])
    expect(r.warnings[0]).toContain('너무 커서')
  })
  it('잘못된 입력', () => {
    expect(calcBuildup(0, 100, { by: 'count', count: 2 }, { type: 'step', stepSecPerKm: 1 })).toBeNull()
    expect(calcBuildup(10, 0, { by: 'count', count: 2 }, { type: 'step', stepSecPerKm: 1 })).toBeNull()
  })
})

import { describe, expect, it } from 'vitest'
import { adjustForConditions, altitudeAdjustmentPct, cToF, dewPointC, heatAdjustmentPct } from '../conditions'

describe('이슬점', () => {
  it('습도 100%면 이슬점 = 기온', () => expect(dewPointC(25, 100)).toBeCloseTo(25, 9))
  it('25°C 50% → 약 13.9°C', () => expect(dewPointC(25, 50)).toBeCloseTo(13.86, 1))
  it('°F 변환', () => expect(cToF(100)).toBe(212))
})

describe('더위 보정 (Hadley 표)', () => {
  it('선선하면 0%', () => expect(heatAdjustmentPct(10, 50).pct).toBe(0))
  it('합계 120°F → 1%', () => {
    // 기온 = 이슬점 = 60°F(15.556°C), 습도 100%
    const r = heatAdjustmentPct((60 - 32) * (5 / 9), 100)
    expect(r.sumF).toBeCloseTo(120, 6)
    expect(r.pct).toBeCloseTo(1, 6)
  })
  it('기온이 오르면 보정도 커짐', () => {
    expect(heatAdjustmentPct(30, 60).pct).toBeGreaterThan(heatAdjustmentPct(25, 60).pct)
  })
  it('180°F 초과는 위험 표시', () => {
    const r = heatAdjustmentPct(38, 80)
    expect(r.danger).toBe(true)
    expect(r.pct).toBe(10)
  })
})

describe('고도 보정', () => {
  it('300m 이하 0', () => expect(altitudeAdjustmentPct(200).pacePct).toBe(0))
  it('1200m: 속도 5.8% 감소 → 페이스 약 6.2% 증가', () => {
    const r = altitudeAdjustmentPct(1200)
    expect(r.speedDropPct).toBeCloseTo(5.8, 9)
    expect(r.pacePct).toBeCloseTo(6.157, 2)
  })
  it('범위 밖 표시', () => expect(altitudeAdjustmentPct(5000).outOfRange).toBe(true))
})

describe('종합', () => {
  it('보정 없음', () => {
    const r = adjustForConditions(300, 10, 50, 0, 10)!
    expect(r.adjustedPace).toBe(300)
    expect(r.addedSec).toBe(0)
  })
  it('더위 + 고도 곱', () => {
    const r = adjustForConditions(300, 28, 70, 1500, 42.195)!
    expect(r.factor).toBeCloseTo((1 + r.heatPct / 100) * (1 + r.altitudePct / 100), 12)
    expect(r.addedSec!).toBeGreaterThan(0)
  })
  it('페이스 0이면 null', () => expect(adjustForConditions(0, 20, 50, 0)).toBeNull())
})

import { describe, expect, it } from 'vitest'
import { estimateMaxHr, hrZones, karvonen, validZoneBounds } from '../heartRate'

describe('심박 존', () => {
  it('최대심박 추정', () => {
    expect(estimateMaxHr(40, 'fox')).toBe(180)
    expect(estimateMaxHr(40, 'tanaka')).toBe(180)
    expect(estimateMaxHr(30, 'tanaka')).toBe(187)
    expect(estimateMaxHr(0)).toBeNaN()
  })
  it('카르보넨', () => {
    expect(karvonen(190, 60, 0.7)).toBe(151)
    expect(karvonen(190, 60, 1)).toBe(190)
    expect(karvonen(190, 60, 0)).toBe(60)
  })
  it('5개 존, 경계 이어짐', () => {
    const z = hrZones(190, 60)
    expect(z).toHaveLength(5)
    expect(z[0].low).toBe(125)
    expect(z[1].low).toBe(z[0].high)
    expect(z[4].high).toBe(190)
  })
  it('사용자 정의 비율', () => {
    const z = hrZones(200, 50, [55, 65, 75, 85, 92, 100])
    expect(z[0].low).toBeCloseTo(132.5, 9)
  })
  it('잘못된 입력', () => {
    expect(hrZones(60, 70)).toEqual([])
    expect(validZoneBounds([50, 60, 70, 80, 90, 100])).toBe(true)
    expect(validZoneBounds([50, 40, 70, 80, 90, 100])).toBe(false)
    expect(validZoneBounds([50, 60, 70, 80, 90, 120])).toBe(false)
  })
})

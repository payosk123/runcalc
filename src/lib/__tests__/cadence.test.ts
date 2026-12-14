import { describe, expect, it } from 'vitest'
import { cadenceFrom, paceFrom, solveCadence, strideFrom } from '../cadence'

describe('케이던스 · 보폭', () => {
  it('5:00/km, 180spm → 보폭 1.111m', () => {
    // 속도 200 m/min ÷ 180
    expect(strideFrom(300, 180)).toBeCloseTo(1.1111, 4)
  })
  it('세 값 순환 일치', () => {
    const s = strideFrom(270, 175)
    expect(cadenceFrom(270, s)).toBeCloseTo(175, 9)
    expect(paceFrom(175, s)).toBeCloseTo(270, 9)
  })
  it('solveCadence', () => {
    expect(solveCadence('pace', { cadence: 180, stride: 1 })).toBeCloseTo(333.33, 2)
    expect(solveCadence('cadence', { pace: 240, stride: 1.25 })).toBe(200)
  })
  it('0·누락은 NaN', () => {
    expect(strideFrom(0, 180)).toBeNaN()
    expect(solveCadence('stride', { pace: 300 })).toBeNaN()
  })
})

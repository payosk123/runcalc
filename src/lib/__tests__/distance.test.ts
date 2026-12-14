import { describe, expect, it } from 'vitest'
import { decodeDistance, distanceToKm, encodeDistance, kmToDistanceValue } from '../distance'

describe('distanceToKm', () => {
  it('프리셋', () => {
    expect(distanceToKm({ preset: 'half', custom: '', customUnit: 'km' })).toBe(21.0975)
    expect(distanceToKm({ preset: 'full', custom: '', customUnit: 'km' })).toBe(42.195)
  })
  it('직접입력 km/m/mi 소수점', () => {
    expect(distanceToKm({ preset: 'custom', custom: '12.5', customUnit: 'km' })).toBe(12.5)
    expect(distanceToKm({ preset: 'custom', custom: '1500', customUnit: 'm' })).toBe(1.5)
    expect(distanceToKm({ preset: 'custom', custom: '1', customUnit: 'mi' })).toBe(1.609344)
    expect(distanceToKm({ preset: 'custom', custom: '3,2', customUnit: 'km' })).toBe(3.2)
  })
  it('0·음수·빈 값은 null', () => {
    expect(distanceToKm({ preset: 'custom', custom: '0', customUnit: 'km' })).toBeNull()
    expect(distanceToKm({ preset: 'custom', custom: '-3', customUnit: 'km' })).toBeNull()
    expect(distanceToKm({ preset: 'custom', custom: '', customUnit: 'km' })).toBeNull()
    expect(distanceToKm({ preset: 'custom', custom: 'abc', customUnit: 'km' })).toBeNull()
  })
})

describe('직렬화', () => {
  it('왕복', () => {
    const vals = [
      { preset: 'full', custom: '', customUnit: 'km' },
      { preset: 'custom', custom: '7.5', customUnit: 'm' },
    ] as const
    for (const v of vals) expect(decodeDistance(encodeDistance(v))).toEqual(v)
  })
  it('잘못된 값은 기본값', () => expect(decodeDistance('zzz').preset).toBe('10k'))
  it('km → 프리셋 인식', () => {
    expect(kmToDistanceValue(42.195).preset).toBe('full')
    expect(kmToDistanceValue(12).custom).toBe('12')
  })
})

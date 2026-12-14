import { describe, expect, it } from 'vitest'
import { fromKmh, toKmh, treadmillTable } from '../speed'

describe('속도 ↔ 페이스', () => {
  it('12 km/h = 5:00/km', () => {
    const v = fromKmh(12)
    expect(v.minkm).toBe(300)
    expect(v.mph).toBeCloseTo(7.4565, 4)
    expect(v.minmile).toBeCloseTo(482.8, 1)
  })
  it('모든 칸 왕복', () => {
    const v = fromKmh(13.7)
    for (const f of ['kmh', 'minkm', 'minmile', 'mph'] as const) expect(toKmh(f, v[f])).toBeCloseTo(13.7, 9)
  })
  it('0 이하 NaN', () => expect(toKmh('minkm', 0)).toBeNaN())
  it('트레드밀 표 8.0~20.0 (0.1 단위, 121줄)', () => {
    const t = treadmillTable()
    expect(t).toHaveLength(121)
    expect(t[0].kmh).toBe(8)
    expect(t[120].kmh).toBe(20)
    expect(t[37].kmh).toBe(11.7)
  })
})

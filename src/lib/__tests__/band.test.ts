import { describe, expect, it } from 'vitest'
import { bandRows, cumulativeAt, evenSegments } from '../band'
import { calcBuildup } from '../buildup'
import { KM_PER_MILE } from '../units'

describe('페이스 밴드', () => {
  it('균일 페이스 1km 간격 + 결승', () => {
    const rows = bandRows(evenSegments(42.195, 256), 1)
    expect(rows).toHaveLength(43)
    expect(rows[0].cumSec).toBe(256)
    expect(rows[42].km).toBe(42.195)
    expect(rows[42].cumSec).toBeCloseTo(42.195 * 256, 6)
    expect(rows[42].isFinish).toBe(true)
  })
  it('5km 간격', () => {
    const rows = bandRows(evenSegments(21.0975, 300), 5)
    expect(rows.map((r) => r.km)).toEqual([5, 10, 15, 20, 21.0975])
  })
  it('mile 간격', () => {
    const rows = bandRows(evenSegments(10, 300), KM_PER_MILE)
    expect(rows).toHaveLength(7)
    expect(rows[0].cumSec).toBeCloseTo(KM_PER_MILE * 300, 9)
  })
  it('빌드업 구간 사이 보간과 결승 = 목표 시간', () => {
    const b = calcBuildup(10, 2700, { by: 'count', count: 4 }, { type: 'step', stepSecPerKm: 10 })!
    const segs = b.segments.map((s) => ({ fromKm: s.fromKm, toKm: s.toKm, pace: s.pace }))
    const rows = bandRows(segs, 1)
    expect(rows[rows.length - 1].cumSec).toBeCloseTo(2700, 6)
    // 3km 지점 = 1구간(2.5km) + 2구간 0.5km
    expect(cumulativeAt(segs, 3)).toBeCloseTo(2.5 * b.segments[0].pace + 0.5 * b.segments[1].pace, 9)
  })
  it('빈 입력', () => {
    expect(bandRows([], 1)).toEqual([])
    expect(evenSegments(0, 300)).toEqual([])
  })
})

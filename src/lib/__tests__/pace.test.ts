import { describe, expect, it } from 'vitest'
import { evenSplits, paceFromTime, paceToSpeedKmh, speedKmhToPace, timeForMeters, timeFromPace } from '../pace'
import { formatLap, formatPace } from '../format'
import { DISTANCES } from '../units'
import { checkDistance, checkPace, checkTime } from '../validation'

describe('페이스 계산', () => {
  it('풀코스 3:00:00 → 약 4:15.9/km', () => {
    const p = paceFromTime(DISTANCES.full, 3 * 3600)
    expect(p).toBeCloseTo(255.95, 1)
    expect(p).toBeGreaterThan(255.9)
    expect(p).toBeLessThan(256.0)
  })
  it('하프 1:45:00 → 약 4:58.6/km', () => {
    const p = paceFromTime(DISTANCES.half, 6300)
    expect(p).toBeCloseTo(298.61, 1)
    expect(formatPace(p, 'km', false, 1)).toBe('4:58.6')
  })
  it('페이스 → 완주시간 역산', () => {
    expect(timeFromPace(10, 270)).toBe(2700)
    expect(timeFromPace(DISTANCES.full, paceFromTime(DISTANCES.full, 10800))).toBeCloseTo(10800, 9)
  })
  it('거리 0이면 NaN', () => expect(paceFromTime(0, 100)).toBeNaN())
  it('속도 변환', () => {
    expect(paceToSpeedKmh(240)).toBe(15)
    expect(speedKmhToPace(15)).toBe(240)
    expect(paceToSpeedKmh(0)).toBeNaN()
  })
})

describe('트랙 통과 시간', () => {
  it('4:00/km → 400m 1:36, 200m 0:48', () => {
    expect(timeForMeters(400, 240)).toBe(96)
    expect(timeForMeters(200, 240)).toBe(48)
    expect(formatLap(timeForMeters(400, 240))).toBe('1:36')
    expect(formatLap(timeForMeters(200, 240))).toBe('0:48')
  })
})

describe('스플릿', () => {
  it('10K 1km 스플릿', () => {
    const s = evenSplits(10, 300, 1)
    expect(s).toHaveLength(10)
    expect(s[9].cumulativeSec).toBe(3000)
  })
  it('풀코스 자투리 0.195km 포함', () => {
    const s = evenSplits(42.195, 300, 1)
    expect(s).toHaveLength(43)
    const last = s[s.length - 1]
    expect(last.length).toBeCloseTo(0.195, 9)
    expect(last.at).toBe(42.195)
    expect(last.cumulativeSec).toBeCloseTo(42.195 * 300, 6)
  })
  it('하프 5km 스플릿', () => {
    const s = evenSplits(21.0975, 300, 5)
    expect(s.map((x) => x.at)).toEqual([5, 10, 15, 20, 21.0975])
  })
  it('직접입력 소수점 거리', () => {
    const s = evenSplits(2.5, 300)
    expect(s).toHaveLength(3)
    expect(s[2].length).toBeCloseTo(0.5, 9)
  })
  it('매우 긴 거리', () => {
    const s = evenSplits(1000, 400)
    expect(s).toHaveLength(1000)
    expect(s[999].cumulativeSec).toBeCloseTo(400000, 6)
  })
  it('0 거리는 빈 배열', () => expect(evenSplits(0, 300)).toEqual([]))
})

describe('입력 검증', () => {
  it('거리', () => {
    expect(checkDistance(0).error).toBeTruthy()
    expect(checkDistance(-1).error).toBeTruthy()
    expect(checkDistance(null).error).toBeTruthy()
    expect(checkDistance(5)).toEqual({})
  })
  it('시간', () => {
    expect(checkTime(0).error).toBeTruthy()
    expect(checkTime(10).error).toBeUndefined()
  })
  it('비현실적 페이스는 경고', () => {
    expect(checkPace(59).warning).toBeTruthy()
    expect(checkPace(20 * 60 + 1).warning).toBeTruthy()
    expect(checkPace(270)).toEqual({})
  })
})

import { describe, expect, it } from 'vitest'
import { calcInterval } from '../interval'
import { LANE_EXTRA_M, laneFactor, laneFromLane1LapTime, laneFromPace, laneLapMeters } from '../track'

describe('인터벌', () => {
  it('페이스 4:00/km → 400m 1:36, 200m 0:48, 100m 0:24', () => {
    const r = calcInterval({ repMeters: 400, paceSecPerKm: 240, reps: 10, rest: { type: 'time', sec: 60 } })!
    expect(r.repSec).toBe(96)
    expect(r.pass400).toBe(96)
    expect(r.pass200).toBe(48)
    expect(r.pass100).toBe(24)
    expect(r.laps).toEqual([])
  })
  it('1회 목표 시간으로 입력', () => {
    const r = calcInterval({ repMeters: 1000, repSec: 210, reps: 5, rest: { type: 'time', sec: 90 } })!
    expect(r.paceSecPerKm).toBe(210)
    expect(r.pass400).toBe(84)
  })
  it('1200m → 바퀴별 누적 통과 시간', () => {
    const r = calcInterval({ repMeters: 1200, paceSecPerKm: 240, reps: 1, rest: { type: 'time', sec: 0 } })!
    expect(r.laps.map((l) => l.sec)).toEqual([96, 192, 288])
  })
  it('1000m → 마지막 반 바퀴 포함', () => {
    const r = calcInterval({ repMeters: 1000, paceSecPerKm: 240, reps: 1, rest: { type: 'time', sec: 0 } })!
    expect(r.laps.map((l) => l.meters)).toEqual([400, 800, 1000])
    expect(r.laps[2].sec).toBe(240)
  })
  it('총 훈련 시간·거리 (휴식은 반복 사이만)', () => {
    const r = calcInterval({
      repMeters: 400,
      paceSecPerKm: 240,
      reps: 10,
      rest: { type: 'jog', meters: 200, paceSecPerKm: 360 },
      warmupKm: 2,
      cooldownKm: 2,
      easyPaceSecPerKm: 360,
    })!
    // 워밍업 720 + 인터벌 960 + 휴식 9×72 + 쿨다운 720
    expect(r.totalSec).toBeCloseTo(720 + 960 + 648 + 720, 9)
    expect(r.totalMeters).toBeCloseTo(2000 + 4000 + 1800 + 2000, 9)
  })
  it('레인 보정 반영', () => {
    const r = calcInterval({ repMeters: 800, paceSecPerKm: 240, reps: 1, rest: { type: 'time', sec: 0 }, lane: 3 })!
    expect(r.laneFactor).toBeCloseTo((400 + 2 * LANE_EXTRA_M) / 400, 12)
    expect(r.laps[0].laneSec).toBeCloseTo(96 * r.laneFactor, 9)
  })
  it('잘못된 입력은 null', () => {
    expect(calcInterval({ repMeters: 0, paceSecPerKm: 240, reps: 1, rest: { type: 'time', sec: 0 } })).toBeNull()
    expect(calcInterval({ repMeters: 400, reps: 1, rest: { type: 'time', sec: 0 } })).toBeNull()
  })
})

describe('레인 보정', () => {
  it('n레인 거리', () => {
    expect(laneLapMeters(1)).toBe(400)
    expect(laneLapMeters(8)).toBeCloseTo(453.69, 9)
    expect(laneFactor(1)).toBe(1)
  })
  it('같은 페이스 랩 타임', () => {
    const r = laneFromPace(3, 240)
    expect(r.lapMeters).toBeCloseTo(415.34, 9)
    expect(r.lapSec).toBeCloseTo(99.6816, 4)
    expect(r.lane1LapSec).toBe(96)
    expect(r.lane1EquivalentPace).toBeCloseTo(249.204, 3)
  })
  it('1레인 랩 타임 입력', () => {
    const r = laneFromLane1LapTime(1, 96)
    expect(r.lapSec).toBe(96)
    expect(r.actualPaceAtLane1LapTime).toBe(240)
    const r8 = laneFromLane1LapTime(8, 96)
    expect(r8.actualPaceAtLane1LapTime).toBeLessThan(240)
  })
})

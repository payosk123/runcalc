/** 인터벌 계산기 (3-2). 거리 m, 페이스 초/km, 시간 초. */

import { laneFactor, TRACK_LAP_M } from './track'

export const INTERVAL_PRESETS_M = [200, 400, 600, 800, 1000, 1200, 1600] as const

export type Rest = { type: 'time'; sec: number } | { type: 'jog'; meters: number; paceSecPerKm: number }

export interface IntervalInput {
  repMeters: number
  /** 목표 페이스(초/km) 또는 1회 목표 시간(초) 중 하나 */
  paceSecPerKm?: number
  repSec?: number
  reps: number
  rest: Rest
  warmupKm?: number
  cooldownKm?: number
  /** 워밍업·쿨다운 페이스 (초/km) */
  easyPaceSecPerKm?: number
  /** 1~8. 지정 시 레인 보정 통과 시간 계산 */
  lane?: number
}

export interface LapPass {
  lap: number
  meters: number
  sec: number
  laneSec?: number
}

export interface IntervalResult {
  paceSecPerKm: number
  repSec: number
  pass100: number
  pass200: number
  pass400: number
  /** 레인 보정 배율 (1레인=1) */
  laneFactor: number
  laps: LapPass[]
  restSecEach: number
  restMetersEach: number
  /** 마지막 반복 뒤 휴식은 넣지 않음 (반복 사이 휴식만) */
  totalSec: number
  totalMeters: number
  breakdown: { label: string; sec: number; meters: number }[]
}

export function calcInterval(inp: IntervalInput): IntervalResult | null {
  const { repMeters, reps } = inp
  if (!(repMeters > 0) || !(reps >= 1)) return null
  let pace: number
  if (inp.paceSecPerKm != null && inp.paceSecPerKm > 0) pace = inp.paceSecPerKm
  else if (inp.repSec != null && inp.repSec > 0) pace = inp.repSec / (repMeters / 1000)
  else return null

  const repSec = (repMeters / 1000) * pace
  const lf = inp.lane && inp.lane > 1 ? laneFactor(inp.lane) : 1

  const laps: LapPass[] = []
  if (repMeters > TRACK_LAP_M) {
    const n = Math.ceil(repMeters / TRACK_LAP_M - 1e-9)
    for (let k = 1; k <= n; k++) {
      const m = Math.min(k * TRACK_LAP_M, repMeters)
      const sec = (m / 1000) * pace
      laps.push({ lap: k, meters: m, sec, laneSec: lf !== 1 ? sec * lf : undefined })
    }
  }

  let restSecEach = 0
  let restMetersEach = 0
  if (inp.rest.type === 'time') {
    restSecEach = Math.max(0, inp.rest.sec || 0)
  } else {
    restMetersEach = Math.max(0, inp.rest.meters || 0)
    restSecEach = inp.rest.paceSecPerKm > 0 ? (restMetersEach / 1000) * inp.rest.paceSecPerKm : 0
  }
  const restCount = Math.max(0, Math.floor(reps) - 1)

  const easy = inp.easyPaceSecPerKm && inp.easyPaceSecPerKm > 0 ? inp.easyPaceSecPerKm : 0
  const wuKm = Math.max(0, inp.warmupKm || 0)
  const cdKm = Math.max(0, inp.cooldownKm || 0)

  const breakdown = [
    { label: '워밍업', sec: wuKm * easy, meters: wuKm * 1000 },
    { label: `인터벌 ${Math.floor(reps)}회`, sec: repSec * Math.floor(reps), meters: repMeters * Math.floor(reps) },
    { label: `휴식 ${restCount}회`, sec: restSecEach * restCount, meters: restMetersEach * restCount },
    { label: '쿨다운', sec: cdKm * easy, meters: cdKm * 1000 },
  ]
  const totalSec = breakdown.reduce((a, b) => a + b.sec, 0)
  const totalMeters = breakdown.reduce((a, b) => a + b.meters, 0)

  return {
    paceSecPerKm: pace,
    repSec,
    pass100: 0.1 * pace,
    pass200: 0.2 * pace,
    pass400: 0.4 * pace,
    laneFactor: lf,
    laps,
    restSecEach,
    restMetersEach,
    totalSec,
    totalMeters,
    breakdown,
  }
}

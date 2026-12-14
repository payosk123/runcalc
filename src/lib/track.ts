/** 트랙 레인 보정 (3-9). 400m 트랙 1레인 기준. */

export const TRACK_LAP_M = 400
/**
 * 레인 하나 바깥으로 갈 때 한 바퀴 증가량(m).
 * 레인 폭 1.22m 기준 2π×1.22 ≈ 7.67m (IAAF 표준 트랙, 곡선부 2개 합계).
 */
export const LANE_EXTRA_M = 7.67
export const MIN_LANE = 1
export const MAX_LANE = 8

/** n레인 한 바퀴 거리(m) ≈ 400 + 7.67 × (n − 1) */
export function laneLapMeters(lane: number): number {
  return TRACK_LAP_M + LANE_EXTRA_M * (lane - 1)
}

/** 1레인 대비 거리 배율 */
export function laneFactor(lane: number): number {
  return laneLapMeters(lane) / TRACK_LAP_M
}

export interface LaneResult {
  lane: number
  lapMeters: number
  /** 목표 페이스(초/km)를 그대로 유지할 때 이 레인 한 바퀴 시간 */
  lapSec: number
  /** 1레인(400m) 랩 타임 */
  lane1LapSec: number
  /** 이 레인 랩 타임을 1레인 400m 기준으로 환산한 페이스(초/km). 시계의 랩 기준 페이스 */
  lane1EquivalentPace: number
  /** 1레인 랩 타임 그대로 이 레인을 돌면 실제로 달리는 페이스(초/km) */
  actualPaceAtLane1LapTime: number
}

export function laneFromPace(lane: number, secPerKm: number): LaneResult {
  const lapMeters = laneLapMeters(lane)
  const lapSec = (lapMeters / 1000) * secPerKm
  const lane1LapSec = (TRACK_LAP_M / 1000) * secPerKm
  return {
    lane,
    lapMeters,
    lapSec,
    lane1LapSec,
    lane1EquivalentPace: lapSec / (TRACK_LAP_M / 1000),
    actualPaceAtLane1LapTime: lane1LapSec / (lapMeters / 1000),
  }
}

/** 1레인 기준 랩 타임(초)으로 입력할 때 */
export function laneFromLane1LapTime(lane: number, lane1LapSec: number): LaneResult {
  return laneFromPace(lane, lane1LapSec / (TRACK_LAP_M / 1000))
}

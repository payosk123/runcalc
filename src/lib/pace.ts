/** 페이스 계산기 핵심 로직 (3-1). 거리 km, 시간 초, 페이스 초/km. */

export function paceFromTime(distanceKm: number, timeSec: number): number {
  if (distanceKm <= 0) return NaN
  return timeSec / distanceKm
}

export function timeFromPace(distanceKm: number, secPerKm: number): number {
  return distanceKm * secPerKm
}

/** 초/km 페이스 → km/h */
export function paceToSpeedKmh(secPerKm: number): number {
  if (secPerKm <= 0) return NaN
  return 3600 / secPerKm
}

/** km/h → 초/km 페이스 */
export function speedKmhToPace(kmh: number): number {
  if (kmh <= 0) return NaN
  return 3600 / kmh
}

/** 페이스로 특정 거리(m)를 달리는 시간 */
export function timeForMeters(meters: number, secPerKm: number): number {
  return (meters / 1000) * secPerKm
}

export interface Split {
  index: number
  /** 이 구간 끝 지점 (km, 표시 단위 기준) */
  at: number
  /** 이 구간 길이 */
  length: number
  /** 구간 시간 (초) */
  splitSec: number
  /** 누적 시간 (초) */
  cumulativeSec: number
}

/**
 * 균일 페이스 스플릿. step 간격(표시 단위)마다 누적 시간, 마지막 자투리 구간 포함.
 * distance·step은 같은 단위(km 또는 mile), secPerUnit도 같은 단위.
 */
export function evenSplits(distance: number, secPerUnit: number, step = 1): Split[] {
  if (!(distance > 0) || !(step > 0) || !Number.isFinite(secPerUnit)) return []
  const out: Split[] = []
  const eps = 1e-9
  let at = 0
  let i = 0
  while (at < distance - eps && i < 10000) {
    const next = Math.min((i + 1) * step, distance)
    const length = next - at
    i++
    out.push({
      index: i,
      at: Math.abs(next - distance) < eps ? distance : next,
      length,
      splitSec: length * secPerUnit,
      cumulativeSec: next * secPerUnit,
    })
    at = next
  }
  return out
}

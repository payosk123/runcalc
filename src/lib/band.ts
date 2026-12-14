/** 대회 페이스 밴드 (3-11). 구간 페이스 목록 → 체크포인트별 누적 시간 */

export interface PaceSegment {
  fromKm: number
  toKm: number
  /** 초/km */
  pace: number
}

export interface BandRow {
  /** 체크포인트 거리 (km) */
  km: number
  cumSec: number
  /** 직전 체크포인트부터 이 지점까지 평균 페이스 (초/km) */
  pace: number
  isFinish: boolean
}

/** 거리 km 지점의 누적 시간 (구간 안에서는 선형) */
export function cumulativeAt(segments: PaceSegment[], km: number): number {
  let t = 0
  for (const s of segments) {
    if (km <= s.fromKm) break
    const end = Math.min(km, s.toKm)
    t += (end - s.fromKm) * s.pace
    if (km <= s.toKm) break
  }
  return t
}

/** stepKm 간격 체크포인트 + 결승. 결승 직전 체크포인트가 너무 가까우면(1m 미만) 생략 */
export function bandRows(segments: PaceSegment[], stepKm: number): BandRow[] {
  if (!segments.length || !(stepKm > 0)) return []
  const total = segments[segments.length - 1].toKm
  const points: number[] = []
  for (let i = 1; i * stepKm < total - 0.001 && i < 10000; i++) points.push(i * stepKm)
  points.push(total)
  let prevKm = 0
  let prevT = 0
  return points.map((km, i) => {
    const t = cumulativeAt(segments, km)
    const row = { km, cumSec: t, pace: (t - prevT) / (km - prevKm), isFinish: i === points.length - 1 }
    prevKm = km
    prevT = t
    return row
  })
}

export function evenSegments(totalKm: number, secPerKm: number): PaceSegment[] {
  return totalKm > 0 && secPerKm > 0 ? [{ fromKm: 0, toKm: totalKm, pace: secPerKm }] : []
}

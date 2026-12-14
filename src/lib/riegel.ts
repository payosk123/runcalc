/** 기록 예측 (3-4). Riegel 공식 T2 = T1 × (D2 / D1)^k */

export const RIEGEL_DEFAULT_K = 1.06
export const RIEGEL_MIN_K = 1.03
export const RIEGEL_MAX_K = 1.1

export function riegelPredict(d1Km: number, t1Sec: number, d2Km: number, k = RIEGEL_DEFAULT_K): number {
  if (!(d1Km > 0) || !(t1Sec > 0) || !(d2Km > 0)) return NaN
  return t1Sec * (d2Km / d1Km) ** k
}

/** 두 기록으로 개인화된 k = ln(T2/T1) / ln(D2/D1). 거리가 같으면 NaN */
export function personalK(d1Km: number, t1Sec: number, d2Km: number, t2Sec: number): number {
  if (!(d1Km > 0 && d2Km > 0 && t1Sec > 0 && t2Sec > 0)) return NaN
  if (Math.abs(d1Km - d2Km) < 1e-9) return NaN
  return Math.log(t2Sec / t1Sec) / Math.log(d2Km / d1Km)
}

export interface RecordInput {
  distanceKm: number
  timeSec: number
}

export interface Prediction {
  distanceKm: number
  timeSec: number
  paceSecPerKm: number
}

/**
 * 기록 1~2개로 목표 거리들 예측. 기록 2개면 개인 k 사용,
 * 목표 거리에 더 가까운 기록(로그 거리 기준)을 기준점으로 쓴다.
 */
export function predictAll(
  records: RecordInput[],
  targets: number[],
  defaultK = RIEGEL_DEFAULT_K,
): { k: number; personalized: boolean; predictions: Prediction[]; warning?: string } | null {
  const valid = records.filter((r) => r.distanceKm > 0 && r.timeSec > 0)
  if (!valid.length) return null
  let k = defaultK
  let personalized = false
  let warning: string | undefined
  if (valid.length >= 2) {
    const pk = personalK(valid[0].distanceKm, valid[0].timeSec, valid[1].distanceKm, valid[1].timeSec)
    if (Number.isFinite(pk)) {
      if (pk < 1 || pk > 1.2) {
        warning = `두 기록으로 계산한 지수(${pk.toFixed(3)})가 일반 범위(1.00~1.20)를 벗어나 기본값 ${defaultK}을 사용했어요.`
      } else {
        k = pk
        personalized = true
      }
    }
  }
  const predictions = targets.map((d2) => {
    const base = valid.reduce((best, r) =>
      Math.abs(Math.log(r.distanceKm / d2)) < Math.abs(Math.log(best.distanceKm / d2)) ? r : best,
    )
    const t = riegelPredict(base.distanceKm, base.timeSec, d2, k)
    return { distanceKm: d2, timeSec: t, paceSecPerKm: t / d2 }
  })
  return { k, personalized, predictions, warning }
}

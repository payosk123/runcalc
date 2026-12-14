/** 입력 검증. 오류(error)는 계산 불가, 경고(warning)는 계산은 하되 표시. */

export const PACE_MIN_SEC_PER_KM = 60 // 1:00/km 보다 빠르면 비현실적
export const PACE_MAX_SEC_PER_KM = 20 * 60 // 20:00/km 보다 느리면 비현실적

export interface Check {
  error?: string
  warning?: string
}

export function checkDistance(km: number | null | undefined): Check {
  if (km == null || !Number.isFinite(km)) return { error: '거리를 입력하세요' }
  if (km <= 0) return { error: '거리는 0보다 커야 합니다' }
  if (km > 1000) return { warning: '거리가 매우 깁니다. 값을 확인하세요' }
  return {}
}

export function checkTime(sec: number | null | undefined): Check {
  if (sec == null || !Number.isFinite(sec)) return { error: '시간을 입력하세요' }
  if (sec <= 0) return { error: '시간은 0보다 커야 합니다' }
  return {}
}

export function checkPace(secPerKm: number | null | undefined): Check {
  if (secPerKm == null || !Number.isFinite(secPerKm)) return { error: '페이스를 입력하세요' }
  if (secPerKm <= 0) return { error: '페이스는 0보다 커야 합니다' }
  if (secPerKm < PACE_MIN_SEC_PER_KM) return { warning: '페이스가 1:00/km보다 빠릅니다. 비현실적인 값입니다' }
  if (secPerKm > PACE_MAX_SEC_PER_KM) return { warning: '페이스가 20:00/km보다 느립니다. 비현실적인 값입니다' }
  return {}
}

/** 분·초 칸 단일 값 검증 (0~59) */
export function isValidMinSec(n: number): boolean {
  return Number.isFinite(n) && n >= 0 && n < 60
}

/** 여러 검사 결과를 합친다. 첫 오류가 있으면 오류, 없으면 경고들. */
export function mergeChecks(...checks: Check[]): Check {
  const err = checks.find((c) => c.error)
  if (err) return { error: err.error }
  const warnings = checks.filter((c) => c.warning).map((c) => c.warning)
  return warnings.length ? { warning: warnings.join(' · ') } : {}
}

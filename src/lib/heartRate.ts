/** 심박 존 계산 (3-7). 카르보넨(여유심박) 공식 */

export type MaxHrFormula = 'fox' | 'tanaka'

/** 최대심박 추정. fox: 220 − 나이, tanaka: 208 − 0.7 × 나이 (Tanaka et al., JACC 2001) */
export function estimateMaxHr(age: number, formula: MaxHrFormula = 'tanaka'): number {
  if (!(age > 0)) return NaN
  return formula === 'fox' ? 220 - age : 208 - 0.7 * age
}

/** 목표 심박 = (최대 − 안정) × 강도 + 안정. intensity는 0~1 */
export function karvonen(maxHr: number, restHr: number, intensity: number): number {
  return (maxHr - restHr) * intensity + restHr
}

/** 기본 존 경계 % (Z1 50 ~ Z5 100) */
export const DEFAULT_ZONE_BOUNDS = [50, 60, 70, 80, 90, 100]

export const HR_ZONE_INFO = [
  { name: 'Z1 회복', desc: '아주 편한 강도. 회복 조깅·워밍업' },
  { name: 'Z2 유산소', desc: '대화 가능한 편한 강도. 기초 지구력, 장거리' },
  { name: 'Z3 템포', desc: '약간 힘든 강도. 마라톤 페이스 부근' },
  { name: 'Z4 역치', desc: '힘든 강도. 젖산 역치·템포런' },
  { name: 'Z5 최대', desc: '매우 힘든 강도. 인터벌·VO2max' },
]

export interface HrZone {
  zone: number
  fromPct: number
  toPct: number
  low: number
  high: number
}

export function hrZones(maxHr: number, restHr: number, bounds: number[] = DEFAULT_ZONE_BOUNDS): HrZone[] {
  if (!(maxHr > 0) || !(restHr >= 0) || restHr >= maxHr || bounds.length < 2) return []
  const out: HrZone[] = []
  for (let i = 0; i < bounds.length - 1; i++) {
    out.push({
      zone: i + 1,
      fromPct: bounds[i],
      toPct: bounds[i + 1],
      low: karvonen(maxHr, restHr, bounds[i] / 100),
      high: karvonen(maxHr, restHr, bounds[i + 1] / 100),
    })
  }
  return out
}

/** 존 경계 검증: 6개, 0~100, 오름차순 */
export function validZoneBounds(b: number[]): boolean {
  return b.length === 6 && b.every((n) => Number.isFinite(n) && n >= 0 && n <= 100) && b.every((n, i) => i === 0 || n > b[i - 1])
}

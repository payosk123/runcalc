/** 케이던스 · 보폭 (3-8). 보폭(m) = 속도(m/min) ÷ 케이던스(spm) */

export function speedMPerMin(secPerKm: number): number {
  return 60000 / secPerKm
}

export function strideFrom(secPerKm: number, cadence: number): number {
  if (!(secPerKm > 0) || !(cadence > 0)) return NaN
  return speedMPerMin(secPerKm) / cadence
}

export function cadenceFrom(secPerKm: number, strideM: number): number {
  if (!(secPerKm > 0) || !(strideM > 0)) return NaN
  return speedMPerMin(secPerKm) / strideM
}

export function paceFrom(cadence: number, strideM: number): number {
  if (!(cadence > 0) || !(strideM > 0)) return NaN
  return 60000 / (cadence * strideM)
}

export type CadenceTarget = 'stride' | 'cadence' | 'pace'

/** 세 값 중 두 개로 나머지 하나 */
export function solveCadence(target: CadenceTarget, v: { pace?: number; cadence?: number; stride?: number }): number {
  if (target === 'stride') return strideFrom(v.pace ?? NaN, v.cadence ?? NaN)
  if (target === 'cadence') return cadenceFrom(v.pace ?? NaN, v.stride ?? NaN)
  return paceFrom(v.cadence ?? NaN, v.stride ?? NaN)
}

/** 참고용 일반 범위 (정답 아님) */
export const TYPICAL_CADENCE = { low: 160, high: 190 }

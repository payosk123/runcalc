/** 속도 ↔ 페이스 변환 (3-6). 기준 단위 km/h로 통일 */
import { KM_PER_MILE } from './units'

export type SpeedField = 'kmh' | 'minkm' | 'minmile' | 'mph'

export interface SpeedValues {
  kmh: number
  /** 초/km */
  minkm: number
  /** 초/mile */
  minmile: number
  mph: number
}

/** 어느 칸 값(페이스는 초 단위)이든 km/h로 */
export function toKmh(field: SpeedField, value: number): number {
  if (!(value > 0)) return NaN
  switch (field) {
    case 'kmh':
      return value
    case 'mph':
      return value * KM_PER_MILE
    case 'minkm':
      return 3600 / value
    case 'minmile':
      return (3600 / value) * KM_PER_MILE
  }
}

export function fromKmh(kmh: number): SpeedValues {
  return {
    kmh,
    minkm: 3600 / kmh,
    minmile: (3600 / kmh) * KM_PER_MILE,
    mph: kmh / KM_PER_MILE,
  }
}

/** 트레드밀 표: from~to km/h, step 간격 (부동소수 오차 없이 0.1 단위) */
export function treadmillTable(startKmh = 8, endKmh = 20, step = 0.1): SpeedValues[] {
  const out: SpeedValues[] = []
  const n = Math.round((endKmh - startKmh) / step)
  for (let i = 0; i <= n; i++) {
    const kmh = Math.round((startKmh + i * step) * 10) / 10
    out.push(fromKmh(kmh))
  }
  return out
}

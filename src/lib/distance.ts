/** DistanceSelect 값 ↔ km 변환 (UI 의존 없음) */

import { DISTANCES, KM_PER_MILE, type DistanceKey } from './units'

export type DistancePreset = DistanceKey | 'custom'
export type CustomDistanceUnit = 'km' | 'm' | 'mi'

export interface DistanceValue {
  preset: DistancePreset
  /** 직접입력 문자열 (소수 허용) */
  custom: string
  customUnit: CustomDistanceUnit
}

export const DEFAULT_DISTANCE: DistanceValue = { preset: '10k', custom: '', customUnit: 'km' }

/** km로 변환. 직접입력이 비었거나 잘못되면 null. 0 이하도 null. */
export function distanceToKm(v: DistanceValue): number | null {
  if (v.preset !== 'custom') return DISTANCES[v.preset]
  const n = Number(v.custom.replace(',', '.'))
  if (v.custom.trim() === '' || !Number.isFinite(n) || n <= 0) return null
  if (v.customUnit === 'm') return n / 1000
  if (v.customUnit === 'mi') return n * KM_PER_MILE
  return n
}

/** km 값을 DistanceValue로. 프리셋과 일치하면 프리셋으로. */
export function kmToDistanceValue(km: number): DistanceValue {
  for (const [k, d] of Object.entries(DISTANCES)) {
    if (Math.abs(d - km) < 1e-6) return { preset: k as DistanceKey, custom: '', customUnit: 'km' }
  }
  return { preset: 'custom', custom: String(Number(km.toFixed(4))), customUnit: 'km' }
}

/** URL 쿼리용 직렬화: "full" 또는 "c:12.5:km" */
export function encodeDistance(v: DistanceValue): string {
  return v.preset === 'custom' ? `c:${v.custom}:${v.customUnit}` : v.preset
}

export function decodeDistance(s: string | undefined | null, fallback: DistanceValue = DEFAULT_DISTANCE): DistanceValue {
  if (!s) return fallback
  if (s in DISTANCES) return { preset: s as DistanceKey, custom: '', customUnit: 'km' }
  const m = /^c:([^:]*):(km|m|mi)$/.exec(s)
  if (m) return { preset: 'custom', custom: m[1], customUnit: m[2] as CustomDistanceUnit }
  return fallback
}

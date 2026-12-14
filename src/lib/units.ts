/** 단위 변환과 거리 기준값. 내부 계산은 모두 km·초 기준. */

export const KM_PER_MILE = 1.609344

export type Unit = 'km' | 'mile'

export const DISTANCES = {
  '5k': 5,
  '10k': 10,
  half: 21.0975,
  full: 42.195,
} as const

export type DistanceKey = keyof typeof DISTANCES

export const DISTANCE_LABELS: Record<DistanceKey, string> = {
  '5k': '5K',
  '10k': '10K',
  half: '하프',
  full: '풀',
}

export function kmToMile(km: number): number {
  return km / KM_PER_MILE
}

export function mileToKm(mile: number): number {
  return mile * KM_PER_MILE
}

/** km 값을 표시 단위로 바꾼다. */
export function kmToUnit(km: number, unit: Unit): number {
  return unit === 'km' ? km : kmToMile(km)
}

/** 표시 단위 값을 km로 바꾼다. */
export function unitToKm(value: number, unit: Unit): number {
  return unit === 'km' ? value : mileToKm(value)
}

/** 초/km 페이스를 표시 단위 페이스(초/km 또는 초/mile)로 바꾼다. */
export function paceToUnit(secPerKm: number, unit: Unit): number {
  return unit === 'km' ? secPerKm : secPerKm * KM_PER_MILE
}

/** 표시 단위 페이스를 초/km로 바꾼다. */
export function paceFromUnit(secPerUnit: number, unit: Unit): number {
  return unit === 'km' ? secPerUnit : secPerUnit / KM_PER_MILE
}

/** km/h 속도를 표시 단위 속도(km/h 또는 mph)로 바꾼다. */
export function speedToUnit(kmh: number, unit: Unit): number {
  return unit === 'km' ? kmh : kmh / KM_PER_MILE
}

export function unitLabel(unit: Unit): string {
  return unit === 'km' ? 'km' : 'mi'
}

export function paceUnitLabel(unit: Unit): string {
  return unit === 'km' ? '/km' : '/mi'
}

export function speedUnitLabel(unit: Unit): string {
  return unit === 'km' ? 'km/h' : 'mph'
}

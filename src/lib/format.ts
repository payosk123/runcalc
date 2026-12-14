/** 시간·페이스 파싱과 포맷. 내부 값은 초(실수), 표시할 때만 반올림한다. */

import { paceToUnit, speedToUnit, type Unit } from './units'

function pad2(n: number): string {
  return n.toString().padStart(2, '0')
}

/**
 * "1:45:00", "45:00", "45", "1:45:00.5" 같은 문자열을 초로 바꾼다.
 * 콜론이 1개면 분:초, 2개면 시:분:초. 분·초는 0~59만 허용(맨 앞 단위는 제한 없음).
 * 형식이 잘못되면 null.
 */
export function parseTime(input: string): number | null {
  const s = input.trim()
  if (!s) return null
  const parts = s.split(':')
  if (parts.length > 3) return null
  const nums = parts.map((p) => (p.trim() === '' ? NaN : Number(p)))
  if (nums.some((n) => !Number.isFinite(n) || n < 0)) return null
  // 맨 앞을 제외한 단위는 0~59 (소수점 초는 60 미만)
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] >= 60) return null
  }
  // 마지막 칸만 소수 허용
  for (let i = 0; i < nums.length - 1; i++) {
    if (!Number.isInteger(nums[i])) return null
  }
  let total = 0
  for (const n of nums) total = total * 60 + n
  return total
}

/** 시·분·초를 초로. 분·초가 0~59를 벗어나거나 음수면 null. */
export function hmsToSeconds(h: number, m: number, s: number): number | null {
  if ([h, m, s].some((n) => !Number.isFinite(n) || n < 0)) return null
  if (m >= 60 || s >= 60) return null
  return h * 3600 + m * 60 + s
}

export function secondsToHms(total: number): { h: number; m: number; s: number } {
  const t = Math.max(0, Math.round(total))
  return { h: Math.floor(t / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 }
}

/**
 * 시간 표시: 1시간 이상이면 h:mm:ss, 미만이면 mm:ss.
 * decimals > 0 이면 초에 소수점을 붙인다(예: 0:48.0).
 */
export function formatTime(seconds: number, decimals = 0): string {
  if (!Number.isFinite(seconds)) return '--:--'
  const neg = seconds < 0
  const factor = 10 ** decimals
  const rounded = Math.round(Math.abs(seconds) * factor) / factor
  const h = Math.floor(rounded / 3600)
  const m = Math.floor((rounded % 3600) / 60)
  const s = rounded - h * 3600 - m * 60
  const sStr = decimals > 0 ? s.toFixed(decimals).padStart(3 + decimals, '0') : pad2(Math.round(s))
  const body = h > 0 ? `${h}:${pad2(m)}:${sStr}` : `${pad2(m)}:${sStr}`
  return neg ? `-${body}` : body
}

/** 짧은 구간(트랙 통과 시간 등)용: 1분 미만도 m:ss 형태. 예: 0:48, 1:36 */
export function formatLap(seconds: number, decimals = 0): string {
  if (!Number.isFinite(seconds)) return '-:--'
  const factor = 10 ** decimals
  const rounded = Math.round(seconds * factor) / factor
  if (rounded >= 3600) return formatTime(rounded, decimals)
  const m = Math.floor(rounded / 60)
  const s = rounded - m * 60
  const sStr = decimals > 0 ? s.toFixed(decimals).padStart(3 + decimals, '0') : pad2(Math.round(s))
  return `${m}:${sStr}`
}

/** 페이스(초/단위)를 m:ss 로. decimals로 초 소수점 표시. */
export function formatPaceValue(secPerUnit: number, decimals = 0): string {
  if (!Number.isFinite(secPerUnit) || secPerUnit <= 0) return '-:--'
  return formatLap(secPerUnit, decimals)
}

/** 초/km 페이스를 표시 단위로 바꿔 "4:30 /km" 형식으로. */
export function formatPace(secPerKm: number, unit: Unit = 'km', withUnit = true, decimals = 0): string {
  const v = formatPaceValue(paceToUnit(secPerKm, unit), decimals)
  return withUnit ? `${v} ${unit === 'km' ? '/km' : '/mi'}` : v
}

/** "4:30" 같은 페이스 문자열을 초로. */
export function parsePace(input: string): number | null {
  const s = input.trim()
  if (!s) return null
  const parts = s.split(':')
  if (parts.length !== 2) return null
  return parseTime(s)
}

/** km/h 를 표시 단위 속도로 바꿔 소수점 1자리. */
export function formatSpeed(kmh: number, unit: Unit = 'km', withUnit = true): string {
  if (!Number.isFinite(kmh) || kmh <= 0) return '-'
  const v = speedToUnit(kmh, unit).toFixed(1)
  return withUnit ? `${v} ${unit === 'km' ? 'km/h' : 'mph'}` : v
}

/** 거리(km) 표시. 정수면 소수점 없이, 아니면 필요한 만큼(최대 3자리). */
export function formatDistance(value: number, maxDecimals = 3): string {
  if (!Number.isFinite(value)) return '-'
  const r = Number(value.toFixed(maxDecimals))
  return r.toString()
}

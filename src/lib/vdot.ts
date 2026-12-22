/**
 * 훈련 페이스 존 (3-5). 잭 다니엘스 VDOT 공식.
 *  v = 속도(m/min), t = 시간(min)
 *  VO2  = -4.60 + 0.182258·v + 0.000104·v²
 *  %max = 0.8 + 0.1894393·e^(-0.012778·t) + 0.2989558·e^(-0.1932605·t)
 *  VDOT = VO2 / %max
 */

export function vo2AtSpeed(vMetersPerMin: number): number {
  return -4.6 + 0.182258 * vMetersPerMin + 0.000104 * vMetersPerMin ** 2
}

export function percentMax(tMin: number): number {
  return 0.8 + 0.1894393 * Math.exp(-0.012778 * tMin) + 0.2989558 * Math.exp(-0.1932605 * tMin)
}

/** 대회 기록(거리 km, 시간 초)으로 VDOT */
export function calcVdot(distanceKm: number, timeSec: number): number {
  if (!(distanceKm > 0) || !(timeSec > 0)) return NaN
  const tMin = timeSec / 60
  const v = (distanceKm * 1000) / tMin
  return vo2AtSpeed(v) / percentMax(tMin)
}

/** VO2 식을 v에 대해 푼 값 (근의 공식, 양의 근) */
export function speedAtVo2(vo2: number): number {
  const a = 0.000104
  const b = 0.182258
  const c = -4.6 - vo2
  return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a)
}

/** m/min → 초/km */
export function speedToPace(vMetersPerMin: number): number {
  return 60000 / vMetersPerMin
}

/**
 * 존별 강도 = VDOT 대비 목표 VO2 비율. 비율 = base + slope × (VDOT − 50).
 * 잭 다니엘스 훈련 페이스 표(VDOT 40·50·60)에 최소제곱으로 맞춘 값이며,
 * 세 지점 모두 표와 ±1초/km 이내 (테스트로 고정: __tests__/vdot.test.ts).
 * 참고 표: Daniels' Running Formula 훈련 강도표 (fellrnr.com VDOT 계산 결과로 대조)
 */
export const ZONE_INTENSITY = {
  /** 이지 빠른 쪽 */
  E_FAST: { base: 0.7331, slope: 0.00041 },
  /** 이지 느린 쪽 */
  E_SLOW: { base: 0.6308, slope: 0.00002 },
  M: { base: 0.8179, slope: 0.00066 },
  T: { base: 0.8814, slope: 0.00015 },
  I: { base: 0.9781, slope: 0.0001 },
  R: { base: 1.0687, slope: 0.00108 },
} as const

export type ZoneKey = 'E' | 'M' | 'T' | 'I' | 'R'

export const ZONE_INFO: Record<ZoneKey, { name: string; desc: string }> = {
  E: { name: '이지 (E)', desc: '편하게 대화할 수 있는 강도. 기초 지구력·회복·장거리' },
  M: { name: '마라톤 (M)', desc: '마라톤 목표 페이스. 2~3시간 이상 지속 가능한 강도' },
  T: { name: '역치 (T)', desc: '20~30분 지속 가능한 강도. "편안하게 힘든" 템포런' },
  I: { name: '인터벌 (I)', desc: '10~15분 지속 가능한 강도. 3~5분 반복으로 VO2max 자극' },
  R: { name: '반복 (R)', desc: '1500m~1마일 레이스 페이스. 200~400m 짧은 반복으로 스피드·주법' },
}

function zonePace(vdot: number, z: { base: number; slope: number }): number {
  const f = z.base + z.slope * (vdot - 50)
  return speedToPace(speedAtVo2(vdot * f))
}

export interface TrainingPaces {
  vdot: number
  /** 초/km. E는 [빠른쪽, 느린쪽] */
  E: [number, number]
  M: number
  T: number
  I: number
  R: number
}

export function trainingPaces(vdot: number): TrainingPaces | null {
  if (!Number.isFinite(vdot) || vdot < 15 || vdot > 90) return null
  return {
    vdot,
    E: [zonePace(vdot, ZONE_INTENSITY.E_FAST), zonePace(vdot, ZONE_INTENSITY.E_SLOW)],
    M: zonePace(vdot, ZONE_INTENSITY.M),
    T: zonePace(vdot, ZONE_INTENSITY.T),
    I: zonePace(vdot, ZONE_INTENSITY.I),
    R: zonePace(vdot, ZONE_INTENSITY.R),
  }
}

export interface IntervalSuggestion {
  /** 1회 거리 (m) */
  meters: number
  zone: 'I'
  /** 초/km */
  pace: number
  /** 1회 목표 시간 (초) */
  repSec: number
  /** 추천 반복 횟수 [최소, 최대] */
  reps: [number, number]
  /** 1회 시간 대비 휴식 비율 */
  restRatio: number
  /** 추천 휴식 (초, 10초 단위 반올림) */
  restSec: number
  /** 휴식 시간 동안 해당 거리(m)를 갈 때의 페이스 (초/km). walk면 조깅 대신 걷기로 표시 */
  jogs: { meters: number; pace: number; walk: boolean }[]
}

/** 200m 휴식이 이 페이스(초/km)보다 느리면 걷기로 본다 */
export const WALK_PACE = 480

/**
 * 10km 기록대별 휴식 비율 (1회 시간 대비). 기록이 빠를수록 회복이 빨라 휴식을 짧게 잡는다.
 * 다른 거리 기록은 VDOT로 환산해 비교한다. short = 400m, long = 800·1000m
 * longJogs = 800·1000m의 휴식 거리(m). 40분 이내는 휴식이 짧아 400m 조깅이 질주만큼 빨라지므로 200m만 보여 준다.
 */
export const REST_TIERS = [
  { max10kSec: 40 * 60, short: 0.7, long: 0.5, longJogs: [200] },
  { max10kSec: 50 * 60, short: 0.8, long: 0.65, longJogs: [400, 200] },
  { max10kSec: 60 * 60, short: 0.9, long: 0.75, longJogs: [400, 200] },
  { max10kSec: Infinity, short: 1, long: 0.9, longJogs: [400, 200] },
]

export function restTier(vdot: number) {
  return REST_TIERS.find((t) => t.max10kSec === Infinity || vdot >= calcVdot(10, t.max10kSec))!
}

/**
 * 400·800·1000m 인터벌 추천 (잭 다니엘스 기준).
 *  - 세 거리 모두 I 페이스 (VO2max), 휴식 = 1회 시간 × 기록대별 비율 (REST_TIERS)
 *  - 반복 횟수는 범위로 추천 (한 세션 총 4~8km)
 */
export function intervalSuggestions(tp: TrainingPaces | null): IntervalSuggestion[] {
  if (!tp) return []
  const tier = restTier(tp.vdot)
  const plan: { meters: number; reps: [number, number]; restRatio: number; jogMeters: number[] }[] = [
    { meters: 400, reps: [10, 15], restRatio: tier.short, jogMeters: [200] },
    { meters: 800, reps: [6, 10], restRatio: tier.long, jogMeters: tier.longJogs },
    { meters: 1000, reps: [5, 7], restRatio: tier.long, jogMeters: tier.longJogs },
  ]
  const pace = tp.I
  return plan.map(({ meters, reps, restRatio, jogMeters }) => {
    const repSec = (pace * meters) / 1000
    const restSec = Math.round((repSec * restRatio) / 10) * 10
    const jogs = jogMeters.map((m) => {
      const jogPace = (restSec * 1000) / m
      return { meters: m, pace: jogPace, walk: m === 200 && jogPace > WALK_PACE }
    })
    return { meters, zone: 'I', pace, repSec, reps, restRatio, restSec, jogs }
  })
}

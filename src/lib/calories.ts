/**
 * 트레드밀 예상 소모 칼로리. ACSM 대사 공식(산소 섭취량 추정)을 쓴다.
 *   걷기   VO2 = 0.1·v + 1.8·v·G + 3.5
 *   달리기 VO2 = 0.2·v + 0.9·v·G + 3.5   (v: m/분, G: 경사 비율, VO2: ml/kg/분)
 * 산소 1L ≈ 5kcal. 안정시 소모량이 포함된 값이다.
 */

/** 이 속도(km/h)보다 느리면 걷기 공식. 보통 걷기에서 달리기로 바뀌는 속도 */
export const WALK_RUN_KMH = 7

export interface Calories {
  kcal: number
  km: number
  walking: boolean
}

export function treadmillCalories(kmh: number, weightKg: number, minutes: number, inclinePct = 0): Calories | null {
  if (!(kmh > 0) || !(weightKg > 0) || !(minutes > 0) || !(inclinePct >= 0)) return null
  const v = (kmh * 1000) / 60
  const g = inclinePct / 100
  const walking = kmh < WALK_RUN_KMH
  const vo2 = walking ? 0.1 * v + 1.8 * v * g + 3.5 : 0.2 * v + 0.9 * v * g + 3.5
  return { kcal: ((vo2 * weightKg) / 1000) * 5 * minutes, km: (kmh * minutes) / 60, walking }
}

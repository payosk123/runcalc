/**
 * 기온 · 습도 · 고도 보정 (3-10). 참고용 추정치이며 개인차가 크다.
 *
 * [더위] Mark Hadley의 "기온 + 이슬점(°F)" 표
 *   합계 ≤100: 0%, 101–110: 0–0.5%, 111–120: 0.5–1%, 121–130: 1–2%, 131–140: 2–3%,
 *   141–150: 3–4.5%, 151–160: 4.5–6%, 161–170: 6–8%, 171–180: 8–10%, 180 초과: 강한 달리기 비권장
 *   (출처: maximumperformancerunning.blogspot.com/2013/07/temperature-dew-point.html)
 *   표의 각 구간 끝값을 꼭짓점으로 두고 선형 보간한다.
 *   이슬점은 기온·상대습도로 Magnus 식(b=17.62, c=243.12°C)을 써서 구한다.
 *
 * [고도] Clark et al. (2007) 고도별 출력 감소율을 속도 감소로 본 추정
 *   1200m 5.8%, 2200m 10.3%, 3200m 19.8% (runnersconnect.net 고도 레이스 가이드 요약)
 *   300m 이하는 영향 없음으로 두고 그 사이를 선형 보간. 페이스 배율 = 1 / (1 − 감소율).
 *   단시간(5분) 측정값이라 장거리에서는 실제 감소가 더 클 수 있다.
 */

export const MAGNUS_B = 17.62
export const MAGNUS_C = 243.12

/** [기온+이슬점(°F) 합계, 페이스 증가 %] */
export const HEAT_TABLE: [number, number][] = [
  [100, 0],
  [110, 0.5],
  [120, 1],
  [130, 2],
  [140, 3],
  [150, 4.5],
  [160, 6],
  [170, 8],
  [180, 10],
]
export const HEAT_DANGER_SUM_F = 180

/** [고도 m, 속도 감소 %] */
export const ALTITUDE_TABLE: [number, number][] = [
  [300, 0],
  [1200, 5.8],
  [2200, 10.3],
  [3200, 19.8],
]
export const ALTITUDE_MAX_M = 4500

export function cToF(c: number): number {
  return (c * 9) / 5 + 32
}

/** 이슬점(°C). 습도 % (1~100) */
export function dewPointC(tempC: number, humidityPct: number): number {
  const rh = Math.min(100, Math.max(1, humidityPct))
  const g = Math.log(rh / 100) + (MAGNUS_B * tempC) / (MAGNUS_C + tempC)
  return (MAGNUS_C * g) / (MAGNUS_B - g)
}

function interp(table: [number, number][], x: number): number {
  if (x <= table[0][0]) return table[0][1]
  for (let i = 1; i < table.length; i++) {
    const [x0, y0] = table[i - 1]
    const [x1, y1] = table[i]
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
  }
  // 범위 밖은 마지막 기울기로 연장
  const [x0, y0] = table[table.length - 2]
  const [x1, y1] = table[table.length - 1]
  return y1 + ((y1 - y0) * (x - x1)) / (x1 - x0)
}

/** 더위 보정: 페이스 증가 % */
export function heatAdjustmentPct(tempC: number, humidityPct: number): { pct: number; sumF: number; dewC: number; danger: boolean } {
  const dewC = dewPointC(tempC, humidityPct)
  const sumF = cToF(tempC) + cToF(dewC)
  const capped = Math.min(sumF, HEAT_DANGER_SUM_F)
  return { pct: interp(HEAT_TABLE, capped), sumF, dewC, danger: sumF > HEAT_DANGER_SUM_F }
}

/** 고도 보정: 속도 감소 % → 페이스 증가 % */
export function altitudeAdjustmentPct(altitudeM: number): { speedDropPct: number; pacePct: number; outOfRange: boolean } {
  const alt = Math.max(0, altitudeM)
  const drop = interp(ALTITUDE_TABLE, Math.min(alt, ALTITUDE_MAX_M))
  return { speedDropPct: drop, pacePct: (1 / (1 - drop / 100) - 1) * 100, outOfRange: alt > ALTITUDE_MAX_M }
}

export interface ConditionResult {
  heatPct: number
  altitudePct: number
  /** 전체 페이스 배율 */
  factor: number
  adjustedPace: number
  /** 완주시간 증가량(초). 거리를 알 때만 */
  addedSec: number | null
  dewC: number
  sumF: number
  warnings: string[]
}

export function adjustForConditions(
  secPerKm: number,
  tempC: number,
  humidityPct: number,
  altitudeM: number,
  distanceKm: number | null = null,
): ConditionResult | null {
  if (!(secPerKm > 0)) return null
  const heat = heatAdjustmentPct(tempC, humidityPct)
  const alt = altitudeAdjustmentPct(altitudeM)
  const factor = (1 + heat.pct / 100) * (1 + alt.pacePct / 100)
  const adjustedPace = secPerKm * factor
  const warnings: string[] = []
  if (heat.danger) warnings.push('기온+이슬점이 매우 높아요(180°F 초과). 강한 달리기는 권하지 않아요.')
  if (alt.outOfRange) warnings.push('4500m를 넘는 고도는 계산 범위 밖이에요.')
  if (tempC < 0) warnings.push('추위 보정은 포함하지 않았어요.')
  return {
    heatPct: heat.pct,
    altitudePct: alt.pacePct,
    factor,
    adjustedPace,
    addedSec: distanceKm && distanceKm > 0 ? (adjustedPace - secPerKm) * distanceKm : null,
    dewC: heat.dewC,
    sumF: heat.sumF,
    warnings,
  }
}

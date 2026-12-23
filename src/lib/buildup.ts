/** 빌드업 계산기 (3-3). 거리 km, 페이스 초/km, 시간 초. */

export type BuildupMethod =
  | { type: 'step'; stepSecPerKm: number }
  | { type: 'linear'; startPace: number; endPace: number }
  | { type: 'negative'; percent: number }
  | { type: 'positive'; percent: number }

export type Segmentation = { by: 'count'; count: number } | { by: 'length'; lengthKm: number }

export interface BuildupSegment {
  index: number
  fromKm: number
  toKm: number
  lengthKm: number
  pace: number
  sec: number
  cumSec: number
}

export interface BuildupResult {
  segments: BuildupSegment[]
  totalSec: number
  avgPace: number
  warnings: string[]
}

/** 구간 경계 만들기. 길이 기준이면 마지막에 자투리 구간. */
export function makeSegments(totalKm: number, seg: Segmentation): { from: number; to: number }[] {
  if (!(totalKm > 0)) return []
  const out: { from: number; to: number }[] = []
  if (seg.by === 'count') {
    const n = Math.max(1, Math.min(200, Math.floor(seg.count)))
    for (let i = 0; i < n; i++) out.push({ from: (totalKm * i) / n, to: (totalKm * (i + 1)) / n })
  } else {
    const L = seg.lengthKm
    if (!(L > 0)) return []
    const n = Math.min(500, Math.ceil(totalKm / L - 1e-9))
    for (let i = 0; i < n; i++) out.push({ from: i * L, to: Math.min((i + 1) * L, totalKm) })
    // 아주 작은 자투리(1m 미만)는 앞 구간에 합친다
    if (out.length > 1 && out[out.length - 1].to - out[out.length - 1].from < 0.001) {
      out.pop()
      out[out.length - 1].to = totalKm
    }
  }
  return out
}

/**
 * 구간별 "페이스 차이"(첫 구간 대비 빨라지는 양) 패턴과 길이로
 * 총 시간이 target이 되도록 첫 구간 페이스 p1을 역산.
 * pace_i = p1 - offset_i, Σ len_i·pace_i = target → p1 = (target + Σ len_i·offset_i) / Σ len_i
 */
function solveFirstPace(lengths: number[], offsets: number[], target: number): number {
  const sumLen = lengths.reduce((a, b) => a + b, 0)
  const sumOff = lengths.reduce((a, l, i) => a + l * offsets[i], 0)
  return (target + sumOff) / sumLen
}

export function calcBuildup(totalKm: number, targetSec: number, seg: Segmentation, method: BuildupMethod): BuildupResult | null {
  if (!(totalKm > 0) || !(targetSec > 0)) return null
  const bounds = makeSegments(totalKm, seg)
  if (!bounds.length) return null
  const lengths = bounds.map((b) => b.to - b.from)
  const n = bounds.length
  const warnings: string[] = []
  let paces: number[]

  if (method.type === 'step') {
    const N = method.stepSecPerKm || 0
    const offsets = bounds.map((_, i) => N * i)
    const p1 = solveFirstPace(lengths, offsets, targetSec)
    paces = offsets.map((o) => p1 - o)
  } else if (method.type === 'linear') {
    const { startPace: S, endPace: F } = method
    const step = n > 1 ? (S - F) / (n - 1) : 0
    const offsets = bounds.map((_, i) => step * i)
    const natural = lengths.reduce((a, l, i) => a + l * (S - offsets[i]), 0)
    if (Math.abs(natural - targetSec) > 0.5) {
      warnings.push(
        `시작·마무리 페이스로 계산한 완주시간과 목표 시간이 ${Math.round(Math.abs(natural - targetSec))}초 차이 납니다. 목표 시간을 우선해 페이스 간격은 유지하고 전체를 ${natural > targetSec ? '빠르게' : '느리게'} 조정했어요.`,
      )
    }
    const p1 = solveFirstPace(lengths, offsets, targetSec)
    paces = offsets.map((o) => p1 - o)
  } else {
    // 포지티브는 부호만 반대인 네거티브: 후반이 percent%만큼 느려진다
    const x = ((method.type === 'positive' ? -1 : 1) * (method.percent || 0)) / 100
    if (x <= -1 || x >= 1) return null
    // 전반 페이스 P1, 후반 페이스 P2 = P1 × (1 − x). 전반·후반 거리는 같으므로 target = D/2 × P1 × (2 − x)
    const half = totalKm / 2
    const P1 = targetSec / (half * (2 - x))
    const P2 = P1 * (1 - x)
    paces = bounds.map((b) => {
      const firstPart = Math.max(0, Math.min(b.to, half) - b.from)
      const secondPart = b.to - b.from - firstPart
      return (firstPart * P1 + secondPart * P2) / (b.to - b.from)
    })
  }

  if (paces.some((p) => !(p > 0))) {
    return { segments: [], totalSec: 0, avgPace: 0, warnings: ['페이스 변화량이 너무 커서 계산할 수 없습니다. 값을 줄여주세요.'] }
  }

  let cum = 0
  const segments = bounds.map((b, i) => {
    const sec = lengths[i] * paces[i]
    cum += sec
    return { index: i + 1, fromKm: b.from, toKm: b.to, lengthKm: lengths[i], pace: paces[i], sec, cumSec: cum }
  })
  if (paces.some((p) => p < 60 || p > 1200)) warnings.push('일부 구간 페이스가 비현실적입니다 (1:00~20:00/km 밖).')
  return { segments, totalSec: cum, avgPace: cum / totalKm, warnings }
}

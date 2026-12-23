/** 빌드업 페이지의 URL 파라미터 → 계산 입력 (밴드 페이지와 공유) */
import { calcBuildup, type BuildupMethod, type Segmentation } from '../lib/buildup'
import { decodeDistance, distanceToKm } from '../lib/distance'
import { KM_PER_MILE, unitToKm, type Unit } from '../lib/units'
import { num } from './helpers'

export const BUILDUP_DEFAULTS = {
  d: '10k',
  tm: 'time',
  t: '3000',
  p: '',
  sb: 'count',
  sc: '5',
  sl: '1',
  meth: 'step',
  ns: '5',
  sp: '330',
  ep: '270',
  np: '3',
  pp: '3',
}

export type BuildupParams = typeof BUILDUP_DEFAULTS

export function parseBuildup(s: BuildupParams, unit: Unit) {
  const km = distanceToKm(decodeDistance(s.d))
  const target = s.tm === 'pace' ? (km && num(s.p) ? km * num(s.p)! : null) : num(s.t)
  const seg: Segmentation =
    s.sb === 'length' ? { by: 'length', lengthKm: unitToKm(num(s.sl) ?? 0, unit) } : { by: 'count', count: num(s.sc) ?? 0 }
  const method: BuildupMethod =
    s.meth === 'linear'
      ? { type: 'linear', startPace: num(s.sp) ?? 0, endPace: num(s.ep) ?? 0 }
      : s.meth === 'negative'
        ? { type: 'negative', percent: num(s.np) ?? 0 }
        : s.meth === 'positive'
          ? { type: 'positive', percent: num(s.pp) ?? 0 }
          : // N초/표시단위 → 초/km
            { type: 'step', stepSecPerKm: (num(s.ns) ?? 0) / (unit === 'mile' ? KM_PER_MILE : 1) }
  const result = km && target ? calcBuildup(km, target, seg, method) : null
  return { km, target, seg, method, result }
}

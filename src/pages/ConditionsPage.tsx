import { DistanceSelect } from '../components/DistanceSelect'
import { PaceInput } from '../components/PaceInput'
import { BigStat, ResultCard } from '../components/ResultCard'
import { TimeInput } from '../components/TimeInput'
import { Card, Field, Notice, PageTitle, Segmented, TextInput } from '../components/ui'
import { adjustForConditions } from '../lib/conditions'
import { decodeDistance, distanceToKm, encodeDistance } from '../lib/distance'
import { formatPace, formatTime } from '../lib/format'
import { usePageParams } from '../state/router'
import { useSettings } from '../state/settings'
import { num, str } from './helpers'

const DEFAULTS = { m: 'pace', p: '300', d: 'full', t: '', temp: '25', hum: '60', alt: '0' }

export default function ConditionsPage() {
  const [s, set] = usePageParams('/conditions', DEFAULTS)
  const { unit } = useSettings().settings
  const km = distanceToKm(decodeDistance(s.d))
  const pace = s.m === 'time' ? (km && num(s.t) ? num(s.t)! / km : null) : num(s.p)
  const temp = num(s.temp)
  const hum = num(s.hum)
  const alt = num(s.alt) ?? 0
  const errors: string[] = []
  if (hum != null && (hum < 0 || hum > 100)) errors.push('습도는 0~100% 사이로 입력하세요')
  const r = pace && temp != null && hum != null && errors.length === 0 ? adjustForConditions(pace, temp, hum, alt, s.m === 'time' ? km : null) : null

  const copy = r
    ? `보정 페이스 ${formatPace(r.adjustedPace, unit)} (원래 ${formatPace(pace!, unit)}, +${((r.factor - 1) * 100).toFixed(1)}%)` +
      (r.addedSec != null ? ` · 예상 완주 ${formatTime(num(s.t)! + r.addedSec)} (+${formatTime(r.addedSec)})` : '')
    : null

  return (
    <div className="space-y-4">
      <PageTitle title="기온 · 고도 보정" desc="덥거나 높은 곳에서 달릴 때 권장 페이스를 추정해요 (참고용)" />
      <Notice kind="warning">
        <b>추정치이며 개인차가 커요.</b> 더위 적응, 컨디션, 바람·햇볕에 따라 크게 달라지니 몸 상태를 우선하세요.
      </Notice>
      <Card className="space-y-4">
        <Segmented
          ariaLabel="기준 입력"
          size="sm"
          value={s.m === 'time' ? 'time' : 'pace'}
          onChange={(v) => set({ m: v })}
          options={[
            { value: 'pace', label: '목표 페이스' },
            { value: 'time', label: '목표 완주시간' },
          ]}
        />
        {s.m === 'time' ? (
          <>
            <DistanceSelect value={decodeDistance(s.d)} onChange={(v) => set({ d: encodeDistance(v) })} />
            <TimeInput label="목표 완주시간" value={num(s.t)} onChange={(v) => set({ t: str(v, 1) })} />
          </>
        ) : (
          <PaceInput label="목표 페이스" value={num(s.p)} onChange={(v) => set({ p: str(v) })} />
        )}
        <div className="grid grid-cols-3 gap-3">
          <Field label="기온 (°C)" htmlFor="temp">
            <TextInput id="temp" inputMode="decimal" value={s.temp} onChange={(e) => set({ temp: e.target.value.replace(/[^0-9.-]/g, '') })} />
          </Field>
          <Field label="습도 (%)" htmlFor="hum">
            <TextInput id="hum" inputMode="numeric" value={s.hum} invalid={errors.length > 0} onChange={(e) => set({ hum: e.target.value.replace(/[^0-9.]/g, '') })} />
          </Field>
          <Field label="고도 (m)" htmlFor="alt">
            <TextInput id="alt" inputMode="numeric" value={s.alt} onChange={(e) => set({ alt: e.target.value.replace(/[^0-9.]/g, '') })} />
          </Field>
        </div>
      </Card>
      {errors.map((e) => (
        <Notice key={e} kind="error">
          {e}
        </Notice>
      ))}
      {r?.warnings.map((w) => (
        <Notice key={w} kind="warning">
          {w}
        </Notice>
      ))}
      {r && (
        <ResultCard title="보정 결과 (추정치)" copy={copy} favoriteName="기온·고도 보정">
          <div className="grid grid-cols-2 gap-3">
            <BigStat label="권장 페이스" value={formatPace(r.adjustedPace, unit, false)} unit={unit === 'km' ? '/km' : '/mi'} sub={`원래 ${formatPace(pace!, unit)}`} />
            {r.addedSec != null ? (
              <BigStat label="예상 완주시간 증가" value={`+${formatTime(r.addedSec)}`} sub={`예상 ${formatTime(num(s.t)! + r.addedSec)}`} />
            ) : (
              <BigStat label="km당 증가" value={`+${(r.adjustedPace - pace!).toFixed(1)}`} unit="초" />
            )}
          </div>
          <ul className="mt-3 space-y-1 text-sm text-slate-600 dark:text-slate-300">
            <li>
              더위: +{r.heatPct.toFixed(1)}% (이슬점 {r.dewC.toFixed(1)}°C, 기온+이슬점 {Math.round(r.sumF)}°F)
            </li>
            <li>고도: +{r.altitudePct.toFixed(1)}%</li>
          </ul>
        </ResultCard>
      )}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        근거: 더위는 Mark Hadley의 기온+이슬점 표, 고도는 Clark 외(2007)의 고도별 출력 감소율을 바탕으로 했어요. 자세한 계수는 src/lib/conditions.ts 주석에 있어요.
      </p>
    </div>
  )
}

import { PaceInput } from '../components/PaceInput'
import { BigStat, ResultCard } from '../components/ResultCard'
import { Card, Field, Notice, PageTitle, Segmented, TextInput } from '../components/ui'
import { solveCadence, TYPICAL_CADENCE, type CadenceTarget } from '../lib/cadence'
import { formatPace } from '../lib/format'
import { usePageParams } from '../state/router'
import { useSettings } from '../state/settings'
import { num, str } from './helpers'

const DEFAULTS = { tg: 'stride', p: '300', c: '175', st: '' }

export default function CadencePage() {
  const [s, set] = usePageParams('/cadence', DEFAULTS)
  const { unit } = useSettings().settings
  const target = (['stride', 'cadence', 'pace'].includes(s.tg) ? s.tg : 'stride') as CadenceTarget
  const pace = num(s.p) ?? undefined
  const cadence = num(s.c) ?? undefined
  const stride = num(s.st) ?? undefined
  const result = solveCadence(target, { pace, cadence, stride })
  const ok = Number.isFinite(result) && result > 0

  const finalPace = target === 'pace' ? result : pace
  const finalCad = target === 'cadence' ? result : cadence
  const finalStride = target === 'stride' ? result : stride

  const copy = ok
    ? `페이스 ${formatPace(finalPace!, unit)} · 케이던스 ${Math.round(finalCad!)} spm · 보폭 ${finalStride!.toFixed(2)} m`
    : null

  return (
    <div className="space-y-4">
      <PageTitle title="케이던스 · 보폭" desc="세 값 중 두 개를 넣으면 나머지를 계산해요" />
      <Card className="space-y-4">
        <div className="space-y-1.5">
          <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">계산할 값</div>
          <Segmented
            ariaLabel="계산할 값"
            value={target}
            onChange={(v) => set({ tg: v })}
            options={[
              { value: 'stride', label: '보폭' },
              { value: 'cadence', label: '케이던스' },
              { value: 'pace', label: '페이스' },
            ]}
          />
        </div>
        {target !== 'pace' && <PaceInput label="페이스" value={pace ?? null} onChange={(v) => set({ p: str(v) })} />}
        {target !== 'cadence' && (
          <Field label="케이던스 (spm, 분당 걸음 수)" htmlFor="cad">
            <TextInput id="cad" inputMode="numeric" value={s.c} onChange={(e) => set({ c: e.target.value.replace(/[^0-9.]/g, '') })} />
          </Field>
        )}
        {target !== 'stride' && (
          <Field label="보폭 (m)" htmlFor="stride">
            <TextInput id="stride" inputMode="decimal" placeholder="예: 1.10" value={s.st} onChange={(e) => set({ st: e.target.value.replace(/[^0-9.]/g, '') })} />
          </Field>
        )}
      </Card>
      {!ok && <Notice kind="info">나머지 두 값을 0보다 크게 입력하세요</Notice>}
      {ok && (
        <ResultCard title="결과" copy={copy} favoriteName="케이던스·보폭">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <BigStat label="페이스" value={formatPace(finalPace!, unit, false)} unit={unit === 'km' ? '/km' : '/mi'} />
            <BigStat label="케이던스" value={String(Math.round(finalCad!))} unit="spm" />
            <BigStat label="보폭" value={finalStride!.toFixed(2)} unit="m" />
          </div>
        </ResultCard>
      )}
      <Notice kind="info">
        참고: 러너들의 케이던스는 대체로 {TYPICAL_CADENCE.low}~{TYPICAL_CADENCE.high} spm 사이에서 많이 관찰돼요. 키, 다리 길이, 속도에 따라 달라지므로 정답이 아니라 참고용 범위예요.
      </Notice>
    </div>
  )
}

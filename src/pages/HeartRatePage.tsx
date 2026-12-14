import { BigStat, ResultCard } from '../components/ResultCard'
import { Card, DataTable, Field, Notice, PageTitle, Segmented, TextInput } from '../components/ui'
import { estimateMaxHr, HR_ZONE_INFO, hrZones, type MaxHrFormula } from '../lib/heartRate'
import { usePageParams } from '../state/router'
import { useSettings } from '../state/settings'
import { useProfileDefaults } from '../state/profile'
import { num } from './helpers'

const DEFAULTS = { age: '', rest: '', max: '', f: 'tanaka' }
const digits = (v: string) => v.replace(/[^0-9]/g, '').slice(0, 3)

export default function HeartRatePage() {
  const [s, set] = usePageParams('/hr', DEFAULTS)
  useProfileDefaults(s, set, (p) => ({ age: p.age, rest: p.restHr, max: p.maxHr }), 'age')
  const { hrZoneBounds } = useSettings().settings
  const age = num(s.age)
  const rest = num(s.rest)
  const maxIn = num(s.max)
  const formula = (s.f === 'fox' ? 'fox' : 'tanaka') as MaxHrFormula
  const estimated = age ? estimateMaxHr(age, formula) : NaN
  const maxHr = maxIn ?? estimated
  const zones = rest != null && Number.isFinite(maxHr) ? hrZones(maxHr, rest, hrZoneBounds) : []

  const errors: string[] = []
  if (rest != null && Number.isFinite(maxHr) && rest >= maxHr) errors.push('안정시 심박은 최대심박보다 낮아야 해요')
  if (age != null && (age < 5 || age > 110)) errors.push('나이를 확인해 주세요')
  const warn = rest != null && (rest < 30 || rest > 110) ? '안정시 심박이 일반 범위(30~110)를 벗어났어요' : undefined

  const copy = zones.length
    ? `심박 존 (최대 ${Math.round(maxHr)}, 안정 ${rest})\n` +
      zones.map((z, i) => `${HR_ZONE_INFO[i].name} ${z.fromPct}–${z.toPct}%: ${Math.round(z.low)}–${Math.round(z.high)} bpm`).join('\n')
    : null

  return (
    <div className="space-y-4">
      <PageTitle title="심박 존 계산기" desc="카르보넨(여유심박) 공식으로 존별 심박 범위를 구해요" />
      <Card className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <Field label="나이" htmlFor="age">
            <TextInput id="age" inputMode="numeric" value={s.age} onChange={(e) => set({ age: digits(e.target.value) })} />
          </Field>
          <Field label="안정시 심박" htmlFor="rest">
            <TextInput id="rest" inputMode="numeric" value={s.rest} onChange={(e) => set({ rest: digits(e.target.value) })} />
          </Field>
          <Field label="최대심박" htmlFor="max">
            <TextInput id="max" inputMode="numeric" placeholder="모르면 비움" value={s.max} onChange={(e) => set({ max: digits(e.target.value) })} />
          </Field>
        </div>
        {!maxIn && (
          <div className="space-y-1.5">
            <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">최대심박 추정식</div>
            <Segmented
              ariaLabel="최대심박 추정식"
              size="sm"
              value={formula}
              onChange={(v) => set({ f: v })}
              options={[
                { value: 'fox', label: '220 − 나이' },
                { value: 'tanaka', label: 'Tanaka: 208 − 0.7 × 나이' },
              ]}
            />
          </div>
        )}
      </Card>
      {errors.map((e) => (
        <Notice key={e} kind="error">
          {e}
        </Notice>
      ))}
      {warn && <Notice kind="warning">{warn}</Notice>}
      {!zones.length && !errors.length && <Notice kind="info">안정시 심박과 나이(또는 최대심박)를 입력하세요</Notice>}
      {zones.length > 0 && errors.length === 0 && (
        <ResultCard title="심박 존" copy={copy} favoriteName={`심박 존 ${Math.round(maxHr)}/${rest}`}>
          <div className="grid grid-cols-2 gap-3">
            <BigStat label={maxIn ? '최대심박 (입력)' : '최대심박 (추정)'} value={String(Math.round(maxHr))} unit="bpm" />
            <BigStat label="여유심박" value={String(Math.round(maxHr - (rest ?? 0)))} unit="bpm" />
          </div>
          <div className="mt-3">
            <DataTable
              caption="심박 존 표"
              rows={zones}
              columns={[
                { key: 'z', header: '존', render: (z, i) => <b>{HR_ZONE_INFO[i]?.name ?? `Z${z.zone}`}</b> },
                { key: 'p', header: '강도', render: (z) => `${z.fromPct}–${z.toPct}%` },
                { key: 'b', header: '심박 (bpm)', align: 'right', render: (z) => <b className="text-lg">{`${Math.round(z.low)}–${Math.round(z.high)}`}</b> },
              ]}
            />
            <ul className="mt-2 space-y-1 text-sm text-slate-600 dark:text-slate-300">
              {HR_ZONE_INFO.map((z) => (
                <li key={z.name}>
                  <b>{z.name}</b>: {z.desc}
                </li>
              ))}
            </ul>
          </div>
        </ResultCard>
      )}
      <Notice kind="info">존 비율은 설정에서 바꿀 수 있어요. 추정 최대심박은 개인차가 커서 실측값이 있으면 그 값을 쓰는 게 좋아요.</Notice>
    </div>
  )
}

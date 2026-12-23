import { DurationInput } from '../components/DurationInput'
import { Card, DataTable, Field, Notice, PageTitle, Segmented, TextInput } from '../components/ui'
import { BigStat } from '../components/ResultCard'
import { treadmillCalories } from '../lib/calories'
import { formatDistance, formatPaceValue } from '../lib/format'
import { fromKmh, toKmh, treadmillTable, type SpeedField } from '../lib/speed'
import { usePageParams } from '../state/router'
import { num, str } from './helpers'

const DEFAULTS = { f: 'kmh', v: '12', tm: '', w: '', min: '30', inc: '0' }
const decimal = (v: string) => v.replace(/[^0-9.]/g, '')
const TABLE = treadmillTable(8, 20, 0.1)

export default function SpeedPage() {
  const [s, set] = usePageParams('/speed', DEFAULTS)
  const field = (['kmh', 'minkm', 'minmile', 'mph'].includes(s.f) ? s.f : 'kmh') as SpeedField
  const raw = num(s.v)
  const kmh = raw != null ? toKmh(field, raw) : NaN
  const vals = Number.isFinite(kmh) ? fromKmh(kmh) : null

  const textFor = (f: 'kmh' | 'mph') => (field === f ? s.v : vals ? vals[f].toFixed(2) : '')
  const nearest = vals ? Math.round(vals.kmh * 10) / 10 : null

  const weight = num(s.w)
  const minutes = num(s.min)
  const incline = num(s.inc) ?? 0
  const calErrs: string[] = []
  if (weight != null && (weight < 20 || weight > 300)) calErrs.push('체중은 20~300kg 사이로 입력하세요')
  if (minutes != null && (minutes <= 0 || minutes > 1440)) calErrs.push('운동 시간은 1~1440분 사이로 입력하세요')
  if (incline > 40) calErrs.push('경사도는 0~40% 사이로 입력하세요')
  const cal = vals && weight && minutes && !calErrs.length ? treadmillCalories(vals.kmh, weight, minutes, incline) : null

  return (
    <div className="space-y-4">
      <PageTitle title="속도 ↔ 페이스 변환" desc="아무 칸에나 입력하면 나머지가 바로 바뀌어요" />
      <Card className="grid gap-4 sm:grid-cols-2">
        <Field label="속도 (km/h)" htmlFor="kmh">
          <TextInput id="kmh" inputMode="decimal" value={textFor('kmh')} onChange={(e) => set({ f: 'kmh', v: e.target.value.replace(/[^0-9.]/g, '') })} />
        </Field>
        <Field label="속도 (mph)" htmlFor="mph">
          <TextInput id="mph" inputMode="decimal" value={textFor('mph')} onChange={(e) => set({ f: 'mph', v: e.target.value.replace(/[^0-9.]/g, '') })} />
        </Field>
        <DurationInput
          label="페이스 (min/km)"
          segments={['m', 's']}
          firstMax={40}
          suffix="/km"
          value={vals ? vals.minkm : null}
          onChange={(v) => set({ f: 'minkm', v: str(v) })}
        />
        <DurationInput
          label="페이스 (min/mile)"
          segments={['m', 's']}
          firstMax={60}
          suffix="/mi"
          value={vals ? vals.minmile : null}
          onChange={(v) => set({ f: 'minmile', v: str(v) })}
        />
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">트레드밀 예상 소모 칼로리</h2>
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <Field label="체중(kg)" htmlFor="cal-w">
            <TextInput id="cal-w" inputMode="decimal" placeholder="선택" value={s.w} onChange={(e) => set({ w: decimal(e.target.value) })} />
          </Field>
          <Field label="시간(분)" htmlFor="cal-min">
            <TextInput id="cal-min" inputMode="decimal" value={s.min} onChange={(e) => set({ min: decimal(e.target.value) })} />
          </Field>
          <Field label="경사도(%)" htmlFor="cal-inc">
            <TextInput id="cal-inc" inputMode="decimal" value={s.inc} onChange={(e) => set({ inc: decimal(e.target.value) })} />
          </Field>
        </div>
        {calErrs.map((e) => (
          <Notice key={e} kind="error">
            {e}
          </Notice>
        ))}
        {weight == null && <Notice kind="info">체중을 입력하면 위 속도로 달렸을 때의 예상 칼로리가 나와요</Notice>}
        {cal && vals && (
          <>
            <BigStat label="예상 소모 칼로리 (참고용)" value={`약 ${Math.round(cal.kcal)}`} unit="kcal" />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {vals.kmh.toFixed(1)} km/h로 {formatDistance(cal.km, 2)}km {cal.walking ? '걷기' : '달리기'} 기준, ACSM 공식 추정치예요. 개인차가 크고, 손잡이를 잡으면 실제보다 높게 나와요.
            </p>
          </>
        )}
      </Card>

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">트레드밀 모드</h2>
          <Segmented
            ariaLabel="트레드밀 표 보기"
            size="sm"
            value={s.tm ? 'on' : 'off'}
            onChange={(v) => set({ tm: v === 'on' ? '1' : '' })}
            options={[
              { value: 'off', label: '숨기기' },
              { value: 'on', label: '표 보기' },
            ]}
          />
        </div>
        {s.tm && (
          <>
            <p className="text-sm text-slate-600 dark:text-slate-300">8.0~20.0 km/h를 0.1 단위로 보여줘요. 현재 속도에 해당하는 줄은 강조(굵게)돼요. 이 표에는 경사 보정을 넣지 않았어요.</p>
            <div className="max-h-[60vh] overflow-y-auto">
              <DataTable
                caption="트레드밀 속도 페이스 표"
                rows={TABLE}
                highlight={(r) => nearest != null && Math.abs(r.kmh - nearest) < 1e-9}
                columns={[
                  { key: 'k', header: 'km/h', render: (r) => r.kmh.toFixed(1) },
                  { key: 'pk', header: '/km', align: 'right', render: (r) => formatPaceValue(r.minkm) },
                  { key: 'pm', header: '/mile', align: 'right', render: (r) => formatPaceValue(r.minmile) },
                  { key: 'mph', header: 'mph', align: 'right', render: (r) => r.mph.toFixed(1) },
                ]}
              />
            </div>
          </>
        )}
      </Card>
    </div>
  )
}

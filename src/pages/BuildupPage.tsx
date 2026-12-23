import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DistanceSelect } from '../components/DistanceSelect'
import { LabeledPace, PaceInput } from '../components/PaceInput'
import { BigStat, ResultCard } from '../components/ResultCard'
import { TimeInput } from '../components/TimeInput'
import { Button, Card, DataTable, Field, Notice, PageTitle, Segmented, Select, TextInput, cx } from '../components/ui'
import { decodeDistance, encodeDistance } from '../lib/distance'
import { formatDistance, formatPace, formatPaceValue, formatTime } from '../lib/format'
import { kmToUnit, paceToUnit, unitLabel } from '../lib/units'
import { checkDistance, checkTime } from '../lib/validation'
import { navigate, usePageParams } from '../state/router'
import { useSettings } from '../state/settings'
import { num, str } from './helpers'
import { BUILDUP_DEFAULTS, parseBuildup } from './buildupParams'

/** 고른 방식 바로 아래에 보여주는 한 줄 설명 */
const METHOD_DESC: Record<string, string> = {
  step: '구간마다 정한 초만큼 일정하게 빨라져요.',
  linear: '시작과 마무리 페이스를 정하면 그 사이를 고르게 빨라져요.',
  negative: '전반과 후반으로 나눠, 후반을 전반보다 빠르게 달려요.',
  positive: '후반이 전반보다 느려져요. 권장 전략은 아니고, 후반 저하를 예상한 계획용이에요.',
}

export default function BuildupPage() {
  const [s, set] = usePageParams('/buildup', BUILDUP_DEFAULTS)
  const { unit } = useSettings().settings
  const ul = unitLabel(unit)
  const pl = unit === 'km' ? '/km' : '/mi'
  const dist = decodeDistance(s.d)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const { km, target, result: r } = useMemo(() => parseBuildup(s, unit), [JSON.stringify(s), unit])

  const errs = [checkDistance(km).error, checkTime(target).error].filter(Boolean) as string[]
  if (s.sb === 'count' && !((num(s.sc) ?? 0) >= 1)) errs.push('구간 수는 1 이상이어야 합니다')
  if (s.sb === 'length' && !((num(s.sl) ?? 0) > 0)) errs.push('구간 길이는 0보다 커야 합니다')
  if (s.meth === 'linear' && (!num(s.sp) || !num(s.ep))) errs.push('시작·마무리 페이스를 입력하세요')
  if ((s.meth === 'negative' && (num(s.np) ?? 0) >= 100) || (s.meth === 'positive' && (num(s.pp) ?? 0) >= 100))
    errs.push('전반·후반 페이스 차이는 100%보다 작아야 합니다')

  const chartData = useMemo(() => {
    if (!r || !r.segments.length) return null
    const paces = r.segments.map((x) => paceToUnit(x.pace, unit))
    const max = Math.max(...paces)
    const min = Math.min(...paces)
    const range = Math.max(max - min, 1)
    const tickStep = range <= 20 ? 5 : range <= 60 ? 10 : range <= 150 ? 30 : 60
    const base = Math.ceil((max + tickStep) / tickStep) * tickStep
    const top = Math.floor((min - tickStep * 0.5) / tickStep) * tickStep
    const ticks: number[] = []
    for (let p = base; p >= top; p -= tickStep) ticks.push(base - p)
    // 막대 높이 = base − 페이스 → 빠를수록 막대가 높다(위로)
    return {
      base,
      ticks,
      top: base - top,
      data: r.segments.map((x, i) => ({ name: `${x.index}`, v: base - paces[i], pace: paces[i] })),
    }
  }, [r, unit])

  const distLabel = km ? `${formatDistance(kmToUnit(km, unit))}${ul}` : ''
  const copy =
    r && r.segments.length
      ? `빌드업 ${distLabel} 목표 ${formatTime(r.totalSec)}\n` +
        r.segments
          .map(
            (x) =>
              `${x.index}. ${formatDistance(kmToUnit(x.fromKm, unit), 2)}~${formatDistance(kmToUnit(x.toKm, unit), 2)}${ul} ${formatPace(x.pace, unit)} (${formatTime(x.sec)}, 누적 ${formatTime(x.cumSec)})`,
          )
          .join('\n')
      : null

  return (
    <div className="space-y-2 sm:space-y-3">
      <PageTitle compact title="빌드업 계산기" />
      {/* 휴대폰 첫 화면에 입력과 결과가 함께 보이도록 입력을 한 카드에 촘촘히 모은다 */}
      <Card className="space-y-2 p-3! sm:px-4!">
        <DistanceSelect label="총 거리" compact value={dist} onChange={(v) => set({ d: encodeDistance(v) })} />
        <Segmented
          ariaLabel="목표 입력 방식"
          oneLine
          size="sm"
          value={s.tm}
          onChange={(v) => {
            if (v === s.tm) return
            if (v === 'pace' && km && target) set({ tm: v, p: str(target / km) })
            else if (v === 'time' && target) set({ tm: v, t: str(target, 1) })
            else set({ tm: v })
          }}
          options={[
            { value: 'time', label: '목표 완주시간' },
            { value: 'pace', label: '목표 평균 페이스' },
          ]}
        />
        {s.tm === 'time' ? (
          <TimeInput label="목표 완주시간" hideLabel value={num(s.t)} onChange={(v) => set({ t: str(v, 1) })} />
        ) : (
          <PaceInput label="목표 평균 페이스" hideLabel value={num(s.p)} onChange={(v) => set({ p: str(v) })} />
        )}
        <Segmented
          ariaLabel="빌드업 방식"
          oneLine
          size="sm"
          value={s.meth}
          onChange={(v) => set({ meth: v })}
          options={[
            { value: 'step', label: '단계형' },
            { value: 'linear', label: '선형형' },
            { value: 'negative', label: '네거티브' },
            { value: 'positive', label: '포지티브' },
          ]}
        />
        <p aria-live="polite" className="text-xs text-slate-600 dark:text-slate-300">
          {METHOD_DESC[s.meth] ?? METHOD_DESC.step}
        </p>
        <div className={cx('grid gap-2', s.meth === 'linear' ? 'grid-cols-2' : 'grid-cols-3')}>
          <Field label="구간 기준" htmlFor="sb">
            <Select
              id="sb"
              value={s.sb}
              onChange={(v) => set({ sb: v })}
              options={[
                { value: 'count', label: '개수' },
                { value: 'length', label: '길이' },
              ]}
            />
          </Field>
          {s.sb === 'count' ? (
            <Field label="구간 수" htmlFor="sc">
              <TextInput id="sc" className="px-2.5!" inputMode="numeric" value={s.sc} onChange={(e) => set({ sc: e.target.value.replace(/[^0-9]/g, '') })} />
            </Field>
          ) : (
            <Field label={`구간 길이(${ul})`} htmlFor="sl">
              <TextInput id="sl" className="px-2.5!" inputMode="decimal" value={s.sl} onChange={(e) => set({ sl: e.target.value.replace(/[^0-9.]/g, '') })} />
            </Field>
          )}
          {s.meth === 'step' && (
            <Field label={`빨라짐(초${pl})`} htmlFor="ns">
              <TextInput id="ns" className="px-2.5!" inputMode="decimal" value={s.ns} onChange={(e) => set({ ns: e.target.value.replace(/[^0-9.]/g, '') })} />
            </Field>
          )}
          {s.meth === 'negative' && (
            <Field label="후반 단축(%)" htmlFor="np">
              <TextInput id="np" className="px-2.5!" inputMode="decimal" value={s.np} onChange={(e) => set({ np: e.target.value.replace(/[^0-9.]/g, '') })} />
            </Field>
          )}
          {s.meth === 'positive' && (
            <Field label="후반 저하(%)" htmlFor="pp">
              <TextInput id="pp" className="px-2.5!" inputMode="decimal" value={s.pp} onChange={(e) => set({ pp: e.target.value.replace(/[^0-9.]/g, '') })} />
            </Field>
          )}
        </div>
        {s.meth === 'linear' && (
          <>
            <LabeledPace label="시작 페이스" value={num(s.sp)} onChange={(v) => set({ sp: str(v) })} />
            <LabeledPace label="마무리 페이스" value={num(s.ep)} onChange={(v) => set({ ep: str(v) })} />
          </>
        )}
      </Card>

      {errs.map((e) => (
        <Notice key={e} kind="error">
          {e}
        </Notice>
      ))}
      {errs.length === 0 && r?.warnings.map((w) => <Notice key={w} kind="warning">{w}</Notice>)}

      {errs.length === 0 && r && r.segments.length > 0 && (
        <>
          <ResultCard title={`빌드업 · ${distLabel}`} copy={copy} favoriteName={`빌드업 ${distLabel} ${formatTime(r.totalSec)}`} className="pt-3!">
            <div className="grid grid-cols-[1.5fr_1fr_1fr] gap-2 sm:grid-cols-3 sm:gap-3">
              <BigStat compact label="완주시간" value={formatTime(r.totalSec)} />
              <BigStat compact label={`시작(${pl})`} value={formatPace(r.segments[0].pace, unit, false)} />
              <BigStat compact label={`마무리(${pl})`} value={formatPace(r.segments[r.segments.length - 1].pace, unit, false)} />
            </div>
          </ResultCard>

          <Button onClick={() => navigate('/band', { src: 'buildup', ...s })}>🎗️ 이 계획으로 페이스 밴드 출력</Button>

          {chartData && (
            <Card>
              <h2 className="mb-2 text-lg font-bold">구간별 페이스</h2>
              <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">막대가 높을수록 빠른 페이스예요. 막대 위 숫자가 페이스입니다.</p>
              <div className="h-48 w-full sm:h-64" role="img" aria-label="구간별 페이스 막대 그래프">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData.data} margin={{ top: 24, right: 8, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.3} />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} label={{ value: '구간', position: 'insideBottomRight', offset: -2, fontSize: 11, fill: '#64748b' }} />
                    <YAxis
                      width={48}
                      domain={[0, chartData.top]}
                      ticks={chartData.ticks}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      tickFormatter={(v: number) => formatPaceValue(chartData.base - v)}
                    />
                    <Tooltip
                      formatter={(_v, _n, item) => [`${formatPaceValue((item.payload as { pace: number }).pace)} ${pl}`, '페이스']}
                      labelFormatter={(l) => `${l}구간`}
                    />
                    <Bar dataKey="v" fill="#f97316" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                      {chartData.data.length <= 15 && (
                        <LabelList dataKey="pace" position="top" formatter={(v) => formatPaceValue(Number(v))} style={{ fontSize: 11, fill: '#64748b' }} />
                      )}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          <Card className="space-y-2">
            <h2 className="text-lg font-bold">구간표</h2>
            <DataTable
              caption="빌드업 구간표"
              rows={r.segments}
              columns={[
                { key: 'i', header: '#', render: (x) => x.index },
                {
                  key: 'range',
                  header: `거리(${ul})`,
                  render: (x) => `${formatDistance(kmToUnit(x.fromKm, unit), 2)}~${formatDistance(kmToUnit(x.toKm, unit), 2)}`,
                },
                { key: 'p', header: '페이스', align: 'right', render: (x) => <b>{formatPace(x.pace, unit, false)}</b> },
                { key: 's', header: '구간', align: 'right', render: (x) => formatTime(x.sec) },
                { key: 'c', header: '누적', align: 'right', render: (x) => formatTime(x.cumSec) },
              ]}
            />
          </Card>
        </>
      )}
    </div>
  )
}

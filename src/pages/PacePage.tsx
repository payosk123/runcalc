import { useMemo } from 'react'
import { DistanceSelect } from '../components/DistanceSelect'
import { PaceInput } from '../components/PaceInput'
import { BigStat, ResultCard } from '../components/ResultCard'
import { TimeInput } from '../components/TimeInput'
import { Button, Card, DataTable, Notice, PageTitle, Segmented } from '../components/ui'
import { decodeDistance, distanceToKm, encodeDistance } from '../lib/distance'
import { formatDistance, formatPace, formatSpeed, formatTime } from '../lib/format'
import { evenSplits, paceFromTime, paceToSpeedKmh, timeFromPace } from '../lib/pace'
import { kmToUnit, paceToUnit, unitLabel } from '../lib/units'
import { checkDistance, checkPace, checkTime, mergeChecks } from '../lib/validation'
import { navigate, usePageParams } from '../state/router'
import { useSettings } from '../state/settings'
import { num, str } from './helpers'

const DEFAULTS = { d: 'half', m: 'time', t: '6300', p: '', sv: '1' }

export default function PacePage() {
  const [s, set] = usePageParams('/pace', DEFAULTS)
  const { unit } = useSettings().settings
  const dist = decodeDistance(s.d)
  const km = distanceToKm(dist)
  const mode = s.m === 'pace' ? 'pace' : 'time'
  const timeIn = num(s.t)
  const paceIn = num(s.p)

  const result = useMemo(() => {
    if (km == null) return null
    if (mode === 'time') {
      if (!timeIn || timeIn <= 0) return null
      return { time: timeIn, pace: paceFromTime(km, timeIn) }
    }
    if (!paceIn || paceIn <= 0) return null
    return { time: timeFromPace(km, paceIn), pace: paceIn }
  }, [km, mode, timeIn, paceIn])

  const check = mergeChecks(
    checkDistance(km),
    mode === 'time' ? checkTime(timeIn) : checkPace(paceIn),
    result ? checkPace(result.pace) : {},
  )

  const ul = unitLabel(unit)
  // 스플릿 간격: 1 / 5 / 10 (거리보다 짧은 간격만 고를 수 있음)
  const distInUnit = km != null ? kmToUnit(km, unit) : 0
  const stepOptions = [1, 5, 10].filter((n) => n === 1 || distInUnit > n)
  const wanted = Number(s.sv)
  const step = stepOptions.includes(wanted) ? wanted : 1
  const splits = result && km ? evenSplits(distInUnit, paceToUnit(result.pace, unit), step) : []
  const distLabel = km != null ? `${formatDistance(kmToUnit(km, unit))} ${ul}` : ''

  const copy = result
    ? `${distLabel} · 완주 ${formatTime(result.time)} · 페이스 ${formatPace(result.pace, unit)} · ${formatSpeed(paceToSpeedKmh(result.pace), unit)}`
    : null

  // 모드를 바꿀 때 현재 결과를 반대편 입력으로 옮겨서 값이 이어지게
  const switchMode = (m: string) => {
    if (m === mode) return
    if (result) set({ m, t: str(result.time, 1), p: str(result.pace, 3) })
    else set({ m })
  }

  return (
    <div className="space-y-4">
      <PageTitle title="페이스 계산기" desc="목표 시간으로 페이스를, 또는 페이스로 완주시간을 계산해요" />
      <Card className="space-y-4">
        <DistanceSelect value={dist} onChange={(v) => set({ d: encodeDistance(v) })} />
        <div className="space-y-1.5">
          <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">계산 방식</div>
          <Segmented
            ariaLabel="계산 방식"
            value={mode}
            onChange={switchMode}
            options={[
              { value: 'time', label: '목표 시간 → 페이스' },
              { value: 'pace', label: '목표 페이스 → 완주시간' },
            ]}
          />
        </div>
        {mode === 'time' ? (
          <TimeInput label="목표 시간" value={timeIn} onChange={(v) => set({ t: str(v, 1) })} />
        ) : (
          <PaceInput label="목표 페이스" value={paceIn} onChange={(v) => set({ p: str(v, 3) })} showWarning={false} />
        )}
      </Card>

      {check.error && <Notice kind="error">{check.error}</Notice>}
      {!check.error && check.warning && <Notice kind="warning">{check.warning}</Notice>}

      {result && (
        <>
          <ResultCard title={`결과 · ${distLabel}`} copy={copy} favoriteName={`페이스 ${distLabel} ${formatTime(result.time)}`}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <BigStat label="평균 페이스" value={formatPace(result.pace, unit, false)} unit={unit === 'km' ? '/km' : '/mi'} />
              <BigStat label="완주시간" value={formatTime(result.time)} />
              <BigStat label="평균 속도" value={formatSpeed(paceToSpeedKmh(result.pace), unit, false)} unit={unit === 'km' ? 'km/h' : 'mph'} />
            </div>
          </ResultCard>

          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => navigate('/buildup', { d: s.d, t: str(result.time, 1) })}>
              📈 이 결과로 빌드업 계획 만들기
            </Button>
            <Button onClick={() => navigate('/band', { src: 'pace', d: s.d, t: str(result.time, 1) })}>🎗️ 페이스 밴드 출력</Button>
          </div>

          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">스플릿 (누적 시간)</h2>
              {stepOptions.length > 1 && (
                <Segmented
                  ariaLabel="스플릿 간격"
                  size="sm"
                  value={String(step)}
                  onChange={(v) => set({ sv: v })}
                  options={stepOptions.map((n) => ({ value: String(n), label: `${n}${ul}` }))}
                />
              )}
            </div>
            <DataTable
              caption="스플릿 표"
              rows={splits}
              highlight={(r) => r.length < step - 1e-9}
              columns={[
                { key: 'at', header: `지점 (${ul})`, render: (r) => formatDistance(r.at) },
                { key: 'split', header: '구간 시간', align: 'right', render: (r) => formatTime(r.splitSec) },
                { key: 'cum', header: '누적', align: 'right', render: (r) => <b>{formatTime(r.cumulativeSec)}</b> },
              ]}
            />
            {splits.length > 0 && splits[splits.length - 1].length < step - 1e-9 && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                마지막 줄(강조)은 자투리 구간 {formatDistance(splits[splits.length - 1].length)}
                {ul}이에요.
              </p>
            )}
          </Card>
        </>
      )}
    </div>
  )
}

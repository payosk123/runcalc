import { useMemo } from 'react'
import { PaceInput } from '../components/PaceInput'
import { BigStat, ResultCard } from '../components/ResultCard'
import { TimeInput } from '../components/TimeInput'
import { Button, Card, DataTable, Field, Notice, PageTitle, Segmented, Select, TextInput } from '../components/ui'
import { formatDistance, formatLap, formatPace, formatTime } from '../lib/format'
import { calcInterval, INTERVAL_PRESETS_M, type Rest } from '../lib/interval'
import { laneLapMeters } from '../lib/track'
import { WALK_PACE } from '../lib/vdot'
import { kmToUnit, unitLabel, unitToKm } from '../lib/units'
import { checkPace } from '../lib/validation'
import { navigate, usePageParams } from '../state/router'
import { useSettings } from '../state/settings'
import { num, str } from './helpers'

const DEFAULTS = {
  rm: '400',
  rc: '',
  mode: 'pace',
  p: '240',
  rt: '',
  n: '10',
  rest: 'jog',
  rs: '60',
  jm: '200',
  jp: '420',
  wu: '',
  cd: '',
  ep: '390',
  lane: '',
}

export default function IntervalPage() {
  const [raw, set] = usePageParams('/interval', DEFAULTS)
  // 버튼에 없는 거리(예전 즐겨찾기·공유 링크의 600m 등)는 직접입력으로 보여준다
  const s = raw.rm === 'custom' || INTERVAL_PRESETS_M.some((m) => String(m) === raw.rm) ? raw : { ...raw, rm: 'custom', rc: raw.rm }
  const { unit } = useSettings().settings
  const ul = unitLabel(unit)
  const repMeters = s.rm === 'custom' ? num(s.rc) : num(s.rm)
  const reps = num(s.n)
  const repsOk = reps != null && reps >= 1 && Number.isInteger(reps)
  const lane = num(s.lane)
  const wuKm = num(s.wu) != null ? unitToKm(num(s.wu)!, unit) : 0
  const cdKm = num(s.cd) != null ? unitToKm(num(s.cd)!, unit) : 0

  const rest: Rest =
    s.rest === 'jog' ? { type: 'jog', meters: num(s.jm) ?? 0, paceSecPerKm: num(s.jp) ?? 0 } : { type: 'time', sec: num(s.rs) ?? 0 }

  const r = useMemo(
    () =>
      repMeters
        ? calcInterval({
            repMeters,
            // 횟수를 고치는 동안에도 1회 기준 결과가 사라져 화면이 밀리지 않게 한다
            reps: repsOk ? reps : 1,
            paceSecPerKm: s.mode === 'pace' ? (num(s.p) ?? undefined) : undefined,
            repSec: s.mode === 'time' ? (num(s.rt) ?? undefined) : undefined,
            rest,
            warmupKm: wuKm,
            cooldownKm: cdKm,
            easyPaceSecPerKm: num(s.ep) ?? undefined,
            lane: lane ?? undefined,
          })
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(s), unit],
  )

  const distanceOk = repMeters != null && repMeters > 0
  const warn = r ? checkPace(r.paceSecPerKm).warning : undefined
  // 훈련존 추천과 같은 기준: 200m를 8:00/km보다 느리게 가면 걷기
  const restMove = num(s.jm) === 200 && (num(s.jp) ?? 0) > WALK_PACE ? '걷기' : '조깅'
  const hasLane = lane != null && lane > 1

  const copy = r && repsOk
    ? `${repMeters}m × ${reps}회 · 1회 ${formatLap(r.repSec)} (${formatPace(r.paceSecPerKm, unit)}) · 휴식 ${formatLap(r.restSecEach)} · 400m ${formatLap(r.pass400)} · 총 ${formatTime(r.totalSec)} / ${formatDistance(kmToUnit(r.totalMeters / 1000, unit), 2)}${ul}`
    : null

  return (
    <div className="space-y-3">
      <div className="max-sm:sr-only">
        <PageTitle title="인터벌 계산기" />
      </div>
      {/* 휴대폰 첫 화면에 입력과 결과가 함께 보이도록 입력을 한 카드에 촘촘히 모은다 */}
      <Card className="space-y-2 px-3! pb-0! pt-3! sm:px-4!">
        <Segmented
          ariaLabel="인터벌 거리"
          oneLine
          size="sm"
          value={s.rm}
          onChange={(v) => set({ rm: v })}
          options={[...INTERVAL_PRESETS_M.map((m) => ({ value: String(m), label: `${m}m` })), { value: 'custom', label: '직접입력' }]}
        />
        {s.rm === 'custom' && (
          <TextInput
            aria-label="인터벌 거리 직접입력 (m)"
            inputMode="numeric"
            placeholder="미터 (예: 300)"
            value={s.rc}
            invalid={s.rc !== '' && !(num(s.rc)! > 0)}
            onChange={(e) => set({ rm: 'custom', rc: e.target.value.replace(/[^0-9.]/g, '') })}
          />
        )}
        {!distanceOk && <Notice kind="error">인터벌 거리를 0보다 크게 입력하세요</Notice>}

        <div className="flex gap-1.5">
          <div className="min-w-0 max-sm:flex-1 max-sm:[&_button]:text-xs max-[380px]:[&_button]:text-[11px]">
            <Segmented
              ariaLabel="기준 모드"
              oneLine
              size="sm"
              value={s.mode}
              onChange={(v) => {
                if (r && v !== s.mode) set({ mode: v, p: str(r.paceSecPerKm), rt: str(r.repSec, 1) })
                else set({ mode: v })
              }}
              options={[
                { value: 'pace', label: '목표 페이스' },
                { value: 'time', label: '1회 목표 시간' },
              ]}
            />
          </div>
          <Button
            className="ml-auto shrink-0 border-orange-400! px-1.5! text-xs whitespace-nowrap max-[380px]:text-[11px] sm:px-2.5! sm:text-sm"
            onClick={() => navigate('/vdot')}
          >
            <span aria-hidden className="max-[380px]:hidden">
              🎯
            </span>
            인터벌 페이스 추천받기
          </Button>
        </div>
        {s.mode === 'pace' ? (
          <PaceInput label="목표 페이스" hideLabel showWarning={false} value={num(s.p)} onChange={(v) => set({ p: str(v) })} />
        ) : (
          <TimeInput short label="1회 목표 시간" hideLabel value={num(s.rt)} onChange={(v) => set({ rt: str(v, 1) })} />
        )}
        {warn && <Notice kind="warning">{warn}</Notice>}

        <div className="grid grid-cols-4 gap-2">
          <Field label="반복(회)" htmlFor="reps">
            <TextInput
              id="reps"
              className="px-2.5!"
              inputMode="numeric"
              value={s.n}
              invalid={!repsOk}
              onChange={(e) => set({ n: e.target.value.replace(/[^0-9]/g, '') })}
            />
          </Field>
          <Field label="휴식 방식" htmlFor="rest">
            <Select
              id="rest"
              value={s.rest}
              onChange={(v) => set({ rest: v })}
              options={[
                { value: 'time', label: '시간' },
                { value: 'jog', label: '조깅' },
              ]}
            />
          </Field>
          {s.rest === 'jog' ? (
            <Field label="조깅(m)" htmlFor="jm">
              <TextInput id="jm" className="px-2.5!" inputMode="numeric" value={s.jm} onChange={(e) => set({ jm: e.target.value.replace(/[^0-9]/g, '') })} />
            </Field>
          ) : (
            <Field label="휴식(초)" htmlFor="rs">
              <TextInput id="rs" className="px-2.5!" inputMode="numeric" value={s.rs} onChange={(e) => set({ rs: e.target.value.replace(/[^0-9]/g, '') })} />
            </Field>
          )}
          <Field label="레인" htmlFor="lane">
            <Select
              id="lane"
              value={s.lane || '1'}
              onChange={(v) => set({ lane: v === '1' ? '' : v })}
              options={Array.from({ length: 8 }, (_, i) => ({ value: String(i + 1), label: `${i + 1}` }))}
            />
          </Field>
        </div>
        {!repsOk && <Notice kind="error">반복 횟수는 1 이상의 정수로 입력하세요</Notice>}
        {s.rest === 'jog' && (
          <div className="flex items-center gap-2">
            <span aria-hidden className="shrink-0 text-sm font-semibold text-slate-700 dark:text-slate-200">
              조깅 페이스
            </span>
            <div className="min-w-0 flex-1">
              <PaceInput label="조깅 페이스" hideLabel showWarning={false} value={num(s.jp)} onChange={(v) => set({ jp: str(v) })} />
            </div>
          </div>
        )}
        {hasLane && (
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {lane}레인 한 바퀴 ≈ {formatDistance(laneLapMeters(lane!), 2)}m. 같은 페이스를 유지하는 통과 시간을 함께 보여줘요.
          </div>
        )}

        <details className="border-t border-slate-200 dark:border-slate-700" open={!!(s.wu || s.cd)}>
          <summary className="min-h-9 cursor-pointer content-center text-sm font-semibold text-slate-700 dark:text-slate-200">워밍업 · 쿨다운 (선택)</summary>
          <div className="mt-1 grid gap-3 sm:grid-cols-3">
            <Field label={`워밍업 (${ul})`} htmlFor="wu">
              <TextInput id="wu" inputMode="decimal" value={s.wu} onChange={(e) => set({ wu: e.target.value.replace(/[^0-9.]/g, '') })} />
            </Field>
            <Field label={`쿨다운 (${ul})`} htmlFor="cd">
              <TextInput id="cd" inputMode="decimal" value={s.cd} onChange={(e) => set({ cd: e.target.value.replace(/[^0-9.]/g, '') })} />
            </Field>
            <PaceInput label="워밍업·쿨다운 페이스" value={num(s.ep)} onChange={(v) => set({ ep: str(v) })} />
          </div>
        </details>
      </Card>

      <ResultCard title={!distanceOk ? '계산 결과' : repsOk ? `${repMeters}m × ${reps}회` : `${repMeters}m`} copy={copy} favoriteName={`인터벌 ${repMeters}m×${reps}`} className="pt-3!">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <BigStat
            compact
            label="1회 목표 시간"
            value={r ? formatLap(r.repSec) : '–'}
            sub={r && hasLane ? `${lane}레인: ${formatLap(r.repSec * r.laneFactor)}` : undefined}
          />
          <BigStat compact label="페이스" value={r ? formatPace(r.paceSecPerKm, unit, false) : '–'} unit={unit === 'km' ? '/km' : '/mi'} />
          <BigStat
            compact
            label={r && s.rest === 'jog' && r.restMetersEach > 0 ? `휴식·${formatDistance(r.restMetersEach, 0)}m ${restMove}` : '휴식'}
            value={!r ? '–' : reps !== 1 && r.restSecEach > 0 ? formatLap(r.restSecEach) : '없음'}
          />
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2 rounded-xl bg-slate-100 px-3 py-2 dark:bg-slate-900">
          {[
            ['100m', r?.pass100],
            ['200m', r?.pass200],
            ['400m·1바퀴', r?.pass400],
          ].map(([label, sec]) => (
            <div key={label as string}>
              <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
              <div className="text-2xl font-black tabular-nums">{r ? formatLap(sec as number) : '–'}</div>
              {r && hasLane && (
                <div className="text-xs tabular-nums text-slate-600 dark:text-slate-300">
                  {lane}레인 {formatLap((sec as number) * r.laneFactor)}
                </div>
              )}
            </div>
          ))}
        </div>
      </ResultCard>

      {r && repsOk && (
        <>
          {r.laps.length > 0 && (
            <Card className="space-y-2">
              <h2 className="text-lg font-bold">바퀴별 누적 통과 시간</h2>
              <DataTable
                caption="바퀴별 통과 시간"
                rows={r.laps}
                columns={[
                  { key: 'lap', header: '바퀴', render: (l) => (l.meters % 400 === 0 ? `${l.lap}바퀴` : `${l.lap - 1}바퀴 +${l.meters % 400}m`) },
                  { key: 'm', header: '거리', align: 'right', render: (l) => `${l.meters}m` },
                  { key: 'sec', header: '1레인', align: 'right', render: (l) => <b>{formatLap(l.sec)}</b> },
                  ...(hasLane
                    ? [{ key: 'lane', header: `${lane}레인`, align: 'right' as const, render: (l: (typeof r.laps)[number]) => formatLap(l.laneSec ?? l.sec) }]
                    : []),
                ]}
              />
            </Card>
          )}

          <Card className="space-y-2">
            <h2 className="text-lg font-bold">총 훈련</h2>
            <div className="grid grid-cols-2 gap-3">
              <BigStat label="총 시간" value={formatTime(r.totalSec)} />
              <BigStat label="총 거리" value={formatDistance(kmToUnit(r.totalMeters / 1000, unit), 2)} unit={ul} />
            </div>
            <DataTable
              caption="훈련 구성"
              rows={r.breakdown.filter((b) => b.meters > 0 || b.sec > 0)}
              columns={[
                { key: 'l', header: '구성', render: (b) => b.label },
                { key: 'm', header: '거리', align: 'right', render: (b) => `${formatDistance(kmToUnit(b.meters / 1000, unit), 2)}${ul}` },
                { key: 't', header: '시간', align: 'right', render: (b) => formatTime(b.sec) },
              ]}
            />
            {(wuKm > 0 || cdKm > 0) && !num(s.ep) && <Notice kind="warning">워밍업·쿨다운 페이스를 입력해야 시간이 계산돼요</Notice>}
          </Card>
        </>
      )}
    </div>
  )
}

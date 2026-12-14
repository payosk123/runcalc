import { useMemo, useRef, useState } from 'react'
import { DistanceSelect } from '../components/DistanceSelect'
import { saveNodeAsPng } from '../components/ResultCard'
import { TimeInput } from '../components/TimeInput'
import { Button, Card, Field, Notice, PageTitle, Segmented, TextInput, cx } from '../components/ui'
import { bandRows, evenSegments, type PaceSegment } from '../lib/band'
import { decodeDistance, distanceToKm, encodeDistance } from '../lib/distance'
import { formatDistance, formatPace, formatTime } from '../lib/format'
import { KM_PER_MILE, kmToUnit, unitLabel } from '../lib/units'
import { navigate, usePageParams } from '../state/router'
import { useSettings } from '../state/settings'
import { BUILDUP_DEFAULTS, parseBuildup } from './buildupParams'
import { num, str } from './helpers'

const DEFAULTS = { ...BUILDUP_DEFAULTS, src: 'pace', d: 'full', t: '10800', iv: '1', fs: 'm', name: '', n: '3' }
const FONT_PX: Record<string, number> = { s: 10, m: 12, l: 15 }

export default function BandPage() {
  const [s, set] = usePageParams('/band', DEFAULTS)
  const { unit } = useSettings().settings
  const ul = unitLabel(unit)
  const bandRef = useRef<HTMLDivElement>(null)
  const [msg, setMsg] = useState('')
  const isBuildup = s.src === 'buildup'

  const { segments, totalKm, totalSec, error } = useMemo(() => {
    if (isBuildup) {
      const b = parseBuildup(s, unit)
      if (!b.result || !b.result.segments.length) return { segments: [] as PaceSegment[], totalKm: 0, totalSec: 0, error: '빌드업 계획을 계산할 수 없어요' }
      return {
        segments: b.result.segments.map((x) => ({ fromKm: x.fromKm, toKm: x.toKm, pace: x.pace })),
        totalKm: b.km!,
        totalSec: b.result.totalSec,
        error: '',
      }
    }
    const km = distanceToKm(decodeDistance(s.d))
    const t = num(s.t)
    if (!km || !t) return { segments: [] as PaceSegment[], totalKm: 0, totalSec: 0, error: '거리와 목표 시간을 입력하세요' }
    return { segments: evenSegments(km, t / km), totalKm: km, totalSec: t, error: '' }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(s), unit])

  const stepKm = (s.iv === '5' ? 5 : 1) * (unit === 'mile' ? KM_PER_MILE : 1)
  const rows = bandRows(segments, stepKm)
  const copies = Math.max(1, Math.min(8, num(s.n) ?? 3))
  const fontPx = FONT_PX[s.fs] ?? 12

  const band = (key: number, ref?: React.Ref<HTMLDivElement>) => (
    <div
      key={key}
      ref={ref}
      className="band-strip break-inside-avoid rounded-md border-2 border-dashed border-slate-400 bg-white p-[0.6em] text-black"
      style={{ fontSize: fontPx }}
    >
      <div className="mb-[0.4em] flex flex-wrap items-baseline justify-between gap-x-3 border-b border-slate-300 pb-[0.3em]">
        <span className="text-[1.3em] font-black">{s.name || 'RunCalc 페이스 밴드'}</span>
        <span className="font-semibold tabular-nums">
          {formatDistance(kmToUnit(totalKm, unit))}
          {ul} · 목표 {formatTime(totalSec)} · 평균 {formatPace(totalSec / totalKm, unit)}
          {isBuildup && ' · 빌드업'}
        </span>
      </div>
      <div className="grid gap-[0.25em]" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(5.4em, 1fr))' }}>
        {rows.map((r) => (
          <div key={r.km} className={cx('rounded border border-slate-300 px-[0.3em] py-[0.15em] text-center', r.isFinish && 'border-2 border-black')}>
            <div className="text-[0.85em] text-slate-600">
              {r.isFinish ? '🏁 ' : ''}
              {formatDistance(kmToUnit(r.km, unit), 2)}
            </div>
            <div className="text-[1.25em] font-black tabular-nums leading-tight">{formatTime(r.cumSec)}</div>
            {isBuildup && <div className="text-[0.75em] tabular-nums text-slate-600">{formatPace(r.pace, unit, false)}</div>}
          </div>
        ))}
      </div>
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="print:hidden space-y-4">
        <PageTitle title="대회 페이스 밴드" desc="손목에 감을 스플릿 띠를 만들어 인쇄하거나 이미지로 저장해요" />
        <Card className="space-y-4">
          <div className="space-y-1.5">
            <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">기준</div>
            <Segmented
              ariaLabel="밴드 기준"
              size="sm"
              value={isBuildup ? 'buildup' : 'pace'}
              onChange={(v) => set({ src: v })}
              options={[
                { value: 'pace', label: '균일 페이스 (페이스 계산기)' },
                { value: 'buildup', label: '빌드업 계획' },
              ]}
            />
          </div>
          {isBuildup ? (
            <Notice kind="info">
              빌드업 계산기에서 넘어온 계획을 쓰고 있어요.{' '}
              <button type="button" className="min-h-11 font-bold underline" onClick={() => navigate('/buildup', Object.fromEntries(Object.keys(BUILDUP_DEFAULTS).map((k) => [k, s[k as keyof typeof s]])))}>
                빌드업 계획 수정하기
              </button>
            </Notice>
          ) : (
            <>
              <DistanceSelect value={decodeDistance(s.d)} onChange={(v) => set({ d: encodeDistance(v) })} />
              <TimeInput label="목표 시간" value={num(s.t)} onChange={(v) => set({ t: str(v, 1) })} />
            </>
          )}
          <Field label="대회명" htmlFor="race-name">
            <TextInput id="race-name" value={s.name} maxLength={40} placeholder="예: 2027 서울마라톤" onChange={(e) => set({ name: e.target.value })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">간격</div>
              <Segmented
                ariaLabel="간격"
                size="sm"
                value={s.iv === '5' ? '5' : '1'}
                onChange={(v) => set({ iv: v })}
                options={[
                  { value: '1', label: `1${ul}` },
                  { value: '5', label: `5${ul}` },
                ]}
              />
            </div>
            <div className="space-y-1.5">
              <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">글자 크기</div>
              <Segmented
                ariaLabel="글자 크기"
                size="sm"
                value={s.fs in FONT_PX ? s.fs : 'm'}
                onChange={(v) => set({ fs: v })}
                options={[
                  { value: 's', label: '작게' },
                  { value: 'm', label: '보통' },
                  { value: 'l', label: '크게' },
                ]}
              />
            </div>
            <Field label="한 페이지에 넣을 장 수" htmlFor="copies">
              <TextInput id="copies" inputMode="numeric" value={s.n} onChange={(e) => set({ n: e.target.value.replace(/[^0-9]/g, '').slice(0, 1) })} />
            </Field>
          </div>
        </Card>
        {error && <Notice kind="error">{error}</Notice>}
        {!error && (
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => window.print()}>
              🖨️ 인쇄
            </Button>
            <Button
              onClick={async () => {
                if (!bandRef.current) return
                const ok = await saveNodeAsPng(bandRef.current, `paceband-${Date.now()}.png`)
                setMsg(ok ? 'PNG로 저장했어요' : 'PNG 저장에 실패했어요')
                window.setTimeout(() => setMsg(''), 2000)
              }}
            >
              🖼️ PNG 저장
            </Button>
            <span aria-live="polite" className="self-center text-sm text-emerald-700 dark:text-emerald-300">
              {msg}
            </span>
          </div>
        )}
        {!error && <h2 className="text-lg font-bold">미리보기 (인쇄 시 A4 가로에 {copies}장)</h2>}
      </div>
      {!error && (
        <div className="band-sheet space-y-3">
          {band(0, bandRef)}
          <div className="hidden space-y-3 print:block">{Array.from({ length: copies - 1 }, (_, i) => band(i + 1))}</div>
        </div>
      )}
    </div>
  )
}

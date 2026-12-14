import { PaceInput } from '../components/PaceInput'
import { BigStat, ResultCard } from '../components/ResultCard'
import { TimeInput } from '../components/TimeInput'
import { Card, DataTable, Notice, PageTitle, Segmented } from '../components/ui'
import { formatDistance, formatLap, formatPace } from '../lib/format'
import { LANE_EXTRA_M, laneFromLane1LapTime, laneFromPace, MAX_LANE } from '../lib/track'
import { usePageParams } from '../state/router'
import { useSettings } from '../state/settings'
import { num, str } from './helpers'

const DEFAULTS = { lane: '3', m: 'pace', p: '240', lt: '' }

export default function LanePage() {
  const [s, set] = usePageParams('/lane', DEFAULTS)
  const { unit } = useSettings().settings
  const lane = Math.min(MAX_LANE, Math.max(1, num(s.lane) ?? 1))
  const pace = num(s.p)
  const lt = num(s.lt)
  const r = s.m === 'lap' ? (lt ? laneFromLane1LapTime(lane, lt) : null) : pace ? laneFromPace(lane, pace) : null
  const basePace = r ? r.lane1LapSec / 0.4 : null

  const copy = r
    ? `${lane}레인 한 바퀴 ${formatDistance(r.lapMeters, 2)}m · 같은 페이스 랩 ${formatLap(r.lapSec, 1)} (1레인 ${formatLap(r.lane1LapSec, 1)}) · 1레인 환산 ${formatPace(r.lane1EquivalentPace, unit)}`
    : null

  return (
    <div className="space-y-4">
      <PageTitle title="트랙 레인 보정" desc={`n레인 한 바퀴 ≈ 400 + ${LANE_EXTRA_M} × (n − 1) m`} />
      <Card className="space-y-4">
        <div className="space-y-1.5">
          <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">레인</div>
          <Segmented
            ariaLabel="레인"
            size="sm"
            value={String(lane)}
            onChange={(v) => set({ lane: v })}
            options={Array.from({ length: MAX_LANE }, (_, i) => ({ value: String(i + 1), label: `${i + 1}레인` }))}
          />
        </div>
        <div className="space-y-1.5">
          <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">입력 방식</div>
          <Segmented
            ariaLabel="입력 방식"
            size="sm"
            value={s.m === 'lap' ? 'lap' : 'pace'}
            onChange={(v) => {
              if (r && v === 'lap') set({ m: v, lt: str(r.lane1LapSec, 1) })
              else if (r && v === 'pace' && basePace) set({ m: v, p: str(basePace) })
              else set({ m: v })
            }}
            options={[
              { value: 'pace', label: '목표 페이스' },
              { value: 'lap', label: '1레인 기준 랩 타임' },
            ]}
          />
        </div>
        {s.m === 'lap' ? (
          <TimeInput short label="1레인 400m 랩 타임" value={lt} onChange={(v) => set({ lt: str(v, 1) })} />
        ) : (
          <PaceInput label="목표 페이스" value={pace} onChange={(v) => set({ p: str(v) })} />
        )}
      </Card>
      {!r && <Notice kind="info">페이스나 랩 타임을 입력하세요</Notice>}
      {r && (
        <ResultCard title={`${lane}레인`} copy={copy} favoriteName={`${lane}레인 보정`}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <BigStat label="한 바퀴 실제 거리" value={formatDistance(r.lapMeters, 2)} unit="m" />
            <BigStat label="같은 페이스 랩 타임" value={formatLap(r.lapSec, 1)} sub={`1레인이면 ${formatLap(r.lane1LapSec, 1)}`} />
            <BigStat label="1레인 기준 환산 페이스" value={formatPace(r.lane1EquivalentPace, unit, false)} unit={unit === 'km' ? '/km' : '/mi'} sub="이 랩 타임을 400m로 본 페이스" />
          </div>
          {lane > 1 && (
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              1레인 랩 타임({formatLap(r.lane1LapSec, 1)})을 {lane}레인에서 그대로 맞추면 실제로는 {formatPace(r.actualPaceAtLane1LapTime, unit)}로 달리는 셈이에요.
            </p>
          )}
        </ResultCard>
      )}
      {basePace && (
        <Card className="space-y-2">
          <h2 className="text-lg font-bold">레인별 비교 (같은 페이스)</h2>
          <DataTable
            caption="레인별 거리와 랩 타임"
            rows={Array.from({ length: MAX_LANE }, (_, i) => laneFromPace(i + 1, basePace))}
            highlight={(x) => x.lane === lane}
            columns={[
              { key: 'l', header: '레인', render: (x) => `${x.lane}레인` },
              { key: 'm', header: '한 바퀴', align: 'right', render: (x) => `${formatDistance(x.lapMeters, 2)}m` },
              { key: 't', header: '랩 타임', align: 'right', render: (x) => formatLap(x.lapSec, 1) },
              { key: 'd', header: '+차이', align: 'right', render: (x) => `+${(x.lapSec - x.lane1LapSec).toFixed(1)}초` },
            ]}
          />
        </Card>
      )}
    </div>
  )
}

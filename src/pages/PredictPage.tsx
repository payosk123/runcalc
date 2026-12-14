import { DistanceSelect } from '../components/DistanceSelect'
import { BigStat, ResultCard } from '../components/ResultCard'
import { TimeInput } from '../components/TimeInput'
import { Button, Card, DataTable, Notice, PageTitle } from '../components/ui'
import { decodeDistance, distanceToKm, encodeDistance } from '../lib/distance'
import { formatPace, formatTime } from '../lib/format'
import { predictAll } from '../lib/riegel'
import { DISTANCE_LABELS, DISTANCES, type DistanceKey } from '../lib/units'
import { navigate, usePageParams } from '../state/router'
import { useSettings } from '../state/settings'
import { useProfileDefaults } from '../state/profile'
import { num, str } from './helpers'

const DEFAULTS = { d1: '10k', t1: '', two: '', d2: 'half', t2: '' }
const TARGETS: DistanceKey[] = ['5k', '10k', 'half', 'full']

export default function PredictPage() {
  const [s, set] = usePageParams('/predict', DEFAULTS)
  useProfileDefaults(s, set, (p) => (p.raceDist && p.raceTime ? { d1: p.raceDist, t1: p.raceTime } : null), 't1')
  const { settings } = useSettings()
  const { unit, riegelK } = settings
  const d1 = decodeDistance(s.d1)
  const d2 = decodeDistance(s.d2, { preset: 'half', custom: '', customUnit: 'km' })
  const km1 = distanceToKm(d1)
  const km2 = distanceToKm(d2)
  const t1 = num(s.t1)
  const t2 = num(s.t2)

  const records = [] as { distanceKm: number; timeSec: number }[]
  if (km1 && t1) records.push({ distanceKm: km1, timeSec: t1 })
  if (s.two && km2 && t2) records.push({ distanceKm: km2, timeSec: t2 })
  const r = predictAll(records, TARGETS.map((k) => DISTANCES[k]), riegelK)

  const copy = r
    ? `기록 예측 (k=${r.k.toFixed(3)})\n` +
      r.predictions.map((p, i) => `${DISTANCE_LABELS[TARGETS[i]]} ${formatTime(p.timeSec)} (${formatPace(p.paceSecPerKm, unit)})`).join('\n')
    : null

  return (
    <div className="space-y-4">
      <PageTitle title="기록 예측기" desc="최근 기록으로 다른 거리 기록을 예측해요 (Riegel 공식)" />
      <Card className="space-y-4">
        <h2 className="font-bold">최근 기록</h2>
        <DistanceSelect value={d1} onChange={(v) => set({ d1: encodeDistance(v) })} />
        <TimeInput label="기록" value={t1} onChange={(v) => set({ t1: str(v, 1) })} />
        {!s.two ? (
          <Button onClick={() => set({ two: '1' })}>＋ 두 번째 기록 추가 (개인화)</Button>
        ) : (
          <div className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">두 번째 기록</h2>
              <Button variant="ghost" onClick={() => set({ two: '', t2: '' })}>
                ✕ 빼기
              </Button>
            </div>
            <DistanceSelect value={d2} onChange={(v) => set({ d2: encodeDistance(v) })} />
            <TimeInput label="기록" value={t2} onChange={(v) => set({ t2: str(v, 1) })} />
          </div>
        )}
      </Card>

      {!r && <Notice kind="info">기록을 입력하면 예측이 바로 나와요</Notice>}
      {r?.warning && <Notice kind="warning">{r.warning}</Notice>}

      {r && (
        <ResultCard title="예상 기록" copy={copy} favoriteName="기록 예측">
          <p className="mb-2 text-sm text-slate-600 dark:text-slate-300">
            지수 k = <b>{r.k.toFixed(3)}</b> {r.personalized ? '(두 기록으로 개인화)' : '(설정값)'}
          </p>
          <div className="grid grid-cols-2 gap-3">
            {r.predictions.map((p, i) => (
              <BigStat key={TARGETS[i]} label={DISTANCE_LABELS[TARGETS[i]]} value={formatTime(p.timeSec)} sub={formatPace(p.paceSecPerKm, unit)} />
            ))}
          </div>
          <div className="mt-3">
            <DataTable
              caption="예상 기록표"
              rows={r.predictions}
              columns={[
                { key: 'd', header: '거리', render: (_p, i) => DISTANCE_LABELS[TARGETS[i]] },
                { key: 't', header: '예상 기록', align: 'right', render: (p) => <b>{formatTime(p.timeSec)}</b> },
                { key: 'p', header: '예상 페이스', align: 'right', render: (p) => formatPace(p.paceSecPerKm, unit) },
                {
                  key: 'go',
                  header: '',
                  align: 'right',
                  render: (p, i) => (
                    <Button variant="ghost" aria-label={`${DISTANCE_LABELS[TARGETS[i]]} 예상 기록으로 페이스 계산`} onClick={() => navigate('/pace', { d: TARGETS[i], t: str(p.timeSec, 1) })}>
                      →
                    </Button>
                  ),
                },
              ]}
            />
          </div>
        </ResultCard>
      )}
      <Notice kind="info">추정치이며, 훈련 상태와 코스 조건에 따라 달라질 수 있어요. 지수 k는 설정에서 1.03~1.10 사이로 바꿀 수 있어요.</Notice>
    </div>
  )
}

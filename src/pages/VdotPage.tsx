import { DistanceSelect } from '../components/DistanceSelect'
import { BigStat, ResultCard } from '../components/ResultCard'
import { TimeInput } from '../components/TimeInput'
import { Button, Card, DataTable, Notice, PageTitle } from '../components/ui'
import { decodeDistance, distanceToKm, encodeDistance } from '../lib/distance'
import { formatLap, formatPace } from '../lib/format'
import { calcVdot, intervalSuggestions, trainingPaces, WALK_PACE, ZONE_INFO, type ZoneKey } from '../lib/vdot'
import { navigate, usePageParams } from '../state/router'
import { useSettings } from '../state/settings'
import { useProfileDefaults } from '../state/profile'
import { num, str } from './helpers'

const DEFAULTS = { d: '10k', t: '' }
/** 훈련 목적별로 넣기 좋은 대회 기록 (공식 규칙이 아닌 권장) */
const RECORD_GUIDE = [
  { goal: '인터벌(I)·반복(R)', record: '5K·10K' },
  { goal: '역치(T)', record: '10K·하프' },
  { goal: '마라톤 페이스(M)', record: '최근 하프·풀' },
]
const ZONES: ZoneKey[] = ['E', 'M', 'T', 'I', 'R']

export default function VdotPage() {
  const [s, set] = usePageParams('/vdot', DEFAULTS)
  useProfileDefaults(s, set, (p) => (p.raceDist && p.raceTime ? { d: p.raceDist, t: p.raceTime } : null), 't')
  const { unit } = useSettings().settings
  const dist = decodeDistance(s.d)
  const km = distanceToKm(dist)
  const t = num(s.t)
  const vdot = km && t ? calcVdot(km, t) : NaN
  const tp = trainingPaces(vdot)
  const outOfRange = km && t && !tp
  const sugg = intervalSuggestions(tp)

  const paceText = (z: ZoneKey) =>
    !tp ? '' : z === 'E' ? `${formatPace(tp.E[0], unit, false)}~${formatPace(tp.E[1], unit)}` : formatPace(tp[z], unit)

  const copy = tp ? `VDOT ${vdot.toFixed(1)}\n` + ZONES.map((z) => `${z}: ${paceText(z)}`).join('\n') : null

  return (
    <div className="space-y-4">
      <PageTitle title="훈련 페이스 존 (VDOT)" desc="대회 기록 하나로 잭 다니엘스 훈련 페이스를 구해요" />
      <Card className="space-y-4">
        <DistanceSelect label="대회 거리" value={dist} onChange={(v) => set({ d: encodeDistance(v) })} />
        <TimeInput label="대회 기록" value={t} onChange={(v) => set({ t: str(v, 1) })} />
      </Card>
      {!t && <Notice kind="info">최근 대회 기록을 입력하면 VDOT와 훈련 페이스가 나와요 (최근 3~6개월 중 가장 좋은 기록 권장)</Notice>}
      {outOfRange && <Notice kind="warning">VDOT가 계산 범위(15~90)를 벗어났어요. 기록을 확인해 주세요.</Notice>}
      {tp && (
        <ResultCard title="VDOT · 훈련 페이스" copy={copy} favoriteName={`VDOT ${vdot.toFixed(1)}`}>
          <BigStat label="VDOT" value={vdot.toFixed(1)} />
          <ul className="mt-3 space-y-2">
            {ZONES.map((z) => (
              <li key={z} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold">{ZONE_INFO[z].name}</div>
                    <div className="text-2xl font-black tabular-nums">{paceText(z)}</div>
                  </div>
                  <Button
                    data-no-capture="true"
                    onClick={() => navigate('/interval', { mode: 'pace', p: str(z === 'E' ? tp.E[0] : tp[z]) })}
                  >
                    🔁 인터벌 계산기로 보내기
                  </Button>
                </div>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{ZONE_INFO[z].desc}</p>
              </li>
            ))}
          </ul>
        </ResultCard>
      )}
      {sugg.length > 0 && (
        <Card className="space-y-3">
          <div>
            <h2 className="text-lg font-bold">🔁 추천 인터벌</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              이 기록이면 이 정도 페이스로 인터벌을 하면 좋아요. 버튼을 누르면 인터벌 계산기에 그대로 채워져요.
            </p>
          </div>
          <ul className="space-y-2">
            {sugg.map((g) => (
              <li key={g.meters} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold">
                      {g.meters}m × {g.reps[0]}~{g.reps[1]}회{' '}
                      <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                        (인터벌 {g.zone} 페이스)
                      </span>
                    </div>
                    <div className="text-2xl font-black tabular-nums">1회 {formatLap(g.repSec)}</div>
                    <div className="text-sm text-slate-600 dark:text-slate-300">
                      페이스 {formatPace(g.pace, unit)} · 휴식 {formatLap(g.restSec)}
                    </div>
                    {g.jogs.map((j) => (
                      <div key={j.meters} className="text-sm text-slate-600 dark:text-slate-300">
                        휴식 {j.meters}m {j.walk ? '걷기' : `조깅 ${formatPace(j.pace, unit)}`}
                      </div>
                    ))}
                  </div>
                  <Button
                    variant="primary"
                    onClick={() =>
                      navigate('/interval', {
                        rm: String(g.meters),
                        mode: 'pace',
                        p: str(g.pace),
                        n: String(g.reps[0]),
                        // 휴식 거리를 추천 휴식 시간에 딱 맞춰 가는 페이스라, 계산기의 휴식 시간도 추천과 같다
                        rest: 'jog',
                        jm: String(g.jogs[0].meters),
                        jp: str(g.jogs[0].pace),
                        // '시간'으로 바꿔도 같은 휴식이 나오도록 함께 넘긴다
                        rs: String(g.restSec),
                      })
                    }
                  >
                    인터벌 계산기 →
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            400·800·1000m 모두 심폐 강화용 I 페이스이고, 휴식은 기록대에 맞춰 1회 시간의 약 {sugg.map((g) => `${Math.round(g.restRatio * 100)}%(${g.meters}m)`).join(', ')}로 잡았어요. 횟수는 적은 쪽부터 시작해 몸 상태에 맞춰 늘려 보세요. 계산기에는 적은 횟수와 맨 위 휴식 거리가 채워져요. 휴식 페이스는 휴식 시간에 딱 맞춰 그 거리를 갈 때의 페이스이고, 200m가 {formatPace(WALK_PACE, unit)}보다 느리면 페이스 없이 걷기로 표시해요.
          </p>
        </Card>
      )}
      <Card className="space-y-2">
        <h2 className="text-lg font-bold">어떤 기록을 넣으면 좋을까요?</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300">훈련 목적과 비슷한 거리의 최근 기록을 권장해요.</p>
        <DataTable
          caption="훈련 목적별 추천 기준 기록"
          rows={RECORD_GUIDE}
          columns={[
            { key: 'g', header: '훈련 목적', render: (x) => x.goal },
            { key: 'r', header: '추천 기준 기록', render: (x) => <b>{x.record}</b> },
          ]}
        />
      </Card>
      <Notice kind="info">잭 다니엘스 공식 기반 추정치예요. VDOT 40·50·60에서 공개된 표와 ±3초/km 이내로 맞췄어요.</Notice>
    </div>
  )
}

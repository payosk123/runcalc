import { DistanceSelect } from '../components/DistanceSelect'
import { BigStat, ResultCard } from '../components/ResultCard'
import { TimeInput } from '../components/TimeInput'
import { Button, Card, Notice, PageTitle } from '../components/ui'
import { decodeDistance, distanceToKm, encodeDistance } from '../lib/distance'
import { formatPace } from '../lib/format'
import { calcVdot, trainingPaces, ZONE_INFO, type ZoneKey } from '../lib/vdot'
import { navigate, usePageParams } from '../state/router'
import { useSettings } from '../state/settings'
import { useProfileDefaults } from '../state/profile'
import { num, str } from './helpers'

const DEFAULTS = { d: '10k', t: '' }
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
      {!t && <Notice kind="info">대회 기록을 입력하면 VDOT와 훈련 페이스가 나와요</Notice>}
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
      <Notice kind="info">잭 다니엘스 공식 기반 추정치예요. VDOT 40·50·60에서 공개된 표와 ±3초/km 이내로 맞췄어요.</Notice>
    </div>
  )
}

import { useState } from 'react'
import { DistanceSelect } from '../components/DistanceSelect'
import { TimeInput } from '../components/TimeInput'
import { Button, Card, Field, Notice, PageTitle, Segmented, TextInput } from '../components/ui'
import { decodeDistance, encodeDistance } from '../lib/distance'
import { DEFAULT_ZONE_BOUNDS, validZoneBounds } from '../lib/heartRate'
import { RIEGEL_MAX_K, RIEGEL_MIN_K } from '../lib/riegel'
import { saveProfile, useProfile, type Profile } from '../state/profile'
import { useSettings, type ThemeMode } from '../state/settings'
import { num, str } from './helpers'

export default function SettingsPage() {
  const { settings, update } = useSettings()
  const profile = useProfile()
  const [draft, setDraft] = useState<Profile>(profile)
  const [bounds, setBounds] = useState(settings.hrZoneBounds.map(String))
  const [msg, setMsg] = useState('')
  const boundsNum = bounds.map((b) => Number(b))
  const boundsOk = validZoneBounds(boundsNum)

  const flash = (m: string) => {
    setMsg(m)
    window.setTimeout(() => setMsg(''), 2000)
  }

  return (
    <div className="space-y-4">
      <PageTitle title="설정" desc="단위, 화면, 계산 기준과 내 프로필" />

      <Card className="space-y-4">
        <h2 className="text-lg font-bold">기본</h2>
        <div className="space-y-1.5">
          <div className="text-sm font-semibold">거리 단위</div>
          <Segmented
            ariaLabel="거리 단위"
            value={settings.unit}
            onChange={(v) => update({ unit: v })}
            options={[
              { value: 'km', label: 'km' },
              { value: 'mile', label: 'mile' },
            ]}
          />
        </div>
        <div className="space-y-1.5">
          <div className="text-sm font-semibold">화면 모드</div>
          <Segmented
            ariaLabel="화면 모드"
            value={settings.theme}
            onChange={(v) => update({ theme: v as ThemeMode })}
            options={[
              { value: 'system', label: '시스템 따라가기' },
              { value: 'light', label: '라이트' },
              { value: 'dark', label: '다크' },
            ]}
          />
        </div>
        <Field label={`Riegel 지수 k: ${settings.riegelK.toFixed(2)}`} htmlFor="riegel" hint="기록 예측에 쓰여요. 클수록 장거리 예측이 보수적(느리게)이에요. 기본 1.06">
          <input
            id="riegel"
            type="range"
            min={RIEGEL_MIN_K}
            max={RIEGEL_MAX_K}
            step={0.01}
            value={settings.riegelK}
            onChange={(e) => update({ riegelK: Number(e.target.value) })}
            className="h-11 w-full accent-orange-500"
          />
        </Field>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">심박 존 비율 (%)</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300">Z1 시작부터 Z5 끝까지 6개 경계값이에요. 오름차순, 0~100 사이여야 해요.</p>
        <div className="grid grid-cols-6 gap-1.5">
          {bounds.map((b, i) => (
            <TextInput
              key={i}
              aria-label={i === 0 ? 'Z1 시작 %' : `Z${i} 끝 %`}
              inputMode="numeric"
              className="px-1 text-center"
              value={b}
              invalid={!boundsOk}
              onChange={(e) => {
                const next = [...bounds]
                next[i] = e.target.value.replace(/[^0-9]/g, '').slice(0, 3)
                setBounds(next)
              }}
            />
          ))}
        </div>
        {!boundsOk && <Notice kind="error">경계값은 0~100 사이에서 점점 커져야 해요</Notice>}
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" disabled={!boundsOk} onClick={() => (update({ hrZoneBounds: boundsNum }), flash('심박 존 비율을 저장했어요'))}>
            저장
          </Button>
          <Button
            onClick={() => {
              setBounds(DEFAULT_ZONE_BOUNDS.map(String))
              update({ hrZoneBounds: DEFAULT_ZONE_BOUNDS })
            }}
          >
            기본값 (50/60/70/80/90/100)
          </Button>
        </div>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-bold">내 프로필</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300">저장하면 기록 예측·훈련 존·심박 존 계산기에 자동으로 채워져요. 이 기기에만 저장돼요.</p>
        <div className="grid grid-cols-3 gap-3">
          <Field label="나이" htmlFor="p-age">
            <TextInput id="p-age" inputMode="numeric" value={draft.age} onChange={(e) => setDraft({ ...draft, age: e.target.value.replace(/[^0-9]/g, '').slice(0, 3) })} />
          </Field>
          <Field label="안정시 심박" htmlFor="p-rest">
            <TextInput id="p-rest" inputMode="numeric" value={draft.restHr} onChange={(e) => setDraft({ ...draft, restHr: e.target.value.replace(/[^0-9]/g, '').slice(0, 3) })} />
          </Field>
          <Field label="최대심박" htmlFor="p-max">
            <TextInput id="p-max" inputMode="numeric" value={draft.maxHr} onChange={(e) => setDraft({ ...draft, maxHr: e.target.value.replace(/[^0-9]/g, '').slice(0, 3) })} />
          </Field>
        </div>
        <DistanceSelect label="최근 대회 거리" value={decodeDistance(draft.raceDist)} onChange={(v) => setDraft({ ...draft, raceDist: encodeDistance(v) })} />
        <TimeInput label="최근 대회 기록" value={num(draft.raceTime)} onChange={(v) => setDraft({ ...draft, raceTime: str(v, 1) })} />
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => (saveProfile(draft), flash('프로필을 저장했어요'))}>
            프로필 저장
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              const empty = { age: '', restHr: '', maxHr: '', raceDist: '10k', raceTime: '' }
              setDraft(empty)
              saveProfile(empty)
              flash('프로필을 지웠어요')
            }}
          >
            프로필 지우기
          </Button>
        </div>
      </Card>
      <div aria-live="polite" className="min-h-6 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
        {msg}
      </div>
    </div>
  )
}

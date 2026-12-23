import { useId } from 'react'
import { distanceToKm, type CustomDistanceUnit, type DistancePreset, type DistanceValue } from '../lib/distance'
import { DISTANCE_LABELS, DISTANCES, kmToUnit, unitLabel } from '../lib/units'
import { formatDistance } from '../lib/format'
import { useSettings } from '../state/settings'
import { Segmented, TextInput } from './ui'

const PRESETS: DistancePreset[] = ['5k', '10k', 'half', 'full', 'custom']

/** 5K / 10K / 하프 / 풀 / 직접입력(km·m, mile 설정 시 mi도) */
export function DistanceSelect({
  label = '거리',
  compact = false,
  value,
  onChange,
}: {
  label?: string
  /** 제목을 화면에서 숨기고 버튼을 휴대폰에서 한 줄로 놓는다 */
  compact?: boolean
  value: DistanceValue
  onChange: (v: DistanceValue) => void
}) {
  const id = useId()
  const { unit } = useSettings().settings
  const km = distanceToKm(value)
  const customInvalid = value.preset === 'custom' && value.custom.trim() !== '' && km == null
  const units: CustomDistanceUnit[] = unit === 'mile' ? ['mi', 'km', 'm'] : ['km', 'm']

  return (
    <div className="space-y-1.5">
      <div id={id} className={compact ? 'sr-only' : 'text-sm font-semibold text-slate-700 dark:text-slate-200'}>
        {label}
      </div>
      <Segmented
        ariaLabel={label}
        oneLine={compact}
        size="sm"
        value={value.preset}
        onChange={(p) =>
          onChange({ ...value, preset: p, customUnit: p === 'custom' && unit === 'mile' && !value.custom ? 'mi' : value.customUnit })
        }
        options={PRESETS.map((p) => ({ value: p, label: p === 'custom' ? '직접입력' : DISTANCE_LABELS[p] }))}
      />
      {value.preset === 'custom' && (
        <div className="flex gap-2">
          <TextInput
            aria-label="직접입력 거리"
            inputMode="decimal"
            placeholder="예: 12.5"
            value={value.custom}
            invalid={customInvalid}
            onChange={(e) => onChange({ ...value, custom: e.target.value.replace(/[^0-9.,]/g, '') })}
          />
          <Segmented
            ariaLabel="거리 단위"
            size="sm"
            value={value.customUnit}
            onChange={(u) => onChange({ ...value, customUnit: u })}
            options={units.map((u) => ({ value: u, label: u }))}
          />
        </div>
      )}
      {customInvalid && (
        <div role="alert" className="text-sm text-red-700 dark:text-red-300">
          ⛔ 0보다 큰 거리를 입력하세요
        </div>
      )}
      {km != null && (value.preset === 'custom' || unit === 'mile') && (
        <div className="text-xs text-slate-500 dark:text-slate-400">
          = {formatDistance(kmToUnit(km, unit))} {unitLabel(unit)}
          {value.preset !== 'custom' && ` (${DISTANCES[value.preset]} km)`}
        </div>
      )}
    </div>
  )
}

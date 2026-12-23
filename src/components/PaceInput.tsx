import { paceFromUnit, paceToUnit, paceUnitLabel } from '../lib/units'
import { checkPace } from '../lib/validation'
import { useSettings } from '../state/settings'
import { DurationInput } from './DurationInput'

/**
 * 분·초 페이스 입력. value는 항상 초/km. 설정이 mile이면 /mile로 보여주고 입력받는다.
 * showWarning이면 비현실적 페이스 경고를 바로 아래에 표시.
 */
export function PaceInput({
  label,
  value,
  onChange,
  showWarning = true,
  hideLabel,
}: {
  label: string
  value: number | null
  onChange: (secPerKm: number | null) => void
  showWarning?: boolean
  hideLabel?: boolean
}) {
  const { unit } = useSettings().settings
  const shown = value != null ? paceToUnit(value, unit) : null
  const warn = value != null && showWarning ? checkPace(value).warning : undefined
  return (
    <div>
      <DurationInput
        label={label}
        hideLabel={hideLabel}
        value={shown}
        onChange={(v) => onChange(v == null ? null : paceFromUnit(v, unit))}
        segments={['m', 's']}
        firstMax={40}
        suffix={paceUnitLabel(unit)}
      />
      {warn && (
        <div role="alert" className="mt-1 text-sm text-amber-800 dark:text-amber-300">
          ⚠️ {warn}
        </div>
      )}
    </div>
  )
}

/** 제목을 왼쪽에 붙여 한 줄로 놓는 페이스 입력 */
export function LabeledPace(props: { label: string; value: number | null; onChange: (secPerKm: number | null) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span aria-hidden className="shrink-0 text-sm font-semibold text-slate-700 dark:text-slate-200">
        {props.label}
      </span>
      <div className="min-w-0 flex-1">
        <PaceInput {...props} hideLabel showWarning={false} />
      </div>
    </div>
  )
}

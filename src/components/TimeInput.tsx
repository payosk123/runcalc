import { DurationInput } from './DurationInput'

/** 시·분·초 입력. value는 초. */
export function TimeInput({
  label,
  value,
  onChange,
  hint,
  short = false,
  hideLabel,
}: {
  label: string
  value: number | null
  onChange: (sec: number | null) => void
  hint?: string
  /** true면 분·초만 (인터벌 1회 시간 등) */
  short?: boolean
  hideLabel?: boolean
}) {
  return (
    <DurationInput
      label={label}
      hideLabel={hideLabel}
      value={value}
      onChange={onChange}
      segments={short ? ['m', 's'] : ['h', 'm', 's']}
      firstMax={short ? 59 : 72}
      hint={hint}
    />
  )
}

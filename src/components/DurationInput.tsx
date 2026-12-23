/**
 * 시·분·초(또는 분·초) 입력. 칸마다 숫자를 직접 입력하거나, 옆의 ▾ 버튼(기기 기본 목록)으로 숫자를 고른다.
 * 분·초 칸은 두 자리를 입력하면 다음 칸으로 넘어간다.
 * 어느 칸에든 "1:45:00", "45:00"처럼 콜론을 넣어 타이핑하면 전체 시간으로 해석한다.
 */
import { useEffect, useId, useRef, useState } from 'react'
import { parseTime } from '../lib/format'
import { cx } from './ui'

export type Seg = 'h' | 'm' | 's'
const SEG_LABEL: Record<Seg, string> = { h: '시', m: '분', s: '초' }
const SEG_SEC: Record<Seg, number> = { h: 3600, m: 60, s: 1 }

function split(total: number, segs: Seg[]): number[] {
  let rest = Math.max(0, Math.round(total))
  return segs.map((seg) => {
    const v = Math.floor(rest / SEG_SEC[seg])
    rest -= v * SEG_SEC[seg]
    return v
  })
}

function toTexts(value: number | null, segs: Seg[]): string[] {
  if (value == null || !Number.isFinite(value)) return segs.map(() => '')
  return split(value, segs).map((n, i) => (i === 0 ? String(n) : String(n).padStart(2, '0')))
}

/** 칸 텍스트들을 초로. 비면 null, 범위 오류면 'invalid' */
function textsToSeconds(texts: string[], segs: Seg[]): number | null | 'invalid' {
  if (texts.every((t) => t.trim() === '')) return null
  let total = 0
  for (let i = 0; i < segs.length; i++) {
    const t = texts[i].trim()
    const n = t === '' ? 0 : Number(t)
    if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) return 'invalid'
    if (i > 0 && n >= 60) return 'invalid'
    total += n * SEG_SEC[segs[i]]
  }
  return total
}

export interface DurationInputProps {
  label: string
  value: number | null
  onChange: (sec: number | null) => void
  segments: Seg[]
  /** 휠의 첫 칸 최대값 */
  firstMax?: number
  suffix?: string
  placeholder?: string
  hint?: string
  /** 바로 위 버튼이 제목 역할을 할 때 제목과 분·초 글자를 화면에서 숨긴다 (읽기 도구에는 남김) */
  hideLabel?: boolean
}

export function DurationInput({ label, value, onChange, segments, firstMax = 59, suffix, hint, hideLabel = false }: DurationInputProps) {
  const id = useId()
  const [texts, setTexts] = useState(() => toTexts(value, segments))
  const [invalid, setInvalid] = useState(false)
  const lastEmitted = useRef<number | null>(value)
  const inputs = useRef<(HTMLInputElement | null)[]>([])

  // 외부 값 변경 동기화 (다른 계산기에서 넘어온 값, 즐겨찾기 불러오기 등)
  useEffect(() => {
    const same =
      (value == null && lastEmitted.current == null) ||
      (value != null && lastEmitted.current != null && Math.abs(value - lastEmitted.current) < 0.5)
    if (!same) {
      setTexts(toTexts(value, segments))
      setInvalid(false)
      lastEmitted.current = value
    }
  }, [value, segments])

  const emit = (next: string[]) => {
    setTexts(next)
    const v = textsToSeconds(next, segments)
    if (v === 'invalid') {
      setInvalid(true)
      lastEmitted.current = null
      onChange(null)
    } else {
      setInvalid(false)
      lastEmitted.current = v
      onChange(v)
    }
  }

  const onSegChange = (i: number, raw: string) => {
    if (raw.includes(':')) {
      const sec = parseTime(raw)
      if (sec != null) return emit(toTexts(sec, segments))
    }
    const clean = raw.replace(/[^0-9]/g, '').slice(0, i === 0 ? 3 : 2)
    const next = [...texts]
    next[i] = clean
    emit(next)
    // 분·초는 두 자리 입력 시 다음 칸으로
    if (i > 0 && clean.length === 2 && i < segments.length - 1) inputs.current[i + 1]?.focus()
  }

  const onPick = (i: number, n: string) => {
    const next = texts.map((t, j) => (t === '' && j !== i ? (j === 0 ? '0' : '00') : t))
    next[i] = i === 0 ? n : n.padStart(2, '0')
    emit(next)
  }

  return (
    <div className="space-y-1.5">
      <div id={`${id}-label`} className={hideLabel ? 'sr-only' : 'text-sm font-semibold text-slate-700 dark:text-slate-200'}>
        {label}
      </div>
      <div role="group" aria-labelledby={`${id}-label`} className={cx('flex w-full items-end gap-1', segments.length === 3 ? 'max-w-sm' : 'max-w-xs')}>
        {segments.map((seg, i) => {
          const max = i === 0 ? firstMax : 59
          const current = texts[i] === '' ? '' : String(Number(texts[i]))
          return (
            <div key={seg} className="flex min-w-0 flex-1 items-end gap-1">
              {i > 0 && <span className="pb-2.5 text-xl font-bold text-slate-400">:</span>}
              <div className="flex min-w-0 flex-1 flex-col">
                {!hideLabel && <span className="text-[11px] text-slate-500 dark:text-slate-400">{SEG_LABEL[seg]}</span>}
                <div
                  className={cx(
                    'flex w-full overflow-hidden rounded-xl border-2 bg-white focus-within:border-orange-500 dark:bg-slate-900',
                    hideLabel ? 'h-11' : 'h-12',
                    invalid ? 'border-red-500' : 'border-slate-300 dark:border-slate-600',
                  )}
                >
                  <input
                    ref={(el) => {
                      inputs.current[i] = el
                    }}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="off"
                    enterKeyHint={i < segments.length - 1 ? 'next' : 'done'}
                    aria-label={`${label} ${SEG_LABEL[seg]}`}
                    value={texts[i]}
                    placeholder={i === 0 ? '0' : '00'}
                    onChange={(e) => onSegChange(i, e.target.value)}
                    onFocus={(e) => e.target.select()}
                    className="w-full min-w-0 flex-1 bg-transparent text-center text-lg min-[360px]:text-xl font-bold tabular-nums text-slate-900 outline-none dark:text-white"
                  />
                  <label className="relative flex w-10 shrink-0 min-[360px]:w-11 cursor-pointer items-center justify-center border-l border-slate-200 text-slate-500 hover:bg-orange-50 dark:border-slate-700 dark:hover:bg-slate-800">
                    <svg aria-hidden viewBox="0 0 20 20" className="h-5 w-5 fill-current">
                      <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z" />
                    </svg>
                    <select
                      aria-label={`${label} ${SEG_LABEL[seg]} 목록에서 고르기`}
                      value={current !== '' && Number(current) <= max ? current : ''}
                      onChange={(e) => onPick(i, e.target.value)}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    >
                      <option value="" disabled>
                        {SEG_LABEL[seg]}
                      </option>
                      {Array.from({ length: max + 1 }, (_, n) => (
                        <option key={n} value={String(n)}>
                          {i === 0 ? n : String(n).padStart(2, '0')}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            </div>
          )
        })}
        {suffix && <span className="shrink-0 pb-3 pl-1 text-sm font-semibold text-slate-500">{suffix}</span>}
      </div>
      {invalid && (
        <div role="alert" className="text-sm text-red-700 dark:text-red-300">
          ⛔ 분·초는 0~59 사이 정수로 입력하세요
        </div>
      )}
      {hint && !invalid && <div className="text-xs text-slate-500 dark:text-slate-400">{hint}</div>}
    </div>
  )
}

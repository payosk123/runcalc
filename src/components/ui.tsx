/** 공용 UI 조각: 카드, 필드, 토글, 버튼, 경고, 표 */
import type { ButtonHTMLAttributes, ReactNode } from 'react'

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={cx(
        'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800',
        className,
      )}
    >
      {children}
    </section>
  )
}

export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string
  htmlFor?: string
  hint?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
        {label}
      </label>
      {children}
      {hint && <div className="text-xs text-slate-500 dark:text-slate-400">{hint}</div>}
    </div>
  )
}

export interface SegOption<T extends string> {
  value: T
  label: string
}

/** 토글/세그먼트 버튼. 선택 상태는 색 + 체크표시 + aria-pressed로 함께 표시(색만으로 구분하지 않음) */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'md',
  oneLine = false,
}: {
  options: SegOption<T>[]
  value: T
  onChange: (v: T) => void
  ariaLabel: string
  size?: 'sm' | 'md'
  /** 휴대폰에서 줄바꿈 없이 같은 너비로 한 줄에 놓는다 (짧은 라벨용) */
  oneLine?: boolean
}) {
  return (
    <div role="group" aria-label={ariaLabel} className={cx('flex gap-1.5', oneLine ? 'max-sm:gap-1' : 'flex-wrap')}>
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={cx(
              'min-h-11 rounded-xl border-2 font-semibold transition-colors',
              size === 'sm' ? 'px-2.5 text-sm' : 'px-3.5',
              oneLine && 'max-sm:flex-1 max-sm:whitespace-nowrap max-sm:px-0 max-[380px]:text-xs',
              on
                ? 'border-orange-500 bg-orange-500 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:border-orange-400 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200',
            )}
          >
            {on && <span aria-hidden>✓ </span>}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function Button({
  variant = 'secondary',
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' }) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        'inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl px-3.5 font-semibold transition-colors disabled:opacity-50',
        variant === 'primary' && 'bg-orange-500 text-white hover:bg-orange-600',
        variant === 'secondary' &&
          'border-2 border-slate-300 bg-white text-slate-800 hover:border-orange-400 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100',
        variant === 'ghost' && 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700',
        variant === 'danger' && 'border-2 border-red-400 text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950',
        className,
      )}
    />
  )
}

/** 경고/오류/안내 문구. 아이콘과 문구로 종류를 알림 */
export function Notice({ kind, children }: { kind: 'error' | 'warning' | 'info'; children: ReactNode }) {
  const icon = kind === 'error' ? '⛔' : kind === 'warning' ? '⚠️' : 'ℹ️'
  const prefix = kind === 'error' ? '오류' : kind === 'warning' ? '주의' : '안내'
  return (
    <div
      role={kind === 'info' ? 'note' : 'alert'}
      className={cx(
        'flex gap-2 rounded-xl border px-3 py-2 text-sm',
        kind === 'error' && 'border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200',
        kind === 'warning' &&
          'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200',
        kind === 'info' && 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-200',
      )}
    >
      <span aria-hidden>{icon}</span>
      <span>
        <span className="sr-only">{prefix}: </span>
        {children}
      </span>
    </div>
  )
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  const { invalid, className, ...rest } = props
  return (
    <input
      {...rest}
      aria-invalid={invalid || undefined}
      className={cx(
        'min-h-11 w-full rounded-xl border-2 bg-white px-3 text-lg tabular-nums text-slate-900 outline-none focus:border-orange-500 dark:bg-slate-900 dark:text-slate-100',
        invalid ? 'border-red-500' : 'border-slate-300 dark:border-slate-600',
        className,
      )}
    />
  )
}

/** 짧은 선택지용 드롭다운 (기기 기본 목록 사용) */
export function Select<T extends string>({
  options,
  value,
  onChange,
  id,
}: {
  options: SegOption<T>[]
  value: T
  onChange: (v: T) => void
  id?: string
}) {
  return (
    <div className="relative">
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="min-h-11 w-full cursor-pointer appearance-none rounded-xl border-2 border-slate-300 bg-white pl-2.5 pr-6 text-base font-semibold text-slate-900 outline-none focus:border-orange-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <svg aria-hidden viewBox="0 0 20 20" className="pointer-events-none absolute right-1.5 top-1/2 h-4 w-4 -translate-y-1/2 fill-slate-500">
        <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z" />
      </svg>
    </div>
  )
}

export interface Column<R> {
  key: string
  header: string
  render: (row: R, i: number) => ReactNode
  align?: 'left' | 'right' | 'center'
}

export function DataTable<R>({
  columns,
  rows,
  caption,
  highlight,
}: {
  columns: Column<R>[]
  rows: R[]
  caption?: string
  highlight?: (row: R, i: number) => boolean
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
      <table className="w-full text-base tabular-nums">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-slate-100 text-sm text-slate-600 dark:bg-slate-900 dark:text-slate-300">
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cx('whitespace-nowrap px-2 py-2 font-semibold sm:px-3', c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left')}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={i}
              className={cx(
                'border-t border-slate-100 dark:border-slate-700',
                highlight?.(r, i) && 'bg-orange-50 font-semibold dark:bg-orange-950/40',
              )}
            >
              {columns.map((c) => (
                <td
                  key={c.key}
                  className={cx('px-2 py-2 sm:px-3', c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left')}
                >
                  {c.render(r, i)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** compact: 휴대폰 첫 화면에 결과까지 담아야 하는 페이지용 작은 제목 */
export function PageTitle({ title, desc, compact = false }: { title: string; desc?: string; compact?: boolean }) {
  return (
    <header className={compact ? 'max-sm:-mt-2' : 'mb-3'}>
      <h1 className={cx('text-2xl font-extrabold text-slate-900 dark:text-white', compact && 'max-sm:text-lg max-sm:leading-6')}>{title}</h1>
      {desc && <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">{desc}</p>}
    </header>
  )
}

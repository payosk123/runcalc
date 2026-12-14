/** 모바일용 휠 피커 열. scroll-snap 기반이라 터치 관성 스크롤이 자연스럽다. */
import { useEffect, useRef } from 'react'

const ITEM_H = 44
const VISIBLE = 5

export function WheelColumn({
  count,
  value,
  onChange,
  label,
  pad = false,
}: {
  count: number
  value: number
  onChange: (v: number) => void
  label: string
  pad?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const scrolling = useRef(false)

  // 바깥에서 값이 바뀌면(타이핑 등) 위치 맞추기
  useEffect(() => {
    const el = ref.current
    if (!el || scrolling.current) return
    const target = value * ITEM_H
    if (Math.abs(el.scrollTop - target) > 2) el.scrollTop = target
  }, [value])

  const onScroll = () => {
    scrolling.current = true
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      scrolling.current = false
      const el = ref.current
      if (!el) return
      const idx = Math.max(0, Math.min(count - 1, Math.round(el.scrollTop / ITEM_H)))
      if (idx !== value) onChange(idx)
    }, 90)
  }

  const fmt = (n: number) => (pad ? n.toString().padStart(2, '0') : String(n))

  return (
    <div className="relative flex-1">
      <div className="mb-1 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</div>
      <div className="relative">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-1 rounded-lg border-2 border-orange-500 bg-orange-500/10"
          style={{ top: ITEM_H * 2, height: ITEM_H }}
        />
        <div
          ref={ref}
          role="listbox"
          aria-label={label}
          tabIndex={0}
          onScroll={onScroll}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') {
              e.preventDefault()
              onChange(Math.max(0, value - 1))
            } else if (e.key === 'ArrowDown') {
              e.preventDefault()
              onChange(Math.min(count - 1, value + 1))
            }
          }}
          className="snap-y snap-mandatory overflow-y-scroll overscroll-contain [scrollbar-width:none]"
          style={{ height: ITEM_H * VISIBLE, paddingBlock: ITEM_H * 2 }}
        >
          {Array.from({ length: count }, (_, i) => (
            <div
              key={i}
              role="option"
              aria-selected={i === value}
              onClick={() => {
                ref.current?.scrollTo?.({ top: i * ITEM_H, behavior: 'smooth' })
                onChange(i)
              }}
              className={
                'flex snap-center items-center justify-center text-2xl tabular-nums ' +
                (i === value ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500')
              }
              style={{ height: ITEM_H }}
            >
              {fmt(i)}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

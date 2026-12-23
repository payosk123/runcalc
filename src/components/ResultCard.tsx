/** 큰 숫자 위주 결과 카드 + 복사 / 즐겨찾기 저장 / 이미지 저장 버튼 */
import { useRef, useState, type ReactNode } from 'react'
import { addFavorite } from '../state/favorites'
import { getCurrentHash, parseHash } from '../state/router'
import { Button, cx } from './ui'

export function BigStat({
  label,
  value,
  unit,
  sub,
  compact = false,
}: {
  label: string
  value: string
  unit?: string
  sub?: string
  /** 휴대폰에서 3칸을 한 줄에 놓을 때 글자를 조금 줄인다 */
  compact?: boolean
}) {
  return (
    <div className="min-w-0">
      <div className={cx('text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400', !compact && 'uppercase')}>{label}</div>
      <div className={compact ? 'flex flex-wrap items-baseline gap-x-0.5' : 'flex items-baseline gap-1'}>
        <span
          className={`${compact ? 'text-3xl min-[400px]:text-4xl' : 'text-4xl'} font-black tabular-nums leading-tight text-slate-900 sm:text-5xl dark:text-white`}
        >
          {value}
        </span>
        {unit && (
          <span className={`${compact ? 'text-xs min-[400px]:text-base' : 'text-base'} font-semibold text-slate-500 dark:text-slate-400`}>
            {unit}
          </span>
        )}
      </div>
      {sub && <div className="text-sm text-slate-600 dark:text-slate-300">{sub}</div>}
    </div>
  )
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* 아래 대체 방식 */
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  } catch {
    return false
  }
}

/** 현재 입력값이 담긴 절대 주소 */
export function shareUrl(): string {
  try {
    const { origin, pathname } = window.location
    if (origin && origin !== 'null') return `${origin}${pathname}${getCurrentHash()}`
  } catch {
    /* sandbox */
  }
  return getCurrentHash()
}

export async function saveNodeAsPng(node: HTMLElement, filename: string): Promise<boolean> {
  try {
    const { toPng } = await import('html-to-image')
    const dark = document.documentElement.classList.contains('dark')
    const url = await toPng(node, {
      pixelRatio: 2,
      backgroundColor: dark ? '#1e293b' : '#ffffff',
      filter: (el) => !(el instanceof HTMLElement && el.dataset.noCapture === 'true'),
    })
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    return true
  } catch {
    return false
  }
}

export function ResultCard({
  title,
  children,
  copy,
  favoriteName,
  className,
}: {
  title: string
  children: ReactNode
  /** 복사·즐겨찾기 요약에 쓰는 텍스트. 없으면 버튼 비활성 */
  copy: string | null
  /** 즐겨찾기 기본 이름 */
  favoriteName?: string
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [msg, setMsg] = useState('')
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')

  const flash = (m: string) => {
    setMsg(m)
    window.setTimeout(() => setMsg(''), 2000)
  }

  const save = () => {
    if (!copy) return
    const r = parseHash(getCurrentHash())
    addFavorite({ name: name.trim() || favoriteName || title, path: r.path, params: r.params, summary: copy })
    setNaming(false)
    flash('즐겨찾기에 저장했어요')
  }

  return (
    <div
      ref={ref}
      className={cx(
        'rounded-2xl border-2 border-orange-200 bg-white p-4 shadow-sm dark:border-orange-900 dark:bg-slate-800',
        className,
      )}
    >
      <h2 className="mb-2 text-sm font-bold text-orange-600 dark:text-orange-400">{title}</h2>
      {children}
      <div data-no-capture="true" className="mt-3 flex flex-wrap gap-2 print:hidden">
        <Button
          disabled={!copy}
          onClick={async () => flash((await copyText(copy ?? '')) ? '복사했어요' : '복사하지 못했어요')}
        >
          📋 복사
        </Button>
        <Button
          disabled={!copy}
          onClick={() => {
            setName(favoriteName ?? title)
            setNaming((v) => !v)
          }}
        >
          ⭐ 즐겨찾기 저장
        </Button>
        <Button
          disabled={!copy}
          onClick={async () => {
            const url = shareUrl()
            try {
              if (navigator.share && window.matchMedia?.('(pointer: coarse)').matches) {
                await navigator.share({ title: 'RunCalc', text: copy ?? '', url })
                return
              }
            } catch {
              /* 공유 취소 → 복사로 */
            }
            flash((await copyText(url)) ? '공유 링크를 복사했어요' : '링크를 복사하지 못했어요')
          }}
        >
          🔗 공유 링크
        </Button>
        <Button
          disabled={!copy}
          onClick={async () => {
            if (!ref.current) return
            flash((await saveNodeAsPng(ref.current, `runcalc-${Date.now()}.png`)) ? '이미지를 저장했어요' : '이미지 저장 실패')
          }}
        >
          🖼️ 이미지
        </Button>
      </div>
      {naming && (
        <div data-no-capture="true" className="mt-2 flex gap-2">
          <input
            aria-label="즐겨찾기 이름"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') save()
            }}
            className="min-h-11 flex-1 rounded-xl border-2 border-slate-300 bg-white px-3 dark:border-slate-600 dark:bg-slate-900"
          />
          <Button variant="primary" onClick={save}>
            저장
          </Button>
        </div>
      )}
      <div aria-live="polite" data-no-capture="true" className="mt-1 min-h-5 text-sm text-emerald-700 dark:text-emerald-300">
        {msg}
      </div>
    </div>
  )
}

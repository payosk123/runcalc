/**
 * 해시 라우터 + URL 쿼리 상태.
 * 주소 형식: #/pace?d=full&m=time&t=10800
 * 입력값이 쿼리에 들어가 있으므로 주소 자체가 공유 링크이자 즐겨찾기 데이터가 된다.
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'

export type Params = Record<string, string>

export interface Route {
  path: string
  params: Params
}

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#/, '')
  const [p, q = ''] = h.split('?')
  const path = p && p.startsWith('/') ? p : '/pace'
  const params: Params = {}
  new URLSearchParams(q).forEach((v, k) => {
    params[k] = v
  })
  return { path, params }
}

export function buildHash(path: string, params: Params = {}): string {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v != null) q.set(k, v)
  const qs = q.toString()
  return `#${path}${qs ? `?${qs}` : ''}`
}

/*
 * 현재 주소(해시)는 메모리에 따로 들고 있고, 가능하면 브라우저 주소창에도 반영한다.
 * Claude 앱 미리보기 같은 sandbox iframe(about:srcdoc, blob:)에서는 history·location 변경이
 * 예외를 던지거나 막히므로, 그때는 메모리 값만으로 라우팅한다.
 */
function readLocationHash(): string {
  try {
    return typeof window !== 'undefined' ? window.location.hash : ''
  } catch {
    return ''
  }
}

let currentHash = readLocationHash()
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((l) => l())
}

if (typeof window !== 'undefined') {
  const sync = () => {
    const h = readLocationHash()
    if (h && h !== currentHash) {
      currentHash = h
      emit()
    }
  }
  window.addEventListener('hashchange', sync)
  window.addEventListener('popstate', sync)
}

/** 주소창 갱신 시도. 막힌 환경이면 조용히 무시 */
function writeLocation(h: string, push: boolean) {
  try {
    if (readLocationHash() === h) return
    if (push) window.history.pushState(null, '', h)
    else window.history.replaceState(null, '', h)
  } catch {
    /* sandbox iframe 등: 메모리 라우팅만 사용 */
  }
}

export function getCurrentHash(): string {
  return currentHash
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, getCurrentHash, () => '')
  return parseHash(hash)
}

export function navigate(path: string, params: Params = {}) {
  const h = buildHash(path, params)
  writeLocation(h, true)
  currentHash = h
  emit()
  try {
    window.scrollTo?.({ top: 0 })
  } catch {
    /* 무시 */
  }
}

/** 같은 페이지 안의 입력 변경: 기록을 쌓지 않고 주소만 바꾼다 */
function replaceHash(h: string) {
  if (h === currentHash) return
  currentHash = h
  writeLocation(h, false)
}

/** 현재 페이지의 입력 상태. 처음엔 주소 쿼리에서 읽고, 바뀌면 주소를 조용히 갱신. */
export function usePageParams<T extends Params>(path: string, defaults: T): [T, (patch: Partial<T>) => void] {
  const initial = useRef<T | null>(null)
  if (initial.current === null) initial.current = { ...defaults, ...pick(parseHash(currentHash).params, defaults) }
  const [state, setState] = useState<T>(initial.current)
  const lastHash = useRef(currentHash)

  // 다른 곳에서 같은 페이지로 새 파라미터를 넣은 경우(즐겨찾기 불러오기, 뒤로가기 등) 반영
  useEffect(
    () =>
      subscribe(() => {
        const h = currentHash
        if (h === lastHash.current) return
        lastHash.current = h
        const r = parseHash(h)
        if (r.path === path) setState({ ...defaults, ...pick(r.params, defaults) })
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [path],
  )

  useEffect(() => {
    const h = buildHash(path, state)
    lastHash.current = h
    replaceHash(h)
  }, [state, path])

  const update = useCallback((patch: Partial<T>) => setState((s) => ({ ...s, ...patch })), [])
  return [state, update]
}

function pick<T extends Params>(src: Params, keys: T): Partial<T> {
  const out: Params = {}
  for (const k of Object.keys(keys)) if (k in src) out[k] = src[k]
  return out as Partial<T>
}

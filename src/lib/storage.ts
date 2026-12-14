/** localStorage 안전 래퍼. 접근이 막히거나(사파리 비공개 모드 등) JSON이 깨져도 예외를 던지지 않는다. */

/** localStorage를 못 쓰는 환경(sandbox 미리보기 등)에서는 이 탭 안에서만 유지되는 메모리 저장소 */
const memory = new Map<string, string>()

function getStore(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    return window.localStorage
  } catch {
    return null
  }
}

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    let raw: string | null = null
    try {
      raw = getStore()?.getItem(key) ?? null
    } catch {
      raw = null
    }
    if (raw == null) raw = memory.get(key) ?? null
    if (raw == null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function saveJSON(key: string, value: unknown): boolean {
  try {
    const raw = JSON.stringify(value)
    memory.set(key, raw)
    const store = getStore()
    if (!store) return false
    store.setItem(key, raw)
    return true
  } catch {
    return false
  }
}

export function removeKey(key: string): boolean {
  try {
    memory.delete(key)
    const store = getStore()
    if (!store) return false
    store.removeItem(key)
    return true
  } catch {
    return false
  }
}

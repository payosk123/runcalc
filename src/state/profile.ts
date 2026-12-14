import { useEffect, useRef, useSyncExternalStore } from 'react'
import { loadJSON, saveJSON } from '../lib/storage'

/** 개인 프로필. 모두 문자열(URL 파라미터와 같은 형태)로 보관 */
export interface Profile {
  age: string
  restHr: string
  maxHr: string
  /** DistanceSelect 인코딩 (예: "10k", "c:15:km") */
  raceDist: string
  /** 초 */
  raceTime: string
}

export const EMPTY_PROFILE: Profile = { age: '', restHr: '', maxHr: '', raceDist: '10k', raceTime: '' }
const KEY = 'runcalc.profile.v1'
let cache: Profile | null = null
const listeners = new Set<() => void>()

export function getProfile(): Profile {
  if (!cache) {
    const raw = loadJSON<Partial<Profile> | null>(KEY, null)
    cache = { ...EMPTY_PROFILE, ...(raw && typeof raw === 'object' ? raw : {}) }
  }
  return cache
}

export function saveProfile(p: Profile) {
  cache = p
  saveJSON(KEY, p)
  listeners.forEach((l) => l())
}

export function useProfile(): Profile {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    getProfile,
    getProfile,
  )
}

/**
 * 페이지 첫 진입 시, 해당 칸이 비어 있으면(=URL로 값이 오지 않았으면) 프로필 값으로 채운다.
 */
export function useProfileDefaults<T extends Record<string, string>>(
  state: T,
  set: (patch: Partial<T>) => void,
  map: (p: Profile) => Partial<T> | null,
  checkKey: keyof T,
) {
  const done = useRef(false)
  useEffect(() => {
    if (done.current) return
    done.current = true
    if (state[checkKey]) return
    const patch = map(getProfile())
    if (patch && Object.values(patch).some((v) => v)) set(patch)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

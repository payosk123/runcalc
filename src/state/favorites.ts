import { useCallback, useSyncExternalStore } from 'react'
import { loadJSON, saveJSON } from '../lib/storage'

export interface Favorite {
  id: string
  name: string
  /** 계산기 경로 (예: /pace) */
  path: string
  /** 입력값 (URL 쿼리 형태) */
  params: Record<string, string>
  /** 결과 요약 텍스트 */
  summary: string
  createdAt: number
}

const KEY = 'runcalc.favorites.v1'
let cache: Favorite[] | null = null
const listeners = new Set<() => void>()

function read(): Favorite[] {
  if (cache === null) {
    const raw = loadJSON<unknown>(KEY, [])
    cache = Array.isArray(raw) ? (raw as Favorite[]).filter((f) => f && typeof f.id === 'string') : []
  }
  return cache
}

function write(list: Favorite[]) {
  cache = list
  saveJSON(KEY, list)
  listeners.forEach((l) => l())
}

export function addFavorite(f: Omit<Favorite, 'id' | 'createdAt'>): Favorite {
  const fav: Favorite = { ...f, id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, createdAt: Date.now() }
  write([fav, ...read()])
  return fav
}

export function removeFavorite(id: string) {
  write(read().filter((f) => f.id !== id))
}

export function useFavorites() {
  const list = useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    read,
    read,
  )
  const remove = useCallback((id: string) => removeFavorite(id), [])
  return { list, add: addFavorite, remove }
}

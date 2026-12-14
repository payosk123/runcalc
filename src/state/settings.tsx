import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { loadJSON, saveJSON } from '../lib/storage'
import type { Unit } from '../lib/units'

export type ThemeMode = 'system' | 'light' | 'dark'

export interface Settings {
  unit: Unit
  theme: ThemeMode
  /** Riegel 지수 k (1.03~1.10) */
  riegelK: number
  /** 심박 존 경계 % (Z1 시작 ~ Z5 끝, 6개) */
  hrZoneBounds: number[]
}

export const DEFAULT_SETTINGS: Settings = {
  unit: 'km',
  theme: 'system',
  riegelK: 1.06,
  hrZoneBounds: [50, 60, 70, 80, 90, 100],
}

const KEY = 'runcalc.settings.v1'

interface Ctx {
  settings: Settings
  update: (patch: Partial<Settings>) => void
  reset: () => void
}

const SettingsContext = createContext<Ctx | null>(null)

function sanitize(raw: Partial<Settings> | null): Settings {
  const s = { ...DEFAULT_SETTINGS, ...(raw ?? {}) }
  if (s.unit !== 'km' && s.unit !== 'mile') s.unit = 'km'
  if (!['system', 'light', 'dark'].includes(s.theme)) s.theme = 'system'
  if (!(s.riegelK >= 1.03 && s.riegelK <= 1.1)) s.riegelK = DEFAULT_SETTINGS.riegelK
  if (!Array.isArray(s.hrZoneBounds) || s.hrZoneBounds.length !== 6 || s.hrZoneBounds.some((n) => !Number.isFinite(n)))
    s.hrZoneBounds = DEFAULT_SETTINGS.hrZoneBounds
  return s
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => sanitize(loadJSON<Partial<Settings> | null>(KEY, null)))

  useEffect(() => {
    saveJSON(KEY, settings)
  }, [settings])

  const value = useMemo<Ctx>(
    () => ({
      settings,
      update: (patch) => setSettings((s) => sanitize({ ...s, ...patch })),
      reset: () => setSettings(DEFAULT_SETTINGS),
    }),
    [settings],
  )
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings(): Ctx {
  const c = useContext(SettingsContext)
  if (!c) throw new Error('SettingsProvider 필요')
  return c
}

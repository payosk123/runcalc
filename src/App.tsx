import { Link } from './components/Link'
import { Suspense, useEffect } from 'react'
import { ROUTES, MORE_PATHS } from './routes'
import { navigate, useRoute } from './state/router'
import { SettingsProvider, useSettings } from './state/settings'
import { cx } from './components/ui'
import MorePage from './pages/MorePage'
import { ThemeApplier } from './components/ThemeApplier'

const TABS = [
  { path: '/pace', label: '페이스', icon: '⏱️' },
  { path: '/vdot', label: '훈련존', icon: '🎯' },
  { path: '/interval', label: '인터벌', icon: '🔁' },
  { path: '/buildup', label: '빌드업', icon: '📈' },
  { path: '/more', label: '더보기', icon: '☰' },
]

function UnitToggle() {
  const { settings, update } = useSettings()
  const next = settings.unit === 'km' ? 'mile' : 'km'
  return (
    <button
      type="button"
      onClick={() => update({ unit: next })}
      aria-label={`거리 단위: 현재 ${settings.unit === 'km' ? 'km' : 'mile'}, 눌러서 ${next === 'km' ? 'km' : 'mile'}로 바꾸기`}
      className="min-h-11 min-w-11 rounded-xl border-2 border-white/40 px-3 text-sm font-bold text-white"
    >
      {settings.unit === 'km' ? 'km' : 'mile'} ⇄
    </button>
  )
}

function Shell() {
  const route = useRoute()
  const current = ROUTES.find((r) => r.path === route.path)
  const activeTab = TABS.find((t) => t.path === route.path) ? route.path : MORE_PATHS.includes(route.path) || route.path === '/more' ? '/more' : '/pace'
  const Page = current?.component

  useEffect(() => {
    document.title = current ? `${current.title} · RunCalc` : 'RunCalc 러닝 계산기'
  }, [current])

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-30 bg-orange-500 pt-[env(safe-area-inset-top)] shadow print:hidden">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-2">
          <button type="button" onClick={() => navigate('/pace')} className="min-h-11 text-xl font-black tracking-tight text-white">
            🏃 RunCalc
          </button>
          <UnitToggle />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-28 pt-4 print:max-w-none print:p-0">
        <Suspense fallback={<div className="p-8 text-center text-slate-500">불러오는 중…</div>}>
          {route.path === '/more' ? <MorePage /> : Page ? <Page key={route.path} /> : <MorePage />}
        </Suspense>
      </main>
      <nav
        aria-label="주요 메뉴"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-slate-700 dark:bg-slate-900/95 print:hidden"
      >
        <ul className="mx-auto grid max-w-3xl grid-cols-5">
          {TABS.map((t) => {
            const on = activeTab === t.path
            return (
              <li key={t.path}>
                <Link
                  to={t.path}
                  aria-current={on ? 'page' : undefined}
                  className={cx(
                    'relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs',
                    on ? 'font-extrabold text-orange-600 dark:text-orange-400' : 'font-medium text-slate-500 dark:text-slate-400',
                  )}
                >
                  {on && <span aria-hidden className="absolute inset-x-4 top-0 h-1 rounded-b bg-orange-500" />}
                  <span aria-hidden className="text-xl">
                    {t.icon}
                  </span>
                  {t.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}

export default function App() {
  return (
    <SettingsProvider>
      <ThemeApplier />
      <Shell />
    </SettingsProvider>
  )
}

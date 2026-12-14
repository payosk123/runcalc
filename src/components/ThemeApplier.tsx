import { useEffect } from 'react'
import { useSettings } from '../state/settings'

/** 설정의 화면 모드를 <html class="dark">에 반영. 시스템 모드는 OS 설정 변화를 따라간다. */
export function ThemeApplier() {
  const { theme } = useSettings().settings
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && !!mq?.matches)
      document.documentElement.classList.toggle('dark', dark)
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f172a' : '#f97316')
    }
    apply()
    if (theme !== 'system' || !mq) return
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme])
  return null
}

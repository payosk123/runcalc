import { useSyncExternalStore } from 'react'

const QUERY = '(pointer: coarse)'

/** 터치 위주 기기(휴대폰·태블릿)인지. 휠 피커 사용 여부 결정에 쓴다. */
export function useIsMobile(): boolean {
  return useSyncExternalStore(
    (cb) => {
      if (typeof window === 'undefined' || !window.matchMedia) return () => {}
      const mq = window.matchMedia(QUERY)
      mq.addEventListener('change', cb)
      return () => mq.removeEventListener('change', cb)
    },
    () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(QUERY).matches : false),
    () => false,
  )
}

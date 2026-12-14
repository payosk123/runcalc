import type { AnchorHTMLAttributes } from 'react'
import { navigate } from '../state/router'

/** 앱 내부 이동 링크. 기본 이동을 막고 라우터로 이동해서 sandbox iframe에서도 동작 */
export function Link({ to, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) {
  return (
    <a
      {...rest}
      href={`#${to}`}
      onClick={(e) => {
        onClick?.(e)
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
        e.preventDefault()
        navigate(to)
      }}
    />
  )
}

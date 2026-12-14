import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildHash, parseHash } from '../router'

describe('공유 링크 (URL 쿼리 인코딩)', () => {
  it('왕복', () => {
    const params = { d: 'c:12.5:km', t: '3600', name: '서울 마라톤 2027 & 친구' }
    const h = buildHash('/pace', params)
    expect(parseHash(h)).toEqual({ path: '/pace', params })
  })
  it('빈 값도 유지 (지운 값 재현)', () => {
    expect(parseHash(buildHash('/hr', { age: '' })).params).toEqual({ age: '' })
  })
  it('경로 없으면 페이스', () => expect(parseHash('').path).toBe('/pace'))
})

describe('즐겨찾기 저장소', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })
  it('추가·삭제·재로드', async () => {
    const m = new Map<string, string>()
    vi.stubGlobal('window', {
      localStorage: { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) },
    })
    const fav = await import('../favorites')
    const a = fav.addFavorite({ name: '하프 1:45', path: '/pace', params: { d: 'half', t: '6300' }, summary: 's' })
    fav.addFavorite({ name: 'b', path: '/hr', params: {}, summary: '' })
    expect(JSON.parse(m.get('runcalc.favorites.v1')!)).toHaveLength(2)
    fav.removeFavorite(a.id)
    const saved = JSON.parse(m.get('runcalc.favorites.v1')!)
    expect(saved).toHaveLength(1)
    expect(saved[0].name).toBe('b')
  })
  it('저장소가 막혀도 동작', async () => {
    vi.stubGlobal('window', {
      get localStorage() {
        throw new Error('SecurityError')
      },
    })
    const fav = await import('../favorites')
    const a = fav.addFavorite({ name: 'x', path: '/pace', params: {}, summary: '' })
    expect(a.id).toBeTruthy()
  })
})

describe('sandbox 미리보기 (history 막힘)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })
  it('history가 예외를 던져도 메모리로 이동', async () => {
    const boom = () => {
      throw new Error('SecurityError')
    }
    vi.stubGlobal('window', {
      location: { hash: '' },
      history: { pushState: boom, replaceState: boom },
      addEventListener: () => {},
      scrollTo: () => {},
    })
    const r = await import('../router')
    r.navigate('/buildup', { d: 'full', t: '10800' })
    expect(r.parseHash(r.getCurrentHash())).toEqual({ path: '/buildup', params: { d: 'full', t: '10800' } })
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadJSON, removeKey, saveJSON } from '../storage'

function fakeStorage() {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  }
}

afterEach(() => vi.unstubAllGlobals())

describe('storage', () => {
  it('window가 없어도 fallback', () => {
    expect(loadJSON('x', 1)).toBe(1)
    expect(saveJSON('x', 1)).toBe(false)
  })
  it('저장·불러오기·삭제', () => {
    vi.stubGlobal('window', { localStorage: fakeStorage() })
    expect(saveJSON('a', { n: 1 })).toBe(true)
    expect(loadJSON('a', null)).toEqual({ n: 1 })
    expect(removeKey('a')).toBe(true)
    expect(loadJSON('a', 'none')).toBe('none')
  })
  it('예외가 나도 앱이 죽지 않음', () => {
    const bad = {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {
        throw new Error('quota')
      },
      removeItem: () => {
        throw new Error('denied')
      },
    }
    vi.stubGlobal('window', { localStorage: bad })
    expect(loadJSON('a', 5)).toBe(5)
    expect(saveJSON('a', 1)).toBe(false)
    expect(removeKey('a')).toBe(false)
  })
  it('깨진 JSON은 fallback', () => {
    const s = fakeStorage()
    s.setItem('a', '{oops')
    vi.stubGlobal('window', { localStorage: s })
    expect(loadJSON('a', 7)).toBe(7)
  })
})

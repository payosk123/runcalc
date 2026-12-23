// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import BuildupPage from '../BuildupPage'
import { SettingsProvider } from '../../state/settings'
import { navigate } from '../../state/router'

beforeAll(() => {
  // jsdom에는 차트 크기 측정용 ResizeObserver가 없다
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
})
afterEach(cleanup)

function open(params: Record<string, string> = {}) {
  act(() => navigate('/buildup', params))
  render(<BuildupPage />, { wrapper: SettingsProvider })
}

describe('빌드업 페이지', () => {
  it('기본 입력으로 결과가 나온다', () => {
    open()
    expect(screen.getByRole('heading', { name: '빌드업 계산기' })).toBeTruthy()
    expect(screen.getByText('시작(/km)').parentElement!.textContent).toContain('5:10')
    expect(screen.getByText('마무리(/km)').parentElement!.textContent).toContain('4:50')
  })

  it('구간 기준을 길이로 바꾸면 길이 입력이 나온다', () => {
    open()
    fireEvent.change(screen.getByLabelText('구간 기준'), { target: { value: 'length' } })
    fireEvent.change(screen.getByLabelText('구간 길이(km)'), { target: { value: '2.5' } })
    expect(screen.queryByLabelText('구간 수')).toBeNull()
    expect(screen.getByText('7.5~10')).toBeTruthy()
  })

  it('빌드업 방식에 맞는 입력만 나온다', () => {
    open()
    expect(screen.getByLabelText('빨라짐(초/km)')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '네거티브' }))
    expect(screen.getByLabelText('후반 단축(%)')).toBeTruthy()
    expect(screen.queryByLabelText('빨라짐(초/km)')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '선형형' }))
    expect(screen.getByLabelText('시작 페이스 분')).toBeTruthy()
    expect(screen.getByLabelText('마무리 페이스 분')).toBeTruthy()
  })

  it('방식을 고르면 설명이 바뀌고, 포지티브는 마무리가 더 느리다', () => {
    open()
    expect(screen.getByText(/정한 초만큼 일정하게/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '포지티브' }))
    expect(screen.queryByText(/정한 초만큼 일정하게/)).toBeNull()
    expect(screen.getByText(/후반 저하를 예상한 계획용/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText('후반 저하(%)'), { target: { value: '10' } })
    expect(screen.getByText('시작(/km)').parentElement!.textContent).toContain('4:46')
    expect(screen.getByText('마무리(/km)').parentElement!.textContent).toContain('5:14')
    fireEvent.change(screen.getByLabelText('후반 저하(%)'), { target: { value: '100' } })
    expect(screen.getByText(/100%보다 작아야/)).toBeTruthy()
  })
})

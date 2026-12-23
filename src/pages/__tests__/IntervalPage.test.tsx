// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import IntervalPage from '../IntervalPage'
import { SettingsProvider } from '../../state/settings'
import { navigate } from '../../state/router'

afterEach(cleanup)

function open(params: Record<string, string> = {}) {
  act(() => navigate('/interval', params))
  render(
    <SettingsProvider>
      <IntervalPage />
    </SettingsProvider>,
  )
}

describe('인터벌 페이지', () => {
  it('거리 버튼은 400·800·1000·2000m와 직접입력', () => {
    open()
    const labels = within(screen.getByRole('group', { name: '인터벌 거리' }))
      .getAllByRole('button')
      .map((b) => b.textContent!.replace('✓ ', ''))
    expect(labels).toEqual(['400m', '800m', '1000m', '2000m', '직접입력'])
  })

  it('입력 항목이 모두 결과 카드보다 위에 있다', () => {
    open()
    const result = screen.getByRole('heading', { name: '400m × 10회' })
    const inputs = [
      screen.getByRole('group', { name: '인터벌 거리' }),
      screen.getByRole('group', { name: '기준 모드' }),
      screen.getByLabelText('목표 페이스 분'),
      ...['반복(회)', '휴식 방식', '조깅(m)', '조깅 페이스 분', '레인'].map((l) => screen.getByLabelText(l)),
      screen.getByText('워밍업 · 쿨다운 (선택)'),
    ]
    for (const el of inputs) expect(el.compareDocumentPosition(result) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('휴식 방식과 레인을 목록에서 바꾼다', () => {
    open()
    expect((screen.getByLabelText('휴식 방식') as HTMLSelectElement).value).toBe('jog')
    fireEvent.change(screen.getByLabelText('휴식 방식'), { target: { value: 'time' } })
    expect(screen.getByLabelText('휴식(초)')).toBeTruthy()
    expect(screen.queryByLabelText('조깅 페이스 분')).toBeNull()
    fireEvent.change(screen.getByLabelText('레인'), { target: { value: '3' } })
    expect(screen.getByText(/^3레인: /)).toBeTruthy()
  })

  it('페이스가 비어도 결과 카드 자리는 남는다', () => {
    open({ p: '' })
    expect(screen.getByRole('heading', { name: '400m × 10회' })).toBeTruthy()
    expect(screen.getAllByText('–').length).toBe(6)
  })

  it('버튼에서 빠진 거리의 예전 링크는 직접입력으로 열린다', () => {
    open({ rm: '600', n: '5' })
    const input = screen.getByLabelText('인터벌 거리 직접입력 (m)') as HTMLInputElement
    expect(input.value).toBe('600')
    expect(screen.getByRole('heading', { name: '600m × 5회' })).toBeTruthy()
    fireEvent.change(input, { target: { value: '1200' } })
    expect(screen.getByRole('heading', { name: '1200m × 5회' })).toBeTruthy()
  })

  it('반복 횟수를 지워도 1회 기준 결과는 남는다', () => {
    open()
    fireEvent.change(screen.getByLabelText('반복(회)'), { target: { value: '' } })
    expect(screen.getByRole('heading', { name: '400m' })).toBeTruthy()
    expect(screen.getByText('반복 횟수는 1 이상의 정수로 입력하세요')).toBeTruthy()
    expect(screen.queryByText('총 훈련')).toBeNull()
  })
})

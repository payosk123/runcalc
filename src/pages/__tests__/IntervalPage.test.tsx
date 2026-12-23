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
  it('거리 버튼은 200·400·800·1000·2000m와 직접입력', () => {
    open()
    const labels = within(screen.getByRole('group', { name: '인터벌 거리' }))
      .getAllByRole('button')
      .map((b) => b.textContent!.replace('✓ ', ''))
    expect(labels).toEqual(['200m', '400m', '800m', '1000m', '2000m', '직접입력'])
  })

  it('인터벌 거리 → 레인 → 결과 → 기준 → 반복 횟수 순서로 나온다', () => {
    open()
    const order = [
      screen.getByRole('group', { name: '인터벌 거리' }),
      screen.getByRole('group', { name: '레인 선택' }),
      screen.getByRole('heading', { name: '400m × 10회' }),
      screen.getByRole('group', { name: '기준 모드' }),
      screen.getByLabelText('반복 횟수'),
    ]
    for (let i = 1; i < order.length; i++)
      expect(order[i - 1].compareDocumentPosition(order[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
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
    fireEvent.change(screen.getByLabelText('반복 횟수'), { target: { value: '' } })
    expect(screen.getByRole('heading', { name: '400m' })).toBeTruthy()
    expect(screen.getByText('반복 횟수는 1 이상의 정수로 입력하세요')).toBeTruthy()
    expect(screen.queryByText('총 훈련')).toBeNull()
  })
})

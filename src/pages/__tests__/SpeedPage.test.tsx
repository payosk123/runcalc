// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import SpeedPage from '../SpeedPage'
import { SettingsProvider } from '../../state/settings'
import { navigate } from '../../state/router'

afterEach(cleanup)

describe('트레드밀 예상 칼로리', () => {
  it('체중을 넣어야 결과가 나오고 경사도를 반영한다', () => {
    act(() => navigate('/speed', {}))
    render(<SpeedPage />, { wrapper: SettingsProvider })
    expect(screen.getByText(/체중을 입력하면/)).toBeTruthy()
    expect(screen.queryByText(/참고용/)).toBeNull()
    fireEvent.change(screen.getByLabelText('체중(kg)'), { target: { value: '70' } })
    expect(screen.getByText('약 457')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('경사도(%)'), { target: { value: '5' } })
    expect(screen.getByText('약 551')).toBeTruthy()
  })
})

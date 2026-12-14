// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { TimeInput } from '../TimeInput'

afterEach(cleanup)

describe('TimeInput 숫자 고르기·자동 이동', () => {
  it('목록에서 시·분·초를 각각 고름', () => {
    const onChange = vi.fn()
    render(<TimeInput label="목표 시간" value={null} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText('목표 시간 시 목록에서 고르기'), { target: { value: '1' } })
    expect(onChange).toHaveBeenLastCalledWith(3600)
    fireEvent.change(screen.getByLabelText('목표 시간 분 목록에서 고르기'), { target: { value: '45' } })
    expect(onChange).toHaveBeenLastCalledWith(6300)
    fireEvent.change(screen.getByLabelText('목표 시간 초 목록에서 고르기'), { target: { value: '30' } })
    expect(onChange).toHaveBeenLastCalledWith(6330)
    expect((screen.getByLabelText('목표 시간 초') as HTMLInputElement).value).toBe('30')
  })
  it('분 두 자리 입력하면 초 칸으로 이동', () => {
    render(<TimeInput label="T" value={null} onChange={() => {}} />)
    const m = screen.getByLabelText('T 분') as HTMLInputElement
    m.focus()
    fireEvent.change(m, { target: { value: '45' } })
    expect(document.activeElement).toBe(screen.getByLabelText('T 초'))
  })
  it('목록 값은 입력값을 따라감', () => {
    render(<TimeInput label="T" value={6300} onChange={() => {}} />)
    expect((screen.getByLabelText('T 분 목록에서 고르기') as HTMLSelectElement).value).toBe('45')
  })
})

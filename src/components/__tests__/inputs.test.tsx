// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { TimeInput } from '../TimeInput'
import { PaceInput } from '../PaceInput'
import { DistanceSelect } from '../DistanceSelect'
import { SettingsProvider } from '../../state/settings'
import { DEFAULT_DISTANCE, distanceToKm, type DistanceValue } from '../../lib/distance'

afterEach(cleanup)

function seg(label: string) {
  return screen.getByLabelText(label) as HTMLInputElement
}

describe('TimeInput (데스크톱)', () => {
  it('시·분·초 칸 입력', () => {
    const onChange = vi.fn()
    render(<TimeInput label="목표 시간" value={null} onChange={onChange} />)
    fireEvent.change(seg('목표 시간 시'), { target: { value: '1' } })
    fireEvent.change(seg('목표 시간 분'), { target: { value: '45' } })
    expect(onChange).toHaveBeenLastCalledWith(6300)
  })
  it('"1:45:00" 타이핑', () => {
    const onChange = vi.fn()
    render(<TimeInput label="목표 시간" value={null} onChange={onChange} />)
    fireEvent.change(seg('목표 시간 시'), { target: { value: '1:45:00' } })
    expect(onChange).toHaveBeenLastCalledWith(6300)
    expect(seg('목표 시간 분').value).toBe('45')
  })
  it('"45:00" 타이핑', () => {
    const onChange = vi.fn()
    render(<TimeInput label="T" value={null} onChange={onChange} />)
    fireEvent.change(seg('T 분'), { target: { value: '45:00' } })
    expect(onChange).toHaveBeenLastCalledWith(2700)
  })
  it('분 60 이상은 오류', () => {
    const onChange = vi.fn()
    render(<TimeInput label="T" value={null} onChange={onChange} />)
    fireEvent.change(seg('T 분'), { target: { value: '75' } })
    expect(onChange).toHaveBeenLastCalledWith(null)
    expect(screen.getByRole('alert').textContent).toContain('0~59')
  })
  it('외부 값 반영', () => {
    function W() {
      const [v, setV] = useState<number | null>(100)
      return (
        <>
          <TimeInput label="T" value={v} onChange={setV} />
          <button onClick={() => setV(10800)}>set</button>
        </>
      )
    }
    render(<W />)
    fireEvent.click(screen.getByText('set'))
    expect(seg('T 시').value).toBe('3')
  })
})

describe('PaceInput', () => {
  it('4:30 → 270초/km, 비현실 경고', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <SettingsProvider>
        <PaceInput label="페이스" value={null} onChange={onChange} />
      </SettingsProvider>,
    )
    fireEvent.change(seg('페이스 분'), { target: { value: '4:30' } })
    expect(onChange).toHaveBeenLastCalledWith(270)
    rerender(
      <SettingsProvider>
        <PaceInput label="페이스" value={50} onChange={onChange} />
      </SettingsProvider>,
    )
    expect(screen.getByRole('alert').textContent).toContain('1:00/km')
  })
})

describe('DistanceSelect', () => {
  it('프리셋과 직접입력', () => {
    let last: DistanceValue = DEFAULT_DISTANCE
    function W() {
      const [v, setV] = useState<DistanceValue>(DEFAULT_DISTANCE)
      last = v
      return <DistanceSelect value={v} onChange={setV} />
    }
    render(
      <SettingsProvider>
        <W />
      </SettingsProvider>,
    )
    fireEvent.click(screen.getByText('하프'))
    expect(distanceToKm(last)).toBe(21.0975)
    fireEvent.click(screen.getByText('직접입력'))
    fireEvent.change(screen.getByLabelText('직접입력 거리'), { target: { value: '1500' } })
    fireEvent.click(screen.getByText('m'))
    expect(distanceToKm(last)).toBe(1.5)
    fireEvent.change(screen.getByLabelText('직접입력 거리'), { target: { value: '0' } })
    expect(screen.getByRole('alert').textContent).toContain('0보다')
  })
})

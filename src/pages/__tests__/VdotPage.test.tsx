// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import IntervalPage from '../IntervalPage'
import VdotPage from '../VdotPage'
import { SettingsProvider } from '../../state/settings'
import { getCurrentHash, navigate, parseHash } from '../../state/router'
import { calcInterval } from '../../lib/interval'
import { formatLap } from '../../lib/format'
import { calcVdot, intervalSuggestions, trainingPaces } from '../../lib/vdot'

afterEach(cleanup)

describe('추천 인터벌 → 인터벌 계산기', () => {
  // 40분: 200m 휴식만, 50분: 800·1000m는 400m 휴식, 70분: 걷기 포함
  for (const min of [40, 50, 70])
    it(`10km ${min}분: 휴식이 조깅으로, 추천 휴식 시간과 같게 채워진다`, () => {
      const sugg = intervalSuggestions(trainingPaces(calcVdot(10, min * 60)))
      sugg.forEach((g, i) => {
        act(() => navigate('/vdot', { d: '10k', t: String(min * 60) }))
        const vdot = render(<VdotPage />, { wrapper: SettingsProvider })
        fireEvent.click(screen.getAllByRole('button', { name: '인터벌 계산기 →' })[i])
        vdot.unmount()

        const p = parseHash(getCurrentHash()).params
        expect(p).toMatchObject({ rm: String(g.meters), rest: 'jog', jm: String(g.jogs[0].meters), rs: String(g.restSec) })
        const r = calcInterval({
          repMeters: g.meters,
          paceSecPerKm: g.pace,
          reps: g.reps[0],
          rest: { type: 'jog', meters: Number(p.jm), paceSecPerKm: Number(p.jp) },
        })!
        expect(r.restSecEach).toBeCloseTo(g.restSec, 2)

        const interval = render(<IntervalPage />, { wrapper: SettingsProvider })
        expect(screen.getByText(`휴식·${g.jogs[0].meters}m ${g.jogs[0].walk ? '걷기' : '조깅'}`).parentElement!.textContent).toContain(formatLap(g.restSec))
        interval.unmount()
      })
    })
})

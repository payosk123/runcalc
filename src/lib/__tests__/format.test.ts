import { describe, expect, it } from 'vitest'
import {
  formatDistance,
  formatLap,
  formatPace,
  formatSpeed,
  formatTime,
  hmsToSeconds,
  parsePace,
  parseTime,
  secondsToHms,
} from '../format'

describe('parseTime', () => {
  it('h:mm:ss', () => expect(parseTime('1:45:00')).toBe(6300))
  it('mm:ss', () => expect(parseTime('45:00')).toBe(2700))
  it('초만', () => expect(parseTime('90')).toBe(90))
  it('소수 초', () => expect(parseTime('0:48.5')).toBe(48.5))
  it('앞 단위는 60 이상 허용', () => expect(parseTime('75:30')).toBe(4530))
  it('분·초 60 이상은 거부', () => {
    expect(parseTime('1:60:00')).toBeNull()
    expect(parseTime('45:60')).toBeNull()
  })
  it('빈 값·잘못된 값', () => {
    expect(parseTime('')).toBeNull()
    expect(parseTime('abc')).toBeNull()
    expect(parseTime('1:2:3:4')).toBeNull()
    expect(parseTime('-5:00')).toBeNull()
    expect(parseTime('1::00')).toBeNull()
    expect(parseTime('1.5:00')).toBeNull()
  })
  it('0은 0', () => expect(parseTime('0:00')).toBe(0))
})

describe('hmsToSeconds / secondsToHms', () => {
  it('왕복', () => {
    expect(hmsToSeconds(3, 0, 0)).toBe(10800)
    expect(secondsToHms(10800)).toEqual({ h: 3, m: 0, s: 0 })
    expect(secondsToHms(6299.6)).toEqual({ h: 1, m: 45, s: 0 })
  })
  it('범위 밖은 null', () => {
    expect(hmsToSeconds(0, 60, 0)).toBeNull()
    expect(hmsToSeconds(0, 0, 60)).toBeNull()
    expect(hmsToSeconds(-1, 0, 0)).toBeNull()
  })
})

describe('formatTime', () => {
  it('1시간 이상 h:mm:ss', () => expect(formatTime(10800)).toBe('3:00:00'))
  it('1시간 미만 mm:ss', () => expect(formatTime(2700)).toBe('45:00'))
  it('반올림은 표시할 때만', () => expect(formatTime(59.6)).toBe('01:00'))
  it('반올림으로 시간 단위 올림', () => expect(formatTime(3599.7)).toBe('1:00:00'))
  it('소수점', () => expect(formatTime(48.04, 1)).toBe('00:48.0'))
  it('NaN', () => expect(formatTime(NaN)).toBe('--:--'))
  it('매우 긴 시간', () => expect(formatTime(100 * 3600 + 61)).toBe('100:01:01'))
})

describe('formatLap', () => {
  it('짧은 구간', () => {
    expect(formatLap(48)).toBe('0:48')
    expect(formatLap(96)).toBe('1:36')
    expect(formatLap(59.95, 1)).toBe('1:00.0')
  })
})

describe('formatPace / parsePace', () => {
  it('4:30 /km', () => expect(formatPace(270)).toBe('4:30 /km'))
  it('반올림 시 60초가 되지 않음', () => expect(formatPace(269.7)).toBe('4:30 /km'))
  it('mile 표시', () => expect(formatPace(300, 'mile')).toBe('8:03 /mi'))
  it('소수점', () => expect(formatPace(298.613, 'km', false, 1)).toBe('4:58.6'))
  it('parsePace', () => {
    expect(parsePace('4:30')).toBe(270)
    expect(parsePace('4')).toBeNull()
    expect(parsePace('4:75')).toBeNull()
  })
  it('0 이하 페이스', () => expect(formatPace(0)).toBe('-:-- /km'))
})

describe('formatSpeed', () => {
  it('소수점 1자리', () => expect(formatSpeed(13.333)).toBe('13.3 km/h'))
  it('mph', () => expect(formatSpeed(16.09344, 'mile')).toBe('10.0 mph'))
})

describe('formatDistance', () => {
  it('정수와 소수', () => {
    expect(formatDistance(5)).toBe('5')
    expect(formatDistance(21.0975)).toBe('21.098')
    expect(formatDistance(42.195)).toBe('42.195')
  })
})

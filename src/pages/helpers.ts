/** 페이지 공용: URL 쿼리 문자열 ↔ 숫자 */
export function num(s: string | undefined | null): number | null {
  if (s == null || s.trim() === '') return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

export function str(n: number | null | undefined, digits = 3): string {
  if (n == null || !Number.isFinite(n)) return ''
  return String(Number(n.toFixed(digits)))
}

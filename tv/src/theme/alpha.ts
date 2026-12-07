/** A #rrggbb token with an opacity, as #rrggbbaa (the frames use tokens at 8 %, 12 %, 22 %, 45 % ...). */
export function withAlpha(hex: string, opacity: number): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`Expected #rrggbb, got ${hex}`)
  const alpha = Math.round(Math.min(1, Math.max(0, opacity)) * 255)
  return `${hex}${alpha.toString(16).padStart(2, '0')}`
}

const HEX_6_RE = /^#[0-9A-Fa-f]{6}$/;

export function withAlpha(hex: string, alphaHex: string): string {
  if (HEX_6_RE.test(hex)) return `${hex}${alphaHex}`;
  return hex;
}

/**
 * Produces an opaque 6-digit hex by alpha-blending `tintHex` over `baseHex`.
 * Prefer this over `withAlpha` on surfaces that also apply Android `elevation`,
 * because translucent backgrounds with elevation render an inner shadow box on Android.
 */
export function blendHex(baseHex: string, tintHex: string, ratio: number): string {
  if (!HEX_6_RE.test(baseHex) || !HEX_6_RE.test(tintHex)) return baseHex;
  const clamped = Math.max(0, Math.min(1, ratio));
  const mixChannel = (offset: number): string => {
    const base = parseInt(baseHex.slice(offset, offset + 2), 16);
    const tint = parseInt(tintHex.slice(offset, offset + 2), 16);
    return Math.round(base + (tint - base) * clamped)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${mixChannel(1)}${mixChannel(3)}${mixChannel(5)}`.toUpperCase();
}

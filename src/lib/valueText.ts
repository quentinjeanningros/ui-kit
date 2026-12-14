const SPOKEN_UNITS: Record<string, string> = { "°": " degrees", "%": "%" };

/** Value for aria-valuetext: "45 degrees", "64%", "128 px", "1.00 ×". */
export function valueText(formatted: string, unit?: string): string {
  if (!unit) return formatted;
  return formatted + (SPOKEN_UNITS[unit] ?? ` ${unit}`);
}

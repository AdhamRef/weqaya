/*
  Phone-number helpers shared by the client phone input and the server auth.
  Numbers are stored in a compact E.164-ish form ("+201012345678") so lookups
  and uniqueness are stable regardless of how the user typed them.

  The audience is Egypt-first, so Egypt (🇪🇬 +20) is the default country; a small
  curated list of nearby countries covers the rest.
*/

export interface Country {
  /** ISO-3166 alpha-2, used as a stable key. */
  code: string;
  /** Arabic display name. */
  name: string;
  /** International dialling code, with leading "+". */
  dial: string;
  /** Flag emoji. */
  flag: string;
}

export const COUNTRIES: Country[] = [
  { code: "EG", name: "مصر", dial: "+20", flag: "🇪🇬" },
  { code: "SA", name: "السعودية", dial: "+966", flag: "🇸🇦" },
  { code: "AE", name: "الإمارات", dial: "+971", flag: "🇦🇪" },
  { code: "KW", name: "الكويت", dial: "+965", flag: "🇰🇼" },
  { code: "QA", name: "قطر", dial: "+974", flag: "🇶🇦" },
  { code: "BH", name: "البحرين", dial: "+973", flag: "🇧🇭" },
  { code: "OM", name: "عُمان", dial: "+968", flag: "🇴🇲" },
  { code: "JO", name: "الأردن", dial: "+962", flag: "🇯🇴" },
  { code: "LB", name: "لبنان", dial: "+961", flag: "🇱🇧" },
  { code: "IQ", name: "العراق", dial: "+964", flag: "🇮🇶" },
  { code: "SD", name: "السودان", dial: "+249", flag: "🇸🇩" },
  { code: "LY", name: "ليبيا", dial: "+218", flag: "🇱🇾" },
  { code: "MA", name: "المغرب", dial: "+212", flag: "🇲🇦" },
  { code: "DZ", name: "الجزائر", dial: "+213", flag: "🇩🇿" },
  { code: "TN", name: "تونس", dial: "+216", flag: "🇹🇳" },
  { code: "TR", name: "تركيا", dial: "+90", flag: "🇹🇷" },
  { code: "GB", name: "بريطانيا", dial: "+44", flag: "🇬🇧" },
  { code: "US", name: "أمريكا", dial: "+1", flag: "🇺🇸" },
];

/** Egypt — the default country for every phone field. */
export const DEFAULT_COUNTRY: Country = COUNTRIES[0];

export function digitsOnly(value: string): string {
  return (value ?? "").replace(/\D/g, "");
}

/**
 * Compose an E.164 number from a country dial code + the national part the
 * user typed. Leading zeros on the national part (Egyptian "01…") are dropped.
 * Returns "" when there is no national number yet — so an empty field stays
 * empty rather than becoming a bare country code.
 */
export function toE164(dial: string, national: string): string {
  const n = digitsOnly(national).replace(/^0+/, "");
  if (!n) return "";
  return "+" + digitsOnly(dial) + n;
}

/** Normalize any user-entered phone to the stored E.164-ish form. */
export function normalizePhone(raw: string): string {
  const s = (raw ?? "").trim();
  if (s.startsWith("+")) {
    const d = digitsOnly(s);
    return d ? "+" + d : "";
  }
  const d = digitsOnly(s).replace(/^0+/, "");
  if (!d) return "";
  // A bare local number is assumed to be in the default country (Egypt).
  return "+" + digitsOnly(DEFAULT_COUNTRY.dial) + d;
}

/** A phone looks valid when it has a sane number of digits (8–15, E.164). */
export function isValidPhone(raw: string): boolean {
  const d = digitsOnly(raw);
  return d.length >= 8 && d.length <= 15;
}

/**
 * Split a stored number back into { country, national } for editing — matching
 * the longest dial code first so "+971…" isn't mistaken for "+9…".
 */
export function parsePhone(full?: string): { country: Country; national: string } {
  const s = (full ?? "").trim();
  if (s.startsWith("+")) {
    const digits = digitsOnly(s);
    const match = [...COUNTRIES]
      .sort((a, b) => b.dial.length - a.dial.length)
      .find((c) => digits.startsWith(digitsOnly(c.dial)));
    if (match) {
      return { country: match, national: digits.slice(digitsOnly(match.dial).length) };
    }
  }
  return { country: DEFAULT_COUNTRY, national: digitsOnly(s).replace(/^0+/, "") };
}

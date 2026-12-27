/*
  Phone-number helpers shared by the client phone input and the server auth.
  Numbers are stored in a compact E.164-ish form ("+201012345678") so lookups
  and uniqueness are stable regardless of how the user typed them.

  The audience is Egypt-first, so Egypt (🇪🇬 +20) is the default country. Every Arab
  country comes next, then where Muslims and Arabs live most.

  A leading zero is dropped from what people type, so a country whose mobile numbers
  really start with one (Ivory Coast, Gabon) can't be added without changing that.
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
  { code: "PS", name: "فلسطين", dial: "+970", flag: "🇵🇸" },
  { code: "SY", name: "سوريا", dial: "+963", flag: "🇸🇾" },
  { code: "JO", name: "الأردن", dial: "+962", flag: "🇯🇴" },
  { code: "LB", name: "لبنان", dial: "+961", flag: "🇱🇧" },
  { code: "IQ", name: "العراق", dial: "+964", flag: "🇮🇶" },
  { code: "YE", name: "اليمن", dial: "+967", flag: "🇾🇪" },
  { code: "SD", name: "السودان", dial: "+249", flag: "🇸🇩" },
  { code: "LY", name: "ليبيا", dial: "+218", flag: "🇱🇾" },
  { code: "TN", name: "تونس", dial: "+216", flag: "🇹🇳" },
  { code: "DZ", name: "الجزائر", dial: "+213", flag: "🇩🇿" },
  { code: "MA", name: "المغرب", dial: "+212", flag: "🇲🇦" },
  { code: "MR", name: "موريتانيا", dial: "+222", flag: "🇲🇷" },
  { code: "SO", name: "الصومال", dial: "+252", flag: "🇸🇴" },
  { code: "DJ", name: "جيبوتي", dial: "+253", flag: "🇩🇯" },
  { code: "KM", name: "جزر القمر", dial: "+269", flag: "🇰🇲" },
  { code: "TR", name: "تركيا", dial: "+90", flag: "🇹🇷" },
  { code: "MY", name: "ماليزيا", dial: "+60", flag: "🇲🇾" },
  { code: "ID", name: "إندونيسيا", dial: "+62", flag: "🇮🇩" },
  { code: "PK", name: "باكستان", dial: "+92", flag: "🇵🇰" },
  { code: "IN", name: "الهند", dial: "+91", flag: "🇮🇳" },
  { code: "BD", name: "بنغلاديش", dial: "+880", flag: "🇧🇩" },
  { code: "AF", name: "أفغانستان", dial: "+93", flag: "🇦🇫" },
  { code: "IR", name: "إيران", dial: "+98", flag: "🇮🇷" },
  { code: "UZ", name: "أوزبكستان", dial: "+998", flag: "🇺🇿" },
  { code: "AZ", name: "أذربيجان", dial: "+994", flag: "🇦🇿" },
  { code: "BN", name: "بروناي", dial: "+673", flag: "🇧🇳" },
  { code: "MV", name: "المالديف", dial: "+960", flag: "🇲🇻" },
  { code: "SG", name: "سنغافورة", dial: "+65", flag: "🇸🇬" },
  { code: "LK", name: "سريلانكا", dial: "+94", flag: "🇱🇰" },
  { code: "NG", name: "نيجيريا", dial: "+234", flag: "🇳🇬" },
  { code: "SN", name: "السنغال", dial: "+221", flag: "🇸🇳" },
  { code: "ML", name: "مالي", dial: "+223", flag: "🇲🇱" },
  { code: "NE", name: "النيجر", dial: "+227", flag: "🇳🇪" },
  { code: "TD", name: "تشاد", dial: "+235", flag: "🇹🇩" },
  { code: "GN", name: "غينيا", dial: "+224", flag: "🇬🇳" },
  { code: "SS", name: "جنوب السودان", dial: "+211", flag: "🇸🇸" },
  { code: "ER", name: "إريتريا", dial: "+291", flag: "🇪🇷" },
  { code: "ET", name: "إثيوبيا", dial: "+251", flag: "🇪🇹" },
  { code: "KE", name: "كينيا", dial: "+254", flag: "🇰🇪" },
  { code: "TZ", name: "تنزانيا", dial: "+255", flag: "🇹🇿" },
  { code: "UG", name: "أوغندا", dial: "+256", flag: "🇺🇬" },
  { code: "GH", name: "غانا", dial: "+233", flag: "🇬🇭" },
  { code: "ZA", name: "جنوب أفريقيا", dial: "+27", flag: "🇿🇦" },
  { code: "BA", name: "البوسنة والهرسك", dial: "+387", flag: "🇧🇦" },
  { code: "AL", name: "ألبانيا", dial: "+355", flag: "🇦🇱" },
  { code: "XK", name: "كوسوفو", dial: "+383", flag: "🇽🇰" },
  { code: "DE", name: "ألمانيا", dial: "+49", flag: "🇩🇪" },
  { code: "FR", name: "فرنسا", dial: "+33", flag: "🇫🇷" },
  { code: "GB", name: "بريطانيا", dial: "+44", flag: "🇬🇧" },
  { code: "IT", name: "إيطاليا", dial: "+39", flag: "🇮🇹" },
  { code: "ES", name: "إسبانيا", dial: "+34", flag: "🇪🇸" },
  { code: "NL", name: "هولندا", dial: "+31", flag: "🇳🇱" },
  { code: "BE", name: "بلجيكا", dial: "+32", flag: "🇧🇪" },
  { code: "SE", name: "السويد", dial: "+46", flag: "🇸🇪" },
  { code: "NO", name: "النرويج", dial: "+47", flag: "🇳🇴" },
  { code: "DK", name: "الدنمارك", dial: "+45", flag: "🇩🇰" },
  { code: "FI", name: "فنلندا", dial: "+358", flag: "🇫🇮" },
  { code: "AT", name: "النمسا", dial: "+43", flag: "🇦🇹" },
  { code: "CH", name: "سويسرا", dial: "+41", flag: "🇨🇭" },
  { code: "IE", name: "أيرلندا", dial: "+353", flag: "🇮🇪" },
  { code: "PT", name: "البرتغال", dial: "+351", flag: "🇵🇹" },
  { code: "GR", name: "اليونان", dial: "+30", flag: "🇬🇷" },
  { code: "CY", name: "قبرص", dial: "+357", flag: "🇨🇾" },
  { code: "MT", name: "مالطا", dial: "+356", flag: "🇲🇹" },
  { code: "PL", name: "بولندا", dial: "+48", flag: "🇵🇱" },
  { code: "RO", name: "رومانيا", dial: "+40", flag: "🇷🇴" },
  { code: "HU", name: "المجر", dial: "+36", flag: "🇭🇺" },
  { code: "CZ", name: "التشيك", dial: "+420", flag: "🇨🇿" },
  { code: "UA", name: "أوكرانيا", dial: "+380", flag: "🇺🇦" },
  { code: "RU", name: "روسيا", dial: "+7", flag: "🇷🇺" },
  { code: "US", name: "أمريكا", dial: "+1", flag: "🇺🇸" },
  { code: "CA", name: "كندا", dial: "+1", flag: "🇨🇦" },
  { code: "BR", name: "البرازيل", dial: "+55", flag: "🇧🇷" },
  { code: "MX", name: "المكسيك", dial: "+52", flag: "🇲🇽" },
  { code: "AR", name: "الأرجنتين", dial: "+54", flag: "🇦🇷" },
  { code: "AU", name: "أستراليا", dial: "+61", flag: "🇦🇺" },
  { code: "NZ", name: "نيوزيلندا", dial: "+64", flag: "🇳🇿" },
  { code: "CN", name: "الصين", dial: "+86", flag: "🇨🇳" },
  { code: "JP", name: "اليابان", dial: "+81", flag: "🇯🇵" },
  { code: "KR", name: "كوريا الجنوبية", dial: "+82", flag: "🇰🇷" },
  { code: "TH", name: "تايلاند", dial: "+66", flag: "🇹🇭" },
  { code: "PH", name: "الفلبين", dial: "+63", flag: "🇵🇭" },
];

/** Egypt — the default country for every phone field. */
export const DEFAULT_COUNTRY: Country = COUNTRIES[0];

/** The countries whose name or code matches what was typed: any spelling of alef, taa and yaa, any digits. */
export function findCountries(query: string): Country[] {
  const name = plainName(query);
  const code = latinDigits(query).replace(/\D/g, "").replace(/^0+/, "");
  if (!name && !code) return COUNTRIES;
  return COUNTRIES.filter((c) => (code ? c.dial.slice(1).startsWith(code) : plainName(c.name).includes(name)));
}

const latinDigits = (s: string) => s.replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 15));
const plainName = (s: string) =>
  s
    .replace(/[\u064B-\u0652\s]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/^ال/, "");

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
 * The number someone wants to be reached on, when it isn't their account's. Null
 * means the account's own: nothing was written, it is the same, or it is no number.
 */
export function otherPhone(input: unknown, account: string): string | null {
  const phone = typeof input === "string" ? normalizePhone(input.slice(0, 40)) : "";
  return isValidPhone(phone) && phone !== normalizePhone(account) ? phone : null;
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

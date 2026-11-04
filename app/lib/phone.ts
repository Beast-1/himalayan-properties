/**
 * Phone numbers on the Contact form. Enquiries come from India, so +91 is fixed and the
 * visitor types only the 10-digit mobile number. Shared by the form and the server.
 */

export const COUNTRY_CODE = "+91";

export type PhoneResult = { ok: true; value: string } | { ok: false; error: string };

/** Digits only, with a pasted +91 / 91 or a leading 0 dropped. Not shortened, so extra digits still show up as an error. */
function nationalDigits(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

/** For the input box while typing: cleaned up and stopped at 10 digits. */
export function cleanIndianNumber(value: string): string {
  return nationalDigits(value).slice(0, 10);
}

/** Checks a 10-digit Indian mobile number (starts 6-9) and returns it as "+91 9876543210". */
export function parsePhone(number: unknown): PhoneResult {
  const raw = typeof number === "string" ? number.trim() : "";
  if (!raw) return { ok: false, error: "Phone number is required." };
  if (/[^0-9\s().+-]/.test(raw)) return { ok: false, error: "Use digits only in the phone number." };

  const digits = nationalDigits(raw);
  if (!/^[6-9][0-9]{9}$/.test(digits)) return { ok: false, error: "Enter a 10-digit mobile number." };
  return { ok: true, value: `${COUNTRY_CODE} ${digits}` };
}

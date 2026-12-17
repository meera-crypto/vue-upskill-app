/**
 * Shared checkout / auth field checks.
 * Returns an error string, or "" when the value is fine.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value: string): string {
  const email = value.trim();
  if (!email) return "Email is required.";
  if (!EMAIL_RE.test(email)) return "Enter a valid email address.";
  return "";
}

export function validatePassword(value: string): string {
  if (!value) return "Password is required.";
  if (value.length < 8) return "Password must be at least 8 characters.";
  return "";
}

export function validateRequired(value: string, label: string): string {
  if (!value.trim()) return `${label} is required.`;
  return "";
}

export function validatePostalCode(value: string): string {
  const code = value.trim();
  if (!code) return "Postal code is required.";
  if (code.length < 3) return "Enter a valid postal code.";
  return "";
}

export function validatePhone(value: string, required = false): string {
  const phone = value.trim();
  if (!phone) return required ? "Phone is required." : "";
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return "Enter a valid phone number.";
  return "";
}

/** Demo card number — digits only, 13–19 length (Luhn not required for demo). */
export function validateCardNumber(value: string): string {
  const digits = value.replace(/\s+/g, "");
  if (!digits) return "Card number is required.";
  if (!/^\d{13,19}$/.test(digits)) return "Enter a valid card number.";
  return "";
}

export function validateCardExpiry(value: string): string {
  const raw = value.trim();
  if (!raw) return "Expiry is required.";
  const match = raw.match(/^(\d{2})\s*\/\s*(\d{2})$/);
  if (!match) return "Use MM/YY format.";
  const month = Number(match[1]);
  const year = Number(match[2]);
  if (month < 1 || month > 12) return "Enter a valid month.";
  const now = new Date();
  const currentYear = now.getFullYear() % 100;
  const currentMonth = now.getMonth() + 1;
  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return "Card has expired.";
  }
  return "";
}

export function validateCardCvc(value: string): string {
  const digits = value.trim();
  if (!digits) return "CVC is required.";
  if (!/^\d{3,4}$/.test(digits)) return "Enter a 3–4 digit CVC.";
  return "";
}

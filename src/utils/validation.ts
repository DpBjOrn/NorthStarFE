export type ValidationResult = { valid: true } | { valid: false; message: string };

const codePattern = /^[A-Z][A-Z0-9_]{1,49}$/;
const idPattern = /^[A-Za-z0-9_-]{2,64}$/;

export const trim = (value: string) => value.trim();
export const isCode = (value: string) => codePattern.test(trim(value));
export const isIdentifier = (value: string) => idPattern.test(trim(value));
export const isNonEmpty = (value: string, min = 1, max = 250) => {
  const length = trim(value).length;
  return length >= min && length <= max;
};
export const isMoney = (value: number, minimum = 0) => Number.isFinite(value) && value >= minimum && Number.isFinite(Math.round(value * 100));
export const isPositiveInteger = (value: number) => Number.isInteger(value) && value > 0;
export const isValidDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00`).getTime());

export function validateDateRange(from: string, to?: string | null): ValidationResult {
  if (!isValidDate(from)) return { valid: false, message: "Enter a valid start date." };
  if (to && (!isValidDate(to) || to < from)) return { valid: false, message: "The end date must be on or after the start date." };
  return { valid: true };
}

export function validateBillingPeriod(customerId: string, month: number, year: number): ValidationResult {
  if (!isIdentifier(customerId)) return { valid: false, message: "Enter a valid customer ID (2–64 letters, numbers, hyphens, or underscores)." };
  if (!Number.isInteger(month) || month < 1 || month > 12) return { valid: false, message: "Select a valid billing month." };
  const current = new Date();
  if (!Number.isInteger(year) || year < 2000 || year > current.getFullYear() || (year === current.getFullYear() && month > current.getMonth() + 1)) return { valid: false, message: "Select a billing period that is not in the future." };
  return { valid: true };
}

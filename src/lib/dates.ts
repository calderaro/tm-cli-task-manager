import { ValidationError } from './errors';

// v1: keep it simple.
// - Accept YYYY-MM-DD and keep as-is.
// - Accept any non-empty string and store as-is.
// - Allow null/undefined to mean "no due date".
export function normalizeDue(input: string | null | undefined): string | null | undefined {
  if (input === undefined) return undefined;
  if (input === null) return null;
  const s = String(input).trim();
  if (!s) throw new ValidationError('Due date cannot be empty');
  // Basic YYYY-MM-DD sanity check (no calendar validation in v1)
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  return s;
}

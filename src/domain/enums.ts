import { ValidationError } from '../lib/errors';

export const STATUSES = ['todo', 'doing', 'blocked', 'done', 'canceled'] as const;
export type Status = (typeof STATUSES)[number];

export const PRIORITIES = ['low', 'med', 'high'] as const;
export type Priority = (typeof PRIORITIES)[number];

export function assertStatus(s?: string): Status | undefined {
  if (s == null) return undefined;
  if ((STATUSES as readonly string[]).includes(s)) return s as Status;
  throw new ValidationError(`Invalid status: ${s}`);
}

export function assertPriority(p?: string): Priority | undefined {
  if (p == null) return undefined;
  if ((PRIORITIES as readonly string[]).includes(p)) return p as Priority;
  throw new ValidationError(`Invalid priority: ${p}`);
}

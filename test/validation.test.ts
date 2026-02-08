import { describe, it, expect } from 'vitest';
import { assertNoCycle } from '../src/domain/validation';

function makeDb(parentById: Record<number, number | null>) {
  return {
    prepare(_sql: string) {
      return {
        get(id: number) {
          if (!(id in parentById)) return undefined;
          return { parent_id: parentById[id] };
        }
      };
    }
  } as any;
}

describe('validation', () => {
  it('assertNoCycle rejects self-parent', () => {
    const db = makeDb({ 1: null });
    expect(() => assertNoCycle(db, 1, 1)).toThrow(/parent cannot be self/i);
  });

  it('assertNoCycle rejects ancestor cycles', () => {
    // 1 <- 2 <- 3
    const db = makeDb({ 1: null, 2: 1, 3: 2 });
    // trying to set parent of 1 to 3 would create a cycle
    expect(() => assertNoCycle(db, 1, 3)).toThrow(/Cycle/);
  });
});

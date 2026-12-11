import { afterEach, expect } from 'vitest';

// Enabled before test modules import the shared Prisma client.
process.env.VITEST_BLOCK_REAL_DB = 'true';

const guardState = globalThis as typeof globalThis & { __dbIsolationViolations?: string[] };
guardState.__dbIsolationViolations = [];

afterEach(() => {
  const violations = guardState.__dbIsolationViolations ?? [];
  const observed = violations.splice(0);
  expect(observed, 'Unit/API tests must not reach a real Prisma operation').toEqual([]);
});

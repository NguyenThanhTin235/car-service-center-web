import { describe, expect, it } from 'vitest';
import { maskExportRows } from '../../../src/services/reports/report-pii-masker.util';

describe('Report PII export guardrail', () => {
  it('masks PII recursively in nested objects and arrays unless the actor has pii.export', () => {
    const rows = [{
      customer: { phone_number: '0912345678', contact: { email: 'alice@example.com' } },
      vehicles: [{ license_plate: '51H-123.12' }],
    }];
    expect(maskExportRows(rows, [])).toEqual([{
      customer: { phone_number: '0912***678', contact: { email: 'a***@example.com' } },
      vehicles: [{ license_plate: '51H-***12' }],
    }]);
    expect(maskExportRows(rows, ['pii.export'])).toBe(rows);
  });
});

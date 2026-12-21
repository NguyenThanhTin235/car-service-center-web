import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildInitialQcEvaluationForms } from '../../src/utils/qcEvaluation.ts';

describe('QC evaluation form initialization', () => {
  it('restores a result by template item id when the saved item name differs and cleans saved notes', () => {
    const forms = buildInitialQcEvaluationForms([
      {
        id: 42,
        template: { items: [{ id: 7, name: 'Battery voltage is within range' }] },
        latestQc: {
          overallResult: 'PASS',
          items: [
            {
              templateItemId: 7,
              itemName: 'Legacy battery voltage check',
              result: 'PASS',
              notes: 'Voltage verified (Sửa lại: old note)',
              reworkDescription: 'Old repair detail (Sửa lại: duplicate)',
            },
          ],
        },
      },
    ]);

    assert.deepEqual(forms[42][7], {
      itemName: 'Battery voltage is within range',
      result: 'PASS',
      notes: 'Voltage verified',
      reworkDescription: 'Old repair detail',
    });
  });

  it('leaves checklist results pending when the service has never been evaluated', () => {
    const forms = buildInitialQcEvaluationForms([
      {
        id: 5,
        template: { items: [{ id: 11, name: 'Check lighting' }, { id: 12, name: 'Check brakes' }] },
        latestQc: null,
      },
    ]);

    assert.equal(forms[5][11].result, null);
    assert.equal(forms[5][12].result, null);
  });

  it('matches legacy QC items by trimmed, case-insensitive name when no template id is saved', () => {
    const forms = buildInitialQcEvaluationForms([
      {
        id: 9,
        template: { items: [{ id: 14, name: 'Check battery terminals' }] },
        latestQc: {
          overallResult: 'FAIL',
          items: [
            {
              templateItemId: null,
              itemName: '  CHECK BATTERY TERMINALS  ',
              result: 'FAIL',
            },
          ],
        },
      },
    ]);

    assert.equal(forms[9][14].result, 'FAIL');
  });

  it('restores PASS for every current template item when a legacy passing QC has no name matches', () => {
    const forms = buildInitialQcEvaluationForms([
      {
        id: 17,
        template: { items: [{ id: 21, name: 'Current criterion A' }, { id: 22, name: 'Current criterion B' }] },
        latestQc: {
          overallResult: 'PASS',
          items: [{ templateItemId: null, itemName: 'Legacy generic check', result: 'PASS' }],
        },
      },
    ]);

    assert.equal(forms[17][21].result, 'PASS');
    assert.equal(forms[17][22].result, 'PASS');
  });

  it('does not infer a result for unmatched checklist items when the latest QC failed', () => {
    const forms = buildInitialQcEvaluationForms([
      {
        id: 18,
        template: { items: [{ id: 23, name: 'Current criterion' }] },
        latestQc: {
          overallResult: 'FAIL',
          items: [{ templateItemId: null, itemName: 'Legacy generic check', result: 'FAIL' }],
        },
      },
    ]);

    assert.equal(forms[18][23].result, null);
  });
});

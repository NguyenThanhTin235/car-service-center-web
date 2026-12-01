import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parsePercentInput,
  parseVndMoneyInput,
} from '../../src/lib/utils/number-input.ts';

describe('TC-BIL-14, TC-BIL-15, TC-BIL-20: Parse số tiền & tỷ lệ phần trăm cho UI Validation', () => {
  it('TC-BIL-14: Nhận diện đúng số tiền có dấu chấm phân tách nghìn hoặc hậu tố đ', () => {
    assert.equal(parseVndMoneyInput('1600000'), 1600000);
    assert.equal(parseVndMoneyInput('1.600.000'), 1600000);
    assert.equal(parseVndMoneyInput('1.600.000đ'), 1600000);
    assert.equal(parseVndMoneyInput('1,600,000 VNĐ'), 1600000);
    assert.equal(parseVndMoneyInput(''), null);
    assert.equal(Number.isNaN(parseVndMoneyInput('abc')), true);
  });

  it('TC-BIL-15: Nhận diện đúng phần trăm âm, lớn hơn 100%, hoặc kèm ký tự %', () => {
    assert.equal(parsePercentInput('-5'), -5);
    assert.equal(parsePercentInput('-5%'), -5);
    assert.equal(parsePercentInput('105'), 105);
    assert.equal(parsePercentInput('105%'), 105);
    assert.equal(parsePercentInput('12,5%'), 12.5);
    assert.equal(parsePercentInput(''), null);
    assert.equal(Number.isNaN(parsePercentInput('invalid%')), true);
  });

  it('TC-BIL-20: Nhận diện đúng số tiền khách đưa khi nhỏ hơn số tiền cần thanh toán', () => {
    const amountDue = 1400000;
    const tendered = parseVndMoneyInput('1.000.000đ');
    assert.equal(tendered, 1000000);
    assert.equal(tendered! < amountDue, true);
  });
});

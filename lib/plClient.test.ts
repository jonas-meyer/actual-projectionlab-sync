import { describe, expect, it } from 'vitest';
import { valuesFor } from './plClient';

describe('valuesFor', () => {
  it('writes a financial account under balance', () => {
    expect(valuesFor('account', 1234.56)).toEqual({ balance: 1234.56 });
  });

  it('keeps an overdrawn financial account negative', () => {
    expect(valuesFor('account', -50)).toEqual({ balance: -50 });
  });

  it('writes a debt as the positive amount owed', () => {
    expect(valuesFor('debt', -2500)).toEqual({ balance: 2500 });
  });

  it('writes a real asset under value', () => {
    expect(valuesFor('real-asset', 300000)).toEqual({ value: 300000 });
  });
});

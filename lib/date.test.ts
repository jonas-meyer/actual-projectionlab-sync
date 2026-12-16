import { describe, expect, it } from 'vitest';
import { ymd } from './date';

describe('ymd', () => {
  it('formats a date as YYYY-MM-DD', () => {
    expect(ymd(new Date(2024, 11, 31))).toBe('2024-12-31');
  });

  it('zero-pads single-digit months and days', () => {
    expect(ymd(new Date(2024, 0, 5))).toBe('2024-01-05');
  });
});

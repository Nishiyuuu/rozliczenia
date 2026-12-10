import { describe, expect, it } from 'vitest';
import { toGrosze, parseAmount, formatGrosze } from '../src/domain/money.js';

describe('To Grosze', () => {
  it('returns the same number for an integer', () => {
    expect(toGrosze(1250)).toBe(1250);
  });
  it('accepts zero', () => {
    expect(toGrosze(0)).toBe(0);
  });
  it('accepts negative integers', () => {
    expect(toGrosze(-500)).toBe(-500);
  });
  it('throws for a fractional number', () => {
    expect(() => toGrosze(12.5)).toThrow();
  });
  it('throws for NaN', () => {
    expect(() => toGrosze(NaN)).toThrow();
  });
  it('throws for Infinity', () => {
    expect(() => toGrosze(Infinity)).toThrow();
  });
});

describe('Parse Amount', () => {
  it.each([
    { input: '12,50', expected: 1250 },
    { input: '12.50', expected: 1250 },
    { input: '12', expected: 1200 },
    { input: '12,5', expected: 1250 },
    { input: '0,05', expected: 5 },
    { input: ' 7,99 ', expected: 799 },
  ] as const)('parses $input', ({ input, expected }) => {
    expect(parseAmount(input)).toBe(expected);
  });
  it.each(['', 'abc', '12,345', '-5', '1,2,3', '12,'])(
    'rejects "%s"',
    (input) => {
      expect(() => parseAmount(input)).toThrow();
    },
  );
  it('rejects an amount too large to store exactly', () => {
    expect(() => parseAmount('99999999999999999999')).toThrow(RangeError);
  });
});

describe('Format Grosze', () => {
  it.each([
    { input: 1250, expected: '12,50' },
    { input: 1200, expected: '12,00' },
    { input: 5, expected: '0,05' },
    { input: 0, expected: '0,00' },
    { input: 799, expected: '7,99' },
    { input: 123456, expected: '1234,56' },
    { input: -1250, expected: '-12,50' },
    { input: -5, expected: '-0,05' },
  ] as const)('format $input', ({ input, expected }) => {
    expect(formatGrosze(input)).toBe(expected);
  });
  it('throws for a fractional number', () => {
    expect(() => formatGrosze(12.5)).toThrow();
  });

  it.each([0, 5, 799, 1250, 123456])('round-trips %i', (amount) => {
    const text = formatGrosze(amount);
    const back = parseAmount(text);
    expect(back).toBe(amount);
  });
});

import type { Grosze } from './types.js';

export function toGrosze(value: number): Grosze {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`Not an integer number of grosze: ${value}`);
  }
  return value;
}

export function parseAmount(input: string): Grosze {
  const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(input.trim());
  if (match === null) {
    throw new Error(`Invalid input: ${input}`);
  }
  const whole = match[1];
  const fraction = match[2] ?? '';
  return toGrosze(Number(whole) * 100 + Number(fraction.padEnd(2, '0')));
}

export function formatGrosze(amount: Grosze): string {
  const value = toGrosze(amount);
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  const zl = Math.floor(abs / 100);
  const rest = String(abs % 100).padStart(2, '0');
  return `${sign}${zl},${rest}`;
}

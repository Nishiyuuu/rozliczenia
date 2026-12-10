import { Grosze } from './types.js';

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

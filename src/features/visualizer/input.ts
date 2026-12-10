import { validateInput, type InputConstraints } from '@/algorithms/registry';

export const presets = [
  ['random', 'Random'],
  ['sorted', 'Sorted'],
  ['reverse', 'Reverse sorted'],
  ['nearly', 'Nearly sorted'],
  ['equal', 'All equal'],
  ['duplicates', 'Duplicates'],
] as const;

export type InputPreset = (typeof presets)[number][0];

export function parseArrayInput(text: string, limits: InputConstraints): number[] {
  if (text.length > 4096) throw new RangeError('Array input is limited to 4096 characters.');
  const trimmed = text.trim();
  if (trimmed && !/^[+-]?\d+(?:(?:\s*,\s*|\s+)[+-]?\d+)*$/.test(trimmed)) {
    throw new Error('Use whole numbers separated by commas or spaces.');
  }
  const values = trimmed ? trimmed.split(/[\s,]+/).map(Number) : [];
  validateInput(values, limits);
  return values;
}

export function generateInput(
  preset: InputPreset,
  size: number,
  limits: InputConstraints,
  random: () => number = Math.random,
): number[] {
  if (!Number.isSafeInteger(size) || size < limits.minSize || size > limits.maxSize) {
    throw new RangeError(`Generator size must be between ${limits.minSize} and ${limits.maxSize}.`);
  }
  const { minValue, maxValue } = limits;
  const low = Math.max(minValue, Math.min(-20, maxValue));
  const high = Math.min(maxValue, Math.max(40, minValue));
  const pick = () => low + Math.floor(random() * (high - low + 1));
  const ramp = (index: number) => low + Math.floor(((high - low) * index) / Math.max(1, size - 1));
  switch (preset) {
    case 'random':
      return Array.from({ length: size }, pick);
    case 'sorted':
      return Array.from({ length: size }, (_, index) => ramp(index));
    case 'reverse':
      return Array.from({ length: size }, (_, index) => ramp(size - index - 1));
    case 'nearly': {
      const values = Array.from({ length: size }, (_, index) => ramp(index));
      const middle = Math.floor((size - 1) / 2);
      if (size >= 2) [values[middle], values[middle + 1]] = [values[middle + 1], values[middle]];
      return values;
    }
    case 'equal':
      return Array<number>(size).fill(pick());
    case 'duplicates':
      return Array.from({ length: size }, (_, index) => (index % 3 === 1 ? high : low));
  }
}

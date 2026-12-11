import { describe, expect, it } from 'vitest';
import { bubbleSort } from '@/algorithms/sorting/bubble-sort/bubble-sort';

describe('bubbleSort', () => {
  it.each([
    { name: 'an unsorted array', input: [4, 1, 3, 2], expected: [1, 2, 3, 4] },
    { name: 'a reverse-sorted array', input: [5, 4, 3, 2, 1], expected: [1, 2, 3, 4, 5] },
    { name: 'an already sorted array', input: [1, 2, 3, 4], expected: [1, 2, 3, 4] },
    { name: 'an array with duplicates', input: [3, 1, 3, 2, 1], expected: [1, 1, 2, 3, 3] },
    { name: 'an array with negatives and zero', input: [0, -2, 4, -5], expected: [-5, -2, 0, 4] },
    { name: 'an empty array', input: [], expected: [] },
    { name: 'a single-element array', input: [7], expected: [7] },
  ])('sorts $name', ({ input, expected }) => {
    bubbleSort(input);
    expect(input).toEqual(expected);
  });

  it('mutates the original array in place', () => {
    const values = [2, 1];
    const original = values;

    expect(bubbleSort(values)).toBeUndefined();
    expect(original).toEqual([1, 2]);
  });

  it('sorts an array with an initially ordered pair', () => {
    const values = [1, 3, 2];

    bubbleSort(values);

    expect(values).toEqual([1, 2, 3]);
  });
});

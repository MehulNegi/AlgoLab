import { describe, expect, it } from 'vitest';
import { mergeSort } from '@/algorithms/sorting/merge-sort/merge-sort';

describe('mergeSort', () => {
  it.each([
    { name: 'unsorted', input: [4, 1, 3, 2], expected: [1, 2, 3, 4] },
    { name: 'already sorted', input: [1, 2, 3, 4], expected: [1, 2, 3, 4] },
    { name: 'reverse sorted', input: [5, 4, 3, 2, 1], expected: [1, 2, 3, 4, 5] },
    { name: 'nearly sorted', input: [1, 2, 4, 3, 5], expected: [1, 2, 3, 4, 5] },
    { name: 'duplicates', input: [3, 1, 3, 2, 1], expected: [1, 1, 2, 3, 3] },
    { name: 'negative values and zero', input: [0, -2, 4, -5], expected: [-5, -2, 0, 4] },
    { name: 'empty', input: [], expected: [] },
    { name: 'single element', input: [7], expected: [7] },
    { name: 'all equal', input: [7, 7, 7, 7], expected: [7, 7, 7, 7] },
    { name: 'two elements in reverse order', input: [2, 1], expected: [1, 2] },
    { name: 'odd length', input: [6, 1, 4, 2, 8, 0, 5], expected: [0, 1, 2, 4, 5, 6, 8] },
    { name: 'even length', input: [8, 1, 6, 3, 7, 2, 5, 4], expected: [1, 2, 3, 4, 5, 6, 7, 8] },
    {
      name: '24 values',
      input: [
        12, 3, 22, 1, 17, 9, 11, 21, 4, 18, 2, 24, 8, 15, 5, 23, 16, 6, 20, 14, 10, 19, 7, 13,
      ],
      expected: [
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
      ],
    },
  ])('sorts $name', ({ input, expected }) => {
    const values = [...input];

    mergeSort(values);

    expect(values).toEqual(expected);
  });

  it('mutates the original array in place', () => {
    const values = [3, 1, 2];
    const original = values;

    expect(mergeSort(values)).toBeUndefined();
    expect(original).toEqual([1, 2, 3]);
  });
});

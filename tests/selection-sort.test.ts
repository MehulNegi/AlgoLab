import { describe, expect, it } from 'vitest';
import { selectionSort } from '@/algorithms/sorting/selection-sort/selection-sort';

describe('selectionSort', () => {
  it.each([
    { name: 'an unsorted array', input: [4, 1, 3, 2], expected: [1, 2, 3, 4] },
    { name: 'a reverse-sorted array', input: [5, 4, 3, 2, 1], expected: [1, 2, 3, 4, 5] },
    { name: 'an already sorted array', input: [1, 2, 3, 4], expected: [1, 2, 3, 4] },
    { name: 'an array with duplicates', input: [3, 1, 3, 2, 1], expected: [1, 1, 2, 3, 3] },
    { name: 'an array with negatives and zero', input: [0, -2, 4, -5], expected: [-5, -2, 0, 4] },
    { name: 'an empty array', input: [], expected: [] },
    { name: 'a single-element array', input: [7], expected: [7] },
    {
      name: 'an array with the minimum at the final index',
      input: [3, 4, 2, 1],
      expected: [1, 2, 3, 4],
    },
    { name: 'an all-equal array', input: [7, 7, 7, 7], expected: [7, 7, 7, 7] },
    {
      name: 'an array with the minimum already in place',
      input: [1, 4, 3, 2],
      expected: [1, 2, 3, 4],
    },
  ])('sorts $name', ({ input, expected }) => {
    const values = [...input];

    selectionSort(values);

    expect(values).toEqual(expected);
  });

  it('mutates the original array in place', () => {
    const values = [2, 1];
    const original = values;

    expect(selectionSort(values)).toBeUndefined();
    expect(original).toEqual([1, 2]);
  });
});

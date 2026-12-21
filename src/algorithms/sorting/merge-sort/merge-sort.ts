import type { RecursiveObserver } from '../../recursive-recording';

export function mergeSort(
  values: number[],
  observe?: RecursiveObserver,
  array = 'root',
  parent = '',
  entry = 'sortEntry',
): void {
  // @step sortEntry
  observe?.(entry, 'sort', array, parent);
  if (values.length <= 1) {
    // @step base
    observe?.('base', 'base', array);
    observe?.('baseReturn', 'return', array);
    return; // @step baseReturn
  }

  const mid = Math.floor(values.length / 2); // @step midpoint
  observe?.('midpoint', 'variable', array, 'mid', '', mid);
  const left = values.slice(0, mid); // @step splitLeft
  observe?.('splitLeft', 'subarray', array, array + 'L', '', 0, mid);
  const right = values.slice(mid); // @step splitRight
  observe?.('splitRight', 'subarray', array, array + 'R', '', mid, values.length);

  mergeSort(left, observe, array + 'L', array, 'sortLeft'); // @step sortLeft
  mergeSort(right, observe, array + 'R', array, 'sortRight'); // @step sortRight

  merge(values, left, right, observe, array); // @step mergeCall
  observe?.('sortReturn', 'return', array);
} // @step sortReturn

export function merge(
  result: number[],
  left: number[],
  right: number[],
  observe?: RecursiveObserver,
  array = 'root',
): void {
  const call = array + 'M';
  const leftId = array + 'L';
  const rightId = array + 'R';
  observe?.('mergeCall', 'merge', call, array, leftId, 0, 0, 0, rightId);
  let i = 0; // @step initI
  let j = 0; // @step initJ
  let k = 0; // @step initK
  observe?.('initI', 'variable', call, 'i', '', i);
  observe?.('initJ', 'variable', call, 'j', '', j);
  observe?.('initK', 'variable', call, 'k', '', k);

  while (i < left.length && j < right.length) {
    const leftValue = left[i];
    const rightValue = right[j];
    observe?.('compare', 'compare', call, leftId, rightId, i, j);
    if (leftValue <= rightValue) {
      // @step compare
      const destination = k++;
      const index = i++;
      const value = left[index];
      result[destination] = value; // @step takeLeft
      observe?.('takeLeft', 'copy', call, leftId, array, index, destination, value);
      observe?.('takeLeft', 'pointers', call, leftId, rightId, i, j, k);
    } else {
      const destination = k++;
      const index = j++;
      const value = right[index];
      result[destination] = value; // @step takeRight
      observe?.('takeRight', 'copy', call, rightId, array, index, destination, value);
      observe?.('takeRight', 'pointers', call, leftId, rightId, i, j, k);
    }
  }

  while (i < left.length) {
    const destination = k++;
    const index = i++;
    const value = left[index];
    result[destination] = value; // @step drainLeft
    observe?.('drainLeft', 'copy', call, leftId, array, index, destination, value);
    observe?.('drainLeft', 'pointers', call, leftId, rightId, i, j, k);
  }

  while (j < right.length) {
    const destination = k++;
    const index = j++;
    const value = right[index];
    result[destination] = value; // @step drainRight
    observe?.('drainRight', 'copy', call, rightId, array, index, destination, value);
    observe?.('drainRight', 'pointers', call, leftId, rightId, i, j, k);
  }
  observe?.('mergeReturn', 'merged', call);
  observe?.('mergeReturn', 'return', call);
} // @step mergeReturn

import type { ArrayEvent } from '@/execution/trace';
import type { ArrayObserver } from '../../recording';

type EventDetails<Event = Exclude<ArrayEvent, { type: 'source' }>> = Event extends ArrayEvent
  ? Omit<Event, 'id' | 'source'>
  : never;

const line = {
  pass: 49,
  key: 56,
  cursor: 64,
  compare: 72,
  shift: 74,
  advance: 81,
  condition: 90,
  insert: 91,
  passEnd: 108,
  done: 109,
};

export function insertionSort(values: number[], observe?: ArrayObserver): void {
  let step = 0;
  const emit =
    observe &&
    ((sourceLine: number, event: EventDetails) => {
      observe({
        ...event,
        id: `insertion-${++step}`,
        source: { file: 'insertion-sort.ts', line: sourceLine },
      });
    });
  const comparisonIndex =
    emit &&
    ((index: number) => {
      emit(line.compare, {
        type: 'read',
        index,
        description: `Read index ${index} for comparison.`,
      });
      emit(line.compare, {
        type: 'compare',
        indices: [index],
        description: `Compare index ${index} with the saved key.`,
      });
      return index;
    });
  const n = values.length;

  for (let i = 1; i < n; i++) {
    emit?.(line.pass, {
      type: 'variable',
      name: 'i',
      value: i,
      description: `Start pass at index ${i}.`,
    });
    const key = values[i];
    emit?.(line.key, { type: 'read', index: i, description: `Read the key at index ${i}.` });
    emit?.(line.key, {
      type: 'variable',
      name: 'key',
      value: key,
      description: `Save key ${key} outside the array.`,
    });
    let j = i - 1;
    emit?.(line.cursor, {
      type: 'variable',
      name: 'j',
      value: j,
      description: `Start scanning from index ${j}.`,
    });

    while (j >= 0 && values[comparisonIndex?.(j) ?? j] > key) {
      emit?.(line.shift, { type: 'read', index: j, description: `Read index ${j} for the shift.` });
      values[j + 1] = values[j];
      emit?.(line.shift, {
        type: 'shift',
        from: j,
        to: j + 1,
        description: `Shift index ${j} right to ${j + 1}. The key remains saved.`,
      });
      j--;
      emit?.(line.advance, {
        type: 'variable',
        name: 'j',
        value: j,
        description: `Move the cursor to ${j}.`,
      });
    }

    if (j + 1 !== i) {
      values[j + 1] = key;
      emit?.(line.insert, {
        type: 'write',
        index: j + 1,
        value: key,
        description: `Insert the saved key at index ${j + 1}.`,
      });
    } else {
      emit?.(line.condition, {
        type: 'describe',
        description: 'The key is already in place. Skip the write.',
      });
    }
    emit?.(line.passEnd, {
      type: 'describe',
      description: `Pass complete. The sorted prefix ends at index ${i}.`,
    });
  }
  emit?.(line.done, { type: 'complete', description: 'Insertion Sort is complete.' });
}

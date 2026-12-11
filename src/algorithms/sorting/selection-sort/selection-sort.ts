import type { ArrayEvent } from '@/execution/trace';
import type { ArrayObserver } from '../../recording';

type EventDetails<Event = Exclude<ArrayEvent, { type: 'source' }>> = Event extends ArrayEvent
  ? Omit<Event, 'id' | 'source'>
  : never;

const line = {
  length: 31,
  pass: 39,
  minimum: 46,
  scan: 59,
  compare: 81,
  update: 82,
  swap: 108,
  passEnd: 131,
  done: 132,
};

export function selectionSort(values: number[], observe?: ArrayObserver): void {
  let sequence = 0;
  const emit =
    observe &&
    ((sourceLine: number, event: EventDetails) => {
      observe({
        ...event,
        id: `selection-${++sequence}`,
        source: { file: 'selection-sort.ts', line: sourceLine },
      });
    });
  const n = values.length;
  emit?.(line.length, {
    type: 'variable',
    name: 'n',
    value: n,
    description: `Array length is ${n}.`,
  });

  for (let i = 0; i < n - 1; i++) {
    emit?.(line.pass, {
      type: 'variable',
      name: 'i',
      value: i,
      description: `Start pass ${i + 1} at index ${i}.`,
    });
    let minIndex = i;
    emit?.(line.minimum, {
      type: 'variable',
      name: 'minIndex',
      value: minIndex,
      description: `Start with minimum index ${minIndex}.`,
    });
    emit?.(line.minimum, {
      type: 'highlight',
      indices: [minIndex],
      description: 'Highlight the current minimum.',
    });

    for (let j = i + 1; j < n; j++) {
      emit?.(line.scan, {
        type: 'variable',
        name: 'j',
        value: j,
        description: `Inspect index ${j}.`,
      });
      emit?.(line.compare, {
        type: 'read',
        index: j,
        description: `Read candidate at index ${j}.`,
      });
      emit?.(line.compare, {
        type: 'read',
        index: minIndex,
        description: `Read minimum at index ${minIndex}.`,
      });
      emit?.(line.compare, {
        type: 'compare',
        indices: [j, minIndex],
        description: `Compare index ${j} with minimum index ${minIndex}.`,
      });
      if (values[j] < values[minIndex]) {
        minIndex = j;
        emit?.(line.update, {
          type: 'variable',
          name: 'minIndex',
          value: minIndex,
          description: `New minimum at index ${minIndex}.`,
        });
        emit?.(line.update, {
          type: 'highlight',
          indices: [minIndex],
          description: 'Highlight the new minimum.',
        });
      }
    }

    if (minIndex !== i) {
      emit?.(line.swap, {
        type: 'read',
        index: minIndex,
        description: `Read index ${minIndex} for the exchange.`,
      });
      emit?.(line.swap, {
        type: 'read',
        index: i,
        description: `Read index ${i} for the exchange.`,
      });
      const written = ([values[i], values[minIndex]] = [values[minIndex], values[i]]);
      emit?.(line.swap, {
        type: 'swap',
        indices: [i, minIndex],
        description: `Exchange indices ${i} and ${minIndex}.`,
      });
      emit?.(line.swap, {
        type: 'write',
        index: i,
        value: written[0],
        description: `Write the minimum to index ${i}.`,
      });
      emit?.(line.swap, {
        type: 'write',
        index: minIndex,
        value: written[1],
        description: `Write the displaced value to index ${minIndex}.`,
      });
    }
    emit?.(line.passEnd, {
      type: 'describe',
      description: `Pass ${i + 1} complete. The sorted prefix ends at index ${i}.`,
    });
  }
  emit?.(line.done, { type: 'complete', description: 'Selection Sort is complete.' });
}

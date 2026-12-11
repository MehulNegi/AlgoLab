import type { ArrayEvent } from '@/execution/trace';
import type { ArrayObserver } from '../../recording';

type EventDetails<Event = Exclude<ArrayEvent, { type: 'source' }>> = Event extends ArrayEvent
  ? Omit<Event, 'id' | 'source'>
  : never;

// One-based locations in the raw source registered with the visualizer.
const line = {
  length: 31,
  pass: 39,
  resetFlag: 46,
  pair: 54,
  comparison: 76,
  exchange: 87,
  setFlag: 106,
  earlyExit: 123,
  end: 126,
};

export function bubbleSort(values: number[], observe?: ArrayObserver): void {
  let sequence = 0;
  const emit =
    observe &&
    ((sourceLine: number, event: EventDetails) =>
      observe({
        ...event,
        id: `bubble-${++sequence}`,
        source: { line: sourceLine },
      }));
  const n = values.length;
  emit?.(line.length, {
    type: 'variable',
    name: 'n',
    value: n,
    description: `Set n to the input length (${n}).`,
  });

  for (let i = 0; i < n - 1; i++) {
    emit?.(line.pass, {
      type: 'variable',
      name: 'i',
      value: i,
      description: `Begin pass ${i + 1} (i = ${i}).`,
    });
    let swapped = false;
    emit?.(line.resetFlag, {
      type: 'variable',
      name: 'swapped',
      value: swapped,
      description: 'Start this pass with swapped = false.',
    });

    for (let j = 0; j < n - i - 1; j++) {
      emit?.(line.pair, {
        type: 'variable',
        name: 'j',
        value: j,
        description: `Set j to ${j} for the next adjacent pair.`,
      });
      emit?.(line.comparison, {
        type: 'read',
        index: j,
        description: `Read the left value at index ${j} for comparison.`,
      });
      emit?.(line.comparison, {
        type: 'read',
        index: j + 1,
        description: `Read the right value at index ${j + 1} for comparison.`,
      });
      emit?.(line.comparison, {
        type: 'compare',
        indices: [j, j + 1],
        description: `Compare adjacent indices ${j} and ${j + 1}.`,
      });
      if (values[j] > values[j + 1]) {
        emit?.(line.exchange, {
          type: 'read',
          index: j + 1,
          description: `Read the right value at index ${j + 1} for the exchange.`,
        });
        emit?.(line.exchange, {
          type: 'read',
          index: j,
          description: `Read the left value at index ${j} for the exchange.`,
        });
        const written = ([values[j], values[j + 1]] = [values[j + 1], values[j]]);
        emit?.(line.exchange, {
          type: 'swap',
          indices: [j, j + 1],
          description: `Swap adjacent indices ${j} and ${j + 1}.`,
        });
        emit?.(line.exchange, {
          type: 'write',
          index: j,
          value: written[0],
          description: `The exchange writes ${written[0]} to index ${j}.`,
        });
        emit?.(line.exchange, {
          type: 'write',
          index: j + 1,
          value: written[1],
          description: `The exchange writes ${written[1]} to index ${j + 1}.`,
        });
        const firstSwap = emit && !swapped;
        swapped = true;
        if (firstSwap) {
          emit(line.setFlag, {
            type: 'variable',
            name: 'swapped',
            value: swapped,
            description: 'The first exchange of this pass sets swapped to true.',
          });
        }
      }
    }

    if (!swapped) {
      emit?.(line.earlyExit, {
        type: 'describe',
        description: `Pass ${i + 1} made no swaps. Exit early.`,
      });
      break;
    }
  }
  emit?.(line.end, { type: 'complete', description: 'Bubble Sort is complete.' });
}

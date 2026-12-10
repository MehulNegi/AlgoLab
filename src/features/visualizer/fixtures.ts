import type { ArrayTrace } from '@/execution/trace';

// Each event is authored by hand to demonstrate the contract.
export const syntheticTrace = {
  kind: 'array',
  id: 'synthetic-array-demo',
  initial: {
    id: 'initial',
    description: 'Load the input array and initialize the inspection variable.',
    input: [12, 7, 24, 16, 31, 9],
    variables: { inspected: null },
  },
  events: [
    {
      id: 'compare',
      type: 'compare',
      indices: [1, 2],
      description: 'Compare the values at indices 1 and 2.',
      source: { line: 1 },
    },
    {
      id: 'swap',
      type: 'swap',
      indices: [1, 2],
      description: 'Exchange the values at indices 1 and 2.',
      source: { line: 2 },
    },
    {
      id: 'read',
      type: 'read',
      index: 2,
      description: 'Read the value at index 2.',
      source: { line: 3 },
    },
    {
      id: 'variable',
      type: 'variable',
      name: 'inspected',
      value: 7,
      description: 'Record the observed value in the inspection variable.',
      source: { line: 3 },
    },
    {
      id: 'write',
      type: 'write',
      index: 4,
      value: 18,
      description: 'Replace the value at index 4 with 18.',
      source: { line: 4 },
    },
    {
      id: 'mark',
      type: 'highlight',
      indices: [0, 4],
      description: 'Mark the first cell and the cell that was written.',
    },
    {
      id: 'line',
      type: 'source',
      source: { line: 5 },
      description: 'Move the source highlight to line 5.',
    },
    {
      id: 'note',
      type: 'describe',
      description: 'The trace can include explanatory steps without changing any values.',
    },
    { id: 'finish', type: 'complete', description: 'The synthetic demonstration is complete.' },
  ],
} as const satisfies ArrayTrace;

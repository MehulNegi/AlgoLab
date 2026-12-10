import type { ArrayTrace } from '@/execution/trace';

export const emptyTrace = {
  kind: 'array',
  id: 'synthetic-empty',
  initial: { id: 'initial', description: 'Empty input.', input: [] },
  events: [],
} as const satisfies ArrayTrace;

export const singleEventTrace = {
  ...emptyTrace,
  id: 'synthetic-single-event',
  events: [{ id: 'complete', type: 'complete', description: 'Finish without array operations.' }],
} as const satisfies ArrayTrace;

export const boundaryTrace = {
  kind: 'array',
  id: 'synthetic-boundaries',
  initial: {
    id: 'initial',
    description: 'A single boundary cell.',
    input: [false],
    variables: { ['__proto__']: 'plain data' },
  },
  events: [
    {
      id: 'same-index',
      type: 'swap',
      indices: [0, 0],
      description: 'Swap the only cell with itself.',
    },
    {
      id: 'duplicate-highlight',
      type: 'highlight',
      indices: [0, 0],
      description: 'Mark the same cell twice.',
    },
    { id: 'no-highlights', type: 'highlight', indices: [], description: 'Clear the selection.' },
    {
      id: 'same-value',
      type: 'write',
      index: 0,
      value: false,
      description: 'Write the original value.',
    },
    {
      id: 'proto',
      type: 'variable',
      name: '__proto__',
      value: true,
      description: 'Update a public variable key.',
    },
  ],
} as const satisfies ArrayTrace;

export const malformedTrace = {
  ...emptyTrace,
  id: 'synthetic-malformed',
  events: [
    { id: 'invalid-read', type: 'read', index: 0, description: 'Access outside the empty array.' },
  ],
} as const satisfies ArrayTrace;

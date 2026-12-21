import type { ArrayFrame } from '@/execution/trace';

export interface Question {
  readonly prompt: string;
  readonly options: readonly {
    readonly label: string;
    readonly feedback: string;
    readonly correct?: true;
  }[];
}

export interface DiagramNode {
  readonly label: string;
  readonly values: readonly string[];
  readonly children?: readonly DiagramNode[];
}

export interface AlgorithmLesson {
  readonly summary: string;
  readonly intuition: string;
  readonly steps: readonly { title: string; text: string }[];
  readonly diagram: {
    readonly title: string;
    readonly tree?: DiagramNode;
    readonly rows?: readonly {
      label: string;
      values: readonly string[];
      settled?: readonly number[];
      active?: readonly number[];
    }[];
    readonly caption: string;
  };
  readonly walkthrough: {
    readonly input: readonly number[];
    readonly moments: readonly {
      readonly select: (frame: ArrayFrame) => boolean;
      readonly title: string;
      readonly detail: string;
    }[];
  };
  readonly complexity: readonly string[];
  readonly optimization: string;
  readonly advantages: string;
  readonly limitations: string;
  readonly mistakes: readonly string[];
  readonly questions: readonly Question[];
  readonly related: readonly string[];
}

const initial = (frame: ArrayFrame) => frame.operation === 'initial';
const done = (frame: ArrayFrame) => frame.operation === 'complete';
const operation = (name: ArrayFrame['operation']) => (frame: ArrayFrame) =>
  frame.operation === name;
function answer(label: string, feedback: string) {
  return { label, feedback, correct: true } as const;
}
function option(label: string, feedback: string) {
  return { label, feedback };
}

const lessons: Readonly<Record<string, AlgorithmLesson>> = {
  'merge-sort': {
    summary:
      'Divide an array into smaller sorting problems, then merge the sorted halves back into the original array.',
    intuition:
      'Finding the smallest element in two sorted halves takes one comparison of their heads. The recursive calls create those sorted halves, and the merge helper builds the ordered result one position at a time.',
    steps: [
      {
        title: 'Split at the midpoint',
        text: 'Copy separate left and right halves. With an odd length, the right half gets the extra element.',
      },
      {
        title: 'Sort the left half, then the right',
        text: 'Every call repeats the split until it sees zero or one value. That base case returns immediately.',
      },
      {
        title: 'Merge the sorted halves',
        text: 'Compare left[i] and right[j]. Copy the smaller value into result[k], advance its source pointer, and advance k. On a tie, choose the left value first.',
      },
      {
        title: 'Drain the remaining half',
        text: 'Once one half is exhausted, copy every remaining element from the other half in order.',
      },
    ],
    diagram: {
      title: 'Split on the way down and merge on the way back',
      tree: {
        label: 'Root',
        values: ['4', '1', '3', '2'],
        children: [
          {
            label: 'Left half',
            values: ['4', '1'],
            children: [
              { label: 'Base', values: ['4'] },
              { label: 'Base', values: ['1'] },
            ],
          },
          {
            label: 'Right half',
            values: ['3', '2'],
            children: [
              { label: 'Base', values: ['3'] },
              { label: 'Base', values: ['2'] },
            ],
          },
        ],
      },
      caption:
        'The leaves return first. The two intermediate merges produce [1, 4] and [2, 3], and the final merge writes [1, 2, 3, 4].',
    },
    walkthrough: {
      input: [3, 1, 3, 2],
      moments: [
        {
          title: 'Load the input',
          detail:
            'The two 3s start in different halves. Follow which 3 wins when their pointers meet.',
          select: initial,
        },
        {
          title: 'Create both halves',
          detail:
            'Each slice has its own array identity, even when it contains the same values as another slice.',
          select: (frame) =>
            frame.operation === 'subarray' && frame.recursive?.splits.root?.length === 2,
        },
        {
          title: 'Reach a base case',
          detail: 'A single value is already sorted. The active call can now return to its parent.',
          select: operation('base'),
        },
        {
          title: 'Compare the sorted halves',
          detail:
            'At the root merge, i and j point to the smallest values still available in their halves.',
          select: (frame) =>
            frame.operation === 'compare' && frame.recursive?.merge?.destination === 'root',
        },
        {
          title: 'Take the left value on a tie',
          detail:
            'The earlier 3 comes from the left half. Taking it first preserves the original relative order of the two equal values.',
          select: (frame) =>
            frame.operation === 'copy' &&
            frame.recursive?.merge?.destination === 'root' &&
            frame.recursive.selected?.array === 'rootL' &&
            frame.recursive.written?.index === 2,
        },
        {
          title: 'Copy the remainder',
          detail:
            'The left half is exhausted. The merge copies the remaining right-hand 3 into the final destination cell.',
          select: (frame) =>
            frame.operation === 'copy' &&
            frame.recursive?.merge?.destination === 'root' &&
            frame.recursive.written?.index === 3,
        },
        {
          title: 'Finish writing into the caller’s array',
          detail:
            'The caller sees the new order in the same array object. The temporary halves still required auxiliary space during execution.',
          select: done,
        },
      ],
    },
    complexity: [
      'Best, average, and worst time are O(n log n). Balanced splitting produces O(log n) levels, and copying and merging together do O(n) element work per level. An already sorted input still follows the same recursion.',
      'Peak auxiliary storage is O(n) for the live halves, excluding visualization. The sorting recursion reaches O(log n) depth. The displayed allocation metric counts all auxiliary cells created over the run, which is a different quantity from peak live storage.',
    ],
    optimization:
      'Each merge advances only the pointer for the half it selected. After one half is exhausted, the remainder can be copied without further element comparisons.',
    advantages:
      'Predictable time and stable ordering. Equal values from the left half are written first.',
    limitations:
      'The implementation mutates the original array and returns no value. It uses auxiliary arrays, so under the usual space definition Merge Sort here is not in-place.',
    mistakes: [
      'Omitting the base case, which can cause recursion to continue on an empty or singleton array.',
      'Advancing both source pointers after copying one value.',
      'Taking the right value on equality, which can reverse the relative order of equal elements.',
      'Copying just one leftover value after a half is exhausted.',
    ],
    questions: [
      {
        prompt: 'When can a recursive sort call return immediately?',
        options: [
          option(
            'When the halves are the same size',
            'Equal sizes tell you nothing about their order.',
          ),
          answer(
            'When the array has zero or one element',
            'There are no pairs out of order in either case.',
          ),
          option(
            'When its first value is the smallest',
            'The rest of the array could still be unsorted.',
          ),
        ],
      },
      {
        prompt: 'What should happen when left[i] equals right[j]?',
        options: [
          answer(
            'Copy left[i] and advance i and k',
            'The left value came earlier in the original array, so this preserves stability.',
          ),
          option(
            'Copy right[j] and advance j and k',
            'That can place a later equal value before an earlier one.',
          ),
          option(
            'Copy one value and advance both source pointers',
            'That would skip one copy of the equal value.',
          ),
        ],
      },
      {
        prompt: 'Why does this implementation use O(n) auxiliary space?',
        options: [
          option(
            'It returns a replacement array',
            'It writes into the original array and returns no value.',
          ),
          answer(
            'It creates temporary halves during recursive splitting',
            'Those live halves use proportional storage at the deepest active path.',
          ),
          option(
            'Its three pointers grow with the array',
            'Each pointer is a scalar and occupies constant space per call.',
          ),
        ],
      },
    ],
    related: ['recursion', 'insertion-sort', 'quick-sort'],
  },
  'bubble-sort': {
    summary:
      'Compare neighbors, move the largest remaining value to the end of the active range, and stop as soon as a pass makes no swaps.',
    intuition:
      'Imagine people lining up by height and only trading places with the person next to them. As you move down the line comparing neighbors, the taller person from each pair advances. By the end of the pass, the tallest person in that part of the line is at its far end.',
    steps: [
      {
        title: 'Scan the unsorted prefix',
        text: 'Compare adjacent values from left to right. Swap only when the left value is strictly larger. The larger of each pair stays on the right, ready for the next comparison.',
      },
      {
        title: 'Grow the sorted suffix',
        text: 'The maximum encountered so far keeps moving right. It reaches the last active index by the end of the pass, where it belongs. The inner loop shrinks on the next pass, leaving that suffix alone.',
      },
      {
        title: 'Stop after a quiet pass',
        text: 'Reset the swapped flag at the start of each pass. If it stays false after the entire scan, every adjacent pair in the remaining prefix is in order, so the whole array is sorted.',
      },
    ],
    diagram: {
      title: 'One pass settles the maximum',
      rows: [
        { label: 'Start', values: ['4', '2', '3', '1'], active: [0, 1] },
        { label: 'After the pass', values: ['2', '3', '1', '4'], settled: [3] },
      ],
      caption:
        'Index 3 joins the sorted suffix. The unsorted prefix still contains an inversion, so another pass is needed.',
    },
    walkthrough: {
      input: [3, 1, 2, 4],
      moments: [
        {
          select: initial,
          title: 'Start with four values',
          detail: 'The sorted suffix is empty. The first pass begins at the left edge.',
        },
        {
          select: operation('compare'),
          title: 'Compare neighbors',
          detail: 'The first comparison sees 3 to the left of 1. They are out of order.',
        },
        {
          select: operation('swap'),
          title: 'Exchange the pair',
          detail: 'The swap puts 1 first and carries 3 one position right.',
        },
        {
          select: (frame) =>
            frame.operation === 'compare' && frame.highlights[0] === 2 && frame.variables.i === 0,
          title: 'Reach the end of the pass',
          detail: '3 is already less than 4. Index 3 is settled when the pass ends.',
        },
        {
          select: (frame) =>
            frame.operation === 'describe' && frame.description.includes('Exit early'),
          title: 'A pass makes no swaps',
          detail:
            'The flag stayed false across the remaining prefix. No further pass is necessary.',
        },
        {
          select: done,
          title: 'The array is sorted',
          detail: 'Every adjacent pair is ordered, and the suffix is already settled.',
        },
      ],
    },
    complexity: [
      'On sorted input, one scan of n − 1 adjacent pairs leaves the swapped flag false. This gives linear best-case time.',
      'Typical unsorted inputs and reverse order need repeated scans. The active ranges shrink, so the worst-case comparison count is (n − 1) + (n − 2) + … + 1. Each adjacent swap removes exactly one inversion, a pair of values in the wrong relative order.',
      'The implementation mutates the array in place and uses a constant number of indices and a flag. Trace recording uses additional memory outside the auxiliary-space bound.',
    ],
    optimization:
      'The growing suffix shortens each scan. The swapped flag lets sorted and some nearly sorted inputs finish earlier.',
    advantages:
      'Adjacent exchanges are easy to inspect, and strict comparison keeps equal values in their original relative order.',
    limitations:
      'A value can move left only one position per pass. Many inversions can cause many comparisons and writes.',
    mistakes: [
      'Reset swapped before each pass. Carrying a true flag forward can suppress early termination.',
      'Keep the right neighbor inside the active prefix and the array.',
      'Use a strict comparison. Exchanging equal neighbors can break stability.',
      'Wait for the entire pass before deciding that no swaps are needed.',
    ],
    questions: [
      {
        prompt: 'Which position is guaranteed to be settled after the first full pass?',
        options: [
          answer(
            'The last active position',
            'The largest active value advances through the neighboring comparisons.',
          ),
          option('The first position', 'A small value can move left only one position per pass.'),
          option(
            'Every position that was compared',
            'Comparing an adjacent pair only establishes its order at that moment.',
          ),
        ],
      },
      {
        prompt: 'When can the optimized implementation stop early?',
        options: [
          option('After the first ordered pair', 'Later pairs may still be inverted.'),
          answer(
            'After a full pass with no swaps',
            'Every adjacent pair in the remaining prefix was already ordered.',
          ),
          option('When a pass has one swap', 'Other inversions may remain after that swap.'),
        ],
      },
      {
        prompt: 'Why do ties keep their original order?',
        options: [
          option(
            'The suffix grows from the right',
            'The scan boundary controls which positions are visited.',
          ),
          option(
            'The swapped flag protects ties',
            'The flag records whether an exchange happened.',
          ),
          answer(
            'Equal neighbors are never exchanged',
            'Equal values would have to cross through an adjacent exchange to reverse their order.',
          ),
        ],
      },
    ],
    related: ['selection-sort', 'insertion-sort'],
  },
  'selection-sort': {
    summary:
      'Scan the entire unsorted suffix for its minimum, then place that value at the next position in the sorted prefix.',
    intuition:
      'Think of arranging price tags on a counter. Find the cheapest tag in the unarranged group, put it in the next open spot, and repeat. Once a spot has been filled this way, you can leave it alone.',
    steps: [
      {
        title: 'Choose a provisional minimum',
        text: 'At the start of a pass, minIndex points to the first position in the unsorted suffix. The sorted prefix ends immediately before it.',
      },
      {
        title: 'Scan the whole suffix',
        text: 'Compare each remaining value with values[minIndex]. Update minIndex only on a strictly smaller value. The value at minIndex is the smallest among the positions examined so far.',
      },
      {
        title: 'Settle the next position',
        text: 'Exchange the minimum with the first item in the suffix if their indices differ. The prefix grows by one even when no exchange is needed.',
      },
    ],
    diagram: {
      title: 'A long-distance swap can reverse ties',
      rows: [
        { label: 'Before swapping', values: ['2ₐ', '2ᵦ', '1'], active: [0, 2] },
        { label: 'After swapping', values: ['1', '2ᵦ', '2ₐ'], settled: [0] },
      ],
      caption:
        '2ₐ and 2ᵦ have equal keys and different identities. Moving 2ₐ across 2ᵦ reverses their relative order, so this implementation is unstable.',
    },
    walkthrough: {
      input: [4, 2, 3, 1],
      moments: [
        {
          select: initial,
          title: 'Start with an empty prefix',
          detail: 'All four values belong to the unsorted suffix.',
        },
        {
          select: operation('compare'),
          title: 'Compare against minIndex',
          detail: '2 is compared with the provisional minimum, 4.',
        },
        {
          select: (frame) => frame.operation === 'highlight' && frame.variables.minIndex === 3,
          title: 'Find the minimum at the far end',
          detail: 'The scan reaches 1 and records index 3 as the current minimum.',
        },
        {
          select: operation('swap'),
          title: 'Grow the sorted prefix',
          detail: 'The exchange places 1 at index 0. Later passes leave it alone.',
        },
        {
          select: (frame) => frame.operation === 'describe' && frame.variables.i === 1,
          title: 'A pass can finish without a swap',
          detail:
            '2 was already the minimum of its suffix. The algorithm still scans the next suffix.',
        },
        {
          select: done,
          title: 'The array is sorted',
          detail:
            'Enough positions have been settled that the final remaining value is already in place.',
        },
      ],
    },
    complexity: [
      'The suffix scan always makes n(n − 1)/2 comparisons. Sorted, random, and reverse-ordered inputs all use the same scan lengths, giving quadratic time in all three cases.',
      'A length-n array with n ≥ 1 needs at most n − 1 swaps. A pass may skip its exchange when the minimum is already in position, while still completing its comparisons.',
      'The implementation mutates the original array. Indices and a temporary exchange value occupy constant space, excluding trace recording.',
    ],
    optimization:
      'Compare minIndex with the pass index before exchanging. This skips self-swaps and their reads and writes.',
    advantages:
      'The swap count stays linear even when the comparison count is quadratic. That can help when writes are relatively expensive.',
    limitations:
      'Every pass scans the whole remaining suffix. The algorithm does not adapt to sorted input and a long-distance exchange can reverse ties.',
    mistakes: [
      'Reset minIndex to the current pass index, so it points into the current suffix.',
      'Compare with the value at minIndex after each update. The pass-start value may no longer be the minimum.',
      'Finish the suffix scan before swapping.',
      'Continue after a pass without a swap. One settled position says nothing about the rest of the suffix.',
    ],
    questions: [
      {
        prompt: 'Why does sorted input still take quadratic time?',
        options: [
          option(
            'Every pass performs a swap',
            'Sorted input needs no swaps in this implementation.',
          ),
          answer(
            'Each pass scans the remaining suffix',
            'The scan lengths are fixed by the array length.',
          ),
          option('It first copies the array', 'The algorithm changes the input array in place.'),
        ],
      },
      {
        prompt: 'What does the minimum index tell you halfway through a pass?',
        options: [
          answer(
            'The smallest value seen in this suffix so far',
            'The unexamined values may contain an even smaller one.',
          ),
          option(
            'The smallest value in the entire array',
            'Earlier positions are already settled and are outside the current scan.',
          ),
          option(
            'Where the next value must be written',
            'The destination is the pass index. minIndex is the current candidate source.',
          ),
        ],
      },
      {
        prompt: 'What makes the labelled 2s in the diagram reverse order?',
        options: [
          option(
            'The scan uses a strict comparison',
            'The comparison can keep the first minimum among ties, but swapping can still cross ties.',
          ),
          option(
            'Duplicate keys are compared as different numbers',
            'The labels distinguish identities. The keys are equal.',
          ),
          answer(
            'The long-distance swap moves 2ₐ past 2ᵦ',
            'Stability can be broken without ever swapping the two equal keys directly.',
          ),
        ],
      },
    ],
    related: ['bubble-sort', 'insertion-sort'],
  },
  'insertion-sort': {
    summary:
      'Save the next value as the key, shift larger values right, and insert the key into the growing sorted prefix.',
    intuition:
      'Picture picking up one playing card and inserting it into a hand that is already sorted. You hold the new card separately, make room by moving larger cards right, then place it in the opening.',
    steps: [
      {
        title: 'Save the next key',
        text: 'The single first value starts as a sorted prefix. Each pass saves the next array value as key and starts its cursor one position to the left.',
      },
      {
        title: 'Traverse the prefix backwards',
        text: 'Check the cursor is in bounds before reading. Shift a value one place right only if it is strictly larger than the saved key. Equal values stay ahead of the incoming key, preserving stability.',
      },
      {
        title: 'Complete the insertion',
        text: 'The destination is one position after the final cursor. Write the key there only when that position differs from the starting index. Then the prefix includes the key in sorted order.',
      },
    ],
    diagram: {
      title: 'During a shift, the key is stored separately',
      rows: [
        { label: 'Key saved · key = 1', values: ['3', '1', '2'], active: [1] },
        { label: 'After a shift · key = 1', values: ['3', '3', '2'], active: [0, 1] },
        { label: 'Key inserted', values: ['1', '3', '2'], settled: [0, 1] },
      ],
      caption:
        'The duplicate 3 is the actual intermediate array state. The local key still holds 1, which is written back at the end of the pass.',
    },
    walkthrough: {
      input: [3, 1, 2, 4],
      moments: [
        {
          select: initial,
          title: 'Start with a one-value prefix',
          detail: 'The prefix containing 3 is sorted. The first key is at index 1.',
        },
        {
          select: (frame) => frame.operation === 'variable' && frame.variables.key === 1,
          title: 'Save the key',
          detail: 'The inspector stores 1 separately before its original slot changes.',
        },
        {
          select: operation('compare'),
          title: 'Compare with the saved key',
          detail: 'The array operand is 3, which is larger than 1.',
        },
        {
          select: operation('shift'),
          title: 'Shift 3 one position right',
          detail: 'Two 3s appear temporarily. The saved key remains 1.',
        },
        {
          select: operation('write'),
          title: 'Insert 1 at the opening',
          detail: 'Writing the key back makes the first two positions a sorted prefix.',
        },
        {
          select: (frame) =>
            frame.operation === 'describe' && frame.description.includes('Skip the write'),
          title: 'Skip an unnecessary write',
          detail: 'The key 4 is already in order. There is no shift or final write on this pass.',
        },
        {
          select: done,
          title: 'The array is sorted',
          detail:
            'Every key has been considered and the sorted prefix now covers the entire array.',
        },
      ],
    },
    complexity: [
      'Sorted input makes one successful boundary check and one failed element comparison per pass, with no shifts or final key writes. That gives linear best-case time.',
      'Each rightward shift corresponds to one inversion involving the incoming key and a larger earlier value. With few inversions, the backwards scans stop quickly. Typical random input and reverse order lead to quadratic time.',
      'The saved key and loop indices take constant auxiliary space. The algorithm modifies the original array and the trace recorder stores history separately.',
    ],
    optimization:
      'When j + 1 equals i, the key is still in its original cell. Skipping that write reduces work on sorted and nearly sorted inputs.',
    advantages:
      'The algorithm is stable, in place, and adaptive. It does relatively little work when most values are close to their final positions.',
    limitations:
      'Many inversions require many shifts and writes. Intermediate arrays can contain duplicate values while the saved key lives outside the array.',
    mistakes: [
      'Save key before shifting, since the first write can overwrite its original cell.',
      'Check j is nonnegative before reading values[j].',
      'Use a strict greater-than comparison so equal values keep their relative order.',
      'Insert at j + 1. The final cursor can be −1 when the key belongs at index 0.',
    ],
    questions: [
      {
        prompt: 'The array temporarily shows [3, 3, 2]. Where is the original 1?',
        options: [
          option(
            'It has been discarded',
            'The next insertion needs the original value, so it was saved.',
          ),
          answer(
            'In the local key variable',
            'A shift overwrites the array slot, while the key still holds the incoming value.',
          ),
          option(
            'In the sorted prefix',
            'The key joins the prefix after it is written into the opening.',
          ),
        ],
      },
      {
        prompt: 'Why should the comparison be strict?',
        options: [
          answer(
            'Earlier equal values should stay ahead of the incoming key',
            'Equal values do not move past the new key if only larger values shift.',
          ),
          option(
            'It prevents an out-of-bounds read',
            'The cursor boundary check prevents that read.',
          ),
          option(
            'It eliminates shifts for every input',
            'Values strictly larger than the key still shift.',
          ),
        ],
      },
      {
        prompt: 'When can a pass skip its final write?',
        options: [
          option(
            'Whenever it shifts at least one element',
            'After shifting, writing the saved key back is essential.',
          ),
          option(
            'When the cursor reaches −1',
            'The saved key then belongs at index 0, a different position.',
          ),
          answer(
            'When the opening is the key’s original position',
            'The original cell still contains the key because no shift was needed.',
          ),
        ],
      },
    ],
    related: ['bubble-sort', 'selection-sort'],
  },
};

export function getAlgorithmLesson(id: string) {
  return Object.hasOwn(lessons, id) ? lessons[id] : undefined;
}

export type EntryKind = 'algorithm' | 'data-structure' | 'technique';

export interface CurriculumEntry {
  readonly id: string;
  readonly name: string;
  readonly kind: EntryKind;
  readonly description: string;
  readonly prerequisites?: readonly string[];
  readonly practice?: readonly {
    title: string;
    provider: string;
    description: string;
    href: string;
  }[];
}

export type CategoryIcon =
  | 'sorting'
  | 'search'
  | 'array'
  | 'link'
  | 'layers'
  | 'hash'
  | 'recursion'
  | 'tree'
  | 'graph'
  | 'heap'
  | 'greedy'
  | 'dynamic';

export interface DsaCategory {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly description: string;
  readonly icon: CategoryIcon;
  readonly order: number;
  readonly entries: readonly CurriculumEntry[];
}

function entry(id: string, name: string, kind: EntryKind, description: string): CurriculumEntry {
  return { id, name, kind, description };
}

export const bubbleSortTopic = {
  id: 'bubble-sort',
  name: 'Bubble Sort',
  kind: 'algorithm',
  description:
    'Compare adjacent values and follow the passes that move larger elements toward the end. This implementation stops after a pass with no swaps.',
  prerequisites: ['arrays'],
  practice: [
    {
      title: 'Sorting: Bubble Sort',
      provider: 'HackerRank',
      description: 'Count swaps and identify the first and last elements after sorting.',
      href: 'https://www.hackerrank.com/challenges/ctci-bubble-sort/problem',
    },
  ],
} as const satisfies CurriculumEntry;

export const sortingCategory = {
  id: 'sorting',
  slug: 'sorting',
  name: 'Sorting',
  icon: 'sorting',
  order: 1,
  description:
    'Order collections and compare how sorting strategies trade time, space, and stability.',
  entries: [
    bubbleSortTopic,
    entry(
      'selection-sort',
      'Selection Sort',
      'algorithm',
      'Study sorting by repeatedly selecting an extreme value.',
    ),
    entry(
      'insertion-sort',
      'Insertion Sort',
      'algorithm',
      'Study how a sorted prefix grows as values are inserted.',
    ),
    entry(
      'merge-sort',
      'Merge Sort',
      'algorithm',
      'Explore divide and conquer through merging sorted runs.',
    ),
    entry(
      'quick-sort',
      'Quick Sort',
      'algorithm',
      'Explore how partitioning organizes values around a pivot.',
    ),
  ],
} as const satisfies DsaCategory;

export const dsaCategories = [
  sortingCategory,
  {
    id: 'searching',
    slug: 'searching',
    name: 'Searching',
    icon: 'search',
    order: 2,
    description: 'Find values in sequences and learn how sorted input changes the search space.',
    entries: [
      entry(
        'linear-search',
        'Linear Search',
        'algorithm',
        'Study sequential search in an unordered collection.',
      ),
      entry('binary-search', 'Binary Search', 'algorithm', 'Study search over an ordered range.'),
    ],
  },
  {
    id: 'arrays-and-strings',
    slug: 'arrays-and-strings',
    name: 'Arrays & Strings',
    icon: 'array',
    order: 3,
    description: 'Work with indexed sequences and patterns for processing contiguous data.',
    entries: [
      entry(
        'arrays',
        'Arrays',
        'data-structure',
        'Explore indexed collections and their core operations.',
      ),
      entry(
        'strings',
        'Strings',
        'data-structure',
        'Explore sequences of characters and their representations.',
      ),
      entry(
        'two-pointers',
        'Two Pointers',
        'technique',
        'Study problems that track two positions within a collection.',
      ),
      entry(
        'sliding-window',
        'Sliding Window',
        'technique',
        'Study problems that work with contiguous ranges of data.',
      ),
    ],
  },
  {
    id: 'linked-lists',
    slug: 'linked-lists',
    name: 'Linked Lists',
    icon: 'link',
    order: 4,
    description: 'Explore collections whose nodes are connected by references.',
    entries: [
      entry(
        'singly-linked-list',
        'Singly Linked List',
        'data-structure',
        'Study nodes connected in one direction.',
      ),
      entry(
        'doubly-linked-list',
        'Doubly Linked List',
        'data-structure',
        'Study nodes connected to both neighbors.',
      ),
    ],
  },
  {
    id: 'stacks-and-queues',
    slug: 'stacks-and-queues',
    name: 'Stacks & Queues',
    icon: 'layers',
    order: 5,
    description: 'Control access based on when an item was added.',
    entries: [
      entry('stack', 'Stack', 'data-structure', 'Explore last-in, first-out access.'),
      entry('queue', 'Queue', 'data-structure', 'Explore first-in, first-out access.'),
    ],
  },
  {
    id: 'hashing',
    slug: 'hashing',
    name: 'Hashing',
    icon: 'hash',
    order: 6,
    description: 'Study key-based lookup, hash functions, and collisions.',
    entries: [
      entry(
        'hash-table',
        'Hash Table',
        'data-structure',
        'Explore storing and finding values by key.',
      ),
      entry(
        'collision-handling',
        'Collision Handling',
        'technique',
        'Compare approaches when keys map to the same location.',
      ),
    ],
  },
  {
    id: 'recursion-and-backtracking',
    slug: 'recursion-and-backtracking',
    name: 'Recursion & Backtracking',
    icon: 'recursion',
    order: 7,
    description: 'Reason about base cases, smaller subproblems, and branching choices.',
    entries: [
      entry(
        'recursion',
        'Recursion',
        'technique',
        'Understand base cases and how calls return through the call stack.',
      ),
      entry(
        'backtracking',
        'Backtracking',
        'technique',
        'Explore alternatives and abandon invalid paths.',
      ),
    ],
  },
  {
    id: 'trees',
    slug: 'trees',
    name: 'Trees',
    icon: 'tree',
    order: 8,
    description: 'Represent hierarchical data and reason about paths and traversal order.',
    entries: [
      entry(
        'binary-tree',
        'Binary Tree',
        'data-structure',
        'Study hierarchies with at most two children per node.',
      ),
      entry(
        'binary-search-tree',
        'Binary Search Tree',
        'data-structure',
        'Explore how ordering affects tree operations.',
      ),
      entry(
        'in-order-traversal',
        'In-order Traversal',
        'algorithm',
        'Visit a binary tree in left-root-right order.',
      ),
    ],
  },
  {
    id: 'graphs',
    slug: 'graphs',
    name: 'Graphs',
    icon: 'graph',
    order: 9,
    description: 'Model networks and study exploration, reachability, and paths.',
    entries: [
      entry(
        'graph-representation',
        'Graph Representation',
        'data-structure',
        'Compare ways to represent vertices and edges.',
      ),
      entry(
        'breadth-first-search',
        'Breadth-first Search',
        'algorithm',
        'Explore a graph layer by layer.',
      ),
      entry(
        'depth-first-search',
        'Depth-first Search',
        'algorithm',
        'Explore a branch before returning to alternatives.',
      ),
    ],
  },
  {
    id: 'heaps',
    slug: 'heaps',
    name: 'Heaps',
    icon: 'heap',
    order: 10,
    description: 'Work with partially ordered structures for priority-based access.',
    entries: [
      entry(
        'binary-heap',
        'Binary Heap',
        'data-structure',
        'Study the heap property and its array representation.',
      ),
      entry(
        'priority-queue',
        'Priority Queue',
        'data-structure',
        'Retrieve items according to priority.',
      ),
    ],
  },
  {
    id: 'greedy-algorithms',
    slug: 'greedy-algorithms',
    name: 'Greedy Algorithms',
    icon: 'greedy',
    order: 11,
    description: 'Investigate when local choices lead to a globally optimal result.',
    entries: [
      entry(
        'greedy-choice',
        'Greedy Choice',
        'technique',
        'Reason about when a local choice is safe.',
      ),
      entry(
        'activity-selection',
        'Activity Selection',
        'algorithm',
        'Study selecting non-overlapping activities from a schedule.',
      ),
    ],
  },
  {
    id: 'dynamic-programming',
    slug: 'dynamic-programming',
    name: 'Dynamic Programming',
    icon: 'dynamic',
    order: 12,
    description: 'Reuse results across overlapping subproblems and reason about state transitions.',
    entries: [
      entry(
        'memoization',
        'Memoization',
        'technique',
        'Store and reuse results from repeated subproblems.',
      ),
      entry(
        'tabulation',
        'Tabulation',
        'technique',
        'Build up answers from smaller subproblems in a table.',
      ),
      entry(
        'longest-common-subsequence',
        'Longest Common Subsequence',
        'algorithm',
        'Study how to compare two sequences through overlapping subproblems.',
      ),
    ],
  },
] as const satisfies readonly DsaCategory[];

export type CategoryId = (typeof dsaCategories)[number]['id'];
export const categories: readonly (DsaCategory & { readonly id: CategoryId })[] = [
  ...dsaCategories,
].sort((a, b) => a.order - b.order);
export const curriculum = categories.flatMap((category) =>
  category.entries.map((entry) => ({ category, entry })),
);
export const kindTitles: Record<EntryKind, string> = {
  algorithm: 'Algorithm',
  'data-structure': 'Data structure',
  technique: 'Technique',
};

const topicGroups = [
  {
    name: 'Foundations',
    topics: [
      [
        'arrays',
        'Arrays',
        'Explore indexed collections and the operations that underpin many DSA problems.',
      ],
      [
        'searching',
        'Searching',
        'Explore how to locate values in collections with different properties.',
      ],
      ['sorting', 'Sorting', 'Study strategies for ordering data and the trade-offs between them.'],
      [
        'recursion',
        'Recursion',
        'Break problems into smaller instances and reason about base cases and the call stack.',
      ],
    ],
  },
  {
    name: 'Core structures',
    topics: [
      ['linked-lists', 'Linked Lists', 'Explore collections built from nodes and references.'],
      [
        'stacks-and-queues',
        'Stacks and Queues',
        'Explore structures that control the order in which items are processed.',
      ],
      [
        'hashing',
        'Hashing',
        'Study key-based lookup, collisions, and how they affect performance.',
      ],
    ],
  },
  {
    name: 'Problem-solving patterns',
    topics: [
      [
        'two-pointers',
        'Two Pointers',
        'Study problems that track two positions within a collection.',
      ],
      [
        'sliding-window',
        'Sliding Window',
        'Study problems that work with contiguous ranges of data.',
      ],
    ],
  },
  {
    name: 'Trees and graphs',
    topics: [
      ['trees', 'Trees', 'Explore hierarchical data and ways to reason about its structure.'],
      ['heaps', 'Heaps', 'Study priority-based access and the properties that support it.'],
      ['graphs', 'Graphs', 'Explore relationships represented as vertices and edges.'],
    ],
  },
  {
    name: 'Advanced techniques',
    topics: [
      [
        'backtracking',
        'Backtracking',
        'Study problems that explore alternatives and abandon invalid paths.',
      ],
      [
        'dynamic-programming',
        'Dynamic Programming',
        'Study problems with overlapping subproblems and reusable results.',
      ],
      [
        'advanced-data-structures',
        'Advanced Data Structures',
        'Explore specialized structures for more demanding operations.',
      ],
    ],
  },
] as const;

export const learningGroups = topicGroups.map(({ name, topics }) => ({
  name,
  topics: topics.map(([slug, title, description]) => ({
    path: `/learn/${slug}`,
    title,
    description,
    group: name,
  })),
}));

export const topics = learningGroups.flatMap((group) => group.topics);

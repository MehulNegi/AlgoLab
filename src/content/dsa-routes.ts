import { categories, type DsaCategory, type CurriculumEntry } from './dsa';

export const dsaPath = '/dsa';
export const categoryPath = (category: DsaCategory) => `${dsaPath}/${category.slug}`;
export const entryPath = (category: DsaCategory, entry: CurriculumEntry) =>
  `${categoryPath(category)}/${entry.id}`;

export function normalizePath(path: string) {
  return path.toLowerCase().replace(/\/+$/, '') || '/';
}

export function resolveDsaRoute(path: string) {
  const normalized = normalizePath(path);
  if (normalized === dsaPath) return { kind: 'library' } as const;
  const [, section, slug, topic, ...rest] = normalized.split('/');
  if (section !== 'dsa' || !slug || rest.length) return undefined;
  const category = categories.find((item) => item.slug === slug);
  if (!category) return undefined;
  if (!topic) return { kind: 'category', category } as const;
  const entry = category.entries.find((item) => item.id === topic);
  return entry ? ({ kind: 'entry', category, entry } as const) : undefined;
}

export const legacyTopics = {
  arrays: '/dsa/arrays-and-strings/arrays',
  searching: '/dsa/searching',
  sorting: '/dsa/sorting',
  recursion: '/dsa/recursion-and-backtracking/recursion',
  'linked-lists': '/dsa/linked-lists',
  'stacks-and-queues': '/dsa/stacks-and-queues',
  hashing: '/dsa/hashing',
  'two-pointers': '/dsa/arrays-and-strings/two-pointers',
  'sliding-window': '/dsa/arrays-and-strings/sliding-window',
  trees: '/dsa/trees',
  heaps: '/dsa/heaps',
  graphs: '/dsa/graphs',
  backtracking: '/dsa/recursion-and-backtracking/backtracking',
  'dynamic-programming': '/dsa/dynamic-programming',
  'advanced-data-structures': '/dsa',
} as const;
const legacyDestinations = new Map(
  Object.entries(legacyTopics).map(([slug, path]) => [`/learn/${slug}`, path]),
);

export function resolveLearningPath(path: string) {
  const normalized = normalizePath(path);
  const canonical = legacyDestinations.get(normalized) ?? normalized;
  return resolveDsaRoute(canonical) ? canonical : undefined;
}

export const detailTabs = ['overview', 'visualize', 'code', 'practice'] as const;
export type DetailTab = (typeof detailTabs)[number];
export function resolveDetailTab(value: string | null): DetailTab {
  return detailTabs.find((tab) => tab === value) ?? 'overview';
}

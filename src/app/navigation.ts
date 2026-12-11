import {
  Activity,
  Bookmark,
  Braces,
  Code2,
  GitCompareArrows,
  LayoutGrid,
  LibraryBig,
  Settings,
  TrendingUp,
} from 'lucide-react';
import { categories, curriculum, kindTitles } from '@/content/dsa';
import {
  categoryPath,
  dsaPath,
  entryPath,
  normalizePath,
  resolveDsaRoute,
} from '@/content/dsa-routes';

export const overview = {
  path: '/',
  title: 'Overview',
  icon: LayoutGrid,
  description: 'Your DSA learning workspace.',
};

export const tools = [
  {
    path: '/visualizer',
    title: 'Algorithm Visualizer',
    icon: Activity,
    description:
      'Follow algorithm state one step at a time and inspect how it changes across an execution trace.',
  },
  {
    path: '/structures',
    title: 'Data Structure Playground',
    icon: Braces,
    description:
      'Explore how data structures respond to operations and how their internal state changes.',
  },
  {
    path: '/code',
    title: 'Code Playground',
    icon: Code2,
    description:
      'A dedicated workspace for writing, running, and debugging your DSA implementations.',
  },
  {
    path: '/compare',
    title: 'Algorithm Comparison',
    icon: GitCompareArrows,
    description: 'Compare execution behavior and complexity side by side on the same input.',
  },
];

export const personal = [
  {
    path: '/progress',
    title: 'Learning Progress',
    icon: TrendingUp,
    description: 'Review completed topics and track your progress through the curriculum.',
  },
  {
    path: '/bookmarks',
    title: 'Bookmarks',
    icon: Bookmark,
    description: 'Revisit the topics and workspace resources you want to keep close.',
  },
  {
    path: '/settings',
    title: 'Settings',
    icon: Settings,
    description: 'Manage your workspace preferences.',
  },
];

export const library = {
  path: dsaPath,
  title: 'DSA Library',
  icon: LibraryBig,
  description: 'Browse the data structures and algorithms curriculum.',
};

export const toolLinks = tools.filter(({ path }) => path === '/code' || path === '/compare');

const searchable = [
  { ...overview, context: 'General' },
  { ...library, context: 'General' },
  ...categories.map((category) => ({
    path: categoryPath(category),
    title: category.name,
    context: 'DSA Library',
  })),
  ...curriculum.map(({ category, entry }) => ({
    path: entryPath(category, entry),
    title: entry.name,
    context: `${category.name} · ${kindTitles[entry.kind]}`,
  })),
  ...tools
    .filter(({ path }) => path !== '/visualizer')
    .map((item) => ({ ...item, context: 'Tools' })),
  {
    path: '/visualizer/demo',
    title: 'Synthetic trace demo',
    context: 'Tools · Development fixture',
  },
  ...personal.map((item) => ({ ...item, context: 'Personal' })),
];

export function searchNavigation(query: string) {
  const term = query.trim().toLowerCase();
  if (!term) return searchable;
  const words = term.split(/\s+/);
  return searchable
    .filter(({ title, context }) => {
      const haystack = `${title} ${context}`.toLowerCase();
      return words.every((word) => haystack.includes(word));
    })
    .sort(
      (a, b) => Number(b.title.toLowerCase() === term) - Number(a.title.toLowerCase() === term),
    );
}

export function resolveBreadcrumbs(pathname: string): { title: string; path?: string }[] {
  const path = normalizePath(pathname);
  const route = resolveDsaRoute(path);
  if (route?.kind === 'library') return [{ title: library.title }];
  if (route?.kind === 'category')
    return [{ title: library.title, path: dsaPath }, { title: route.category.name }];
  if (route?.kind === 'entry')
    return [
      { title: library.title, path: dsaPath },
      { title: route.category.name, path: categoryPath(route.category) },
      { title: route.entry.name },
    ];
  if (path.startsWith('/dsa/'))
    return [{ title: library.title, path: dsaPath }, { title: 'Page not found' }];
  const staticPage = searchable.find((item) => item.path === path);
  return staticPage
    ? [{ title: staticPage.context.split(' · ')[0] }, { title: staticPage.title }]
    : [{ title: 'Page not found' }];
}

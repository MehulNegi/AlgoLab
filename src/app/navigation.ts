import {
  Activity,
  Bookmark,
  Braces,
  Code2,
  GitCompareArrows,
  LayoutGrid,
  Settings,
  TrendingUp,
} from 'lucide-react';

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

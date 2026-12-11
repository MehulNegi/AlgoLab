import {
  ArrowDownUp,
  Binary,
  Brackets,
  GitBranch,
  Hash,
  Layers,
  Link2,
  ListOrdered,
  Network,
  Repeat2,
  Search,
  Target,
  type LucideIcon,
} from 'lucide-react';

import type { CategoryIcon } from '@/content/dsa';

export const categoryIcons: Record<CategoryIcon, LucideIcon> = {
  sorting: ArrowDownUp,
  search: Search,
  array: Brackets,
  link: Link2,
  layers: Layers,
  hash: Hash,
  recursion: Repeat2,
  tree: GitBranch,
  graph: Network,
  heap: ListOrdered,
  greedy: Target,
  dynamic: Binary,
};

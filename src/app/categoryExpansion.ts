import { dsaCategories, type CategoryId } from '@/content/dsa';

const key = 'algolab.dsa.expanded';
const categoryIds = new Set<string>(dsaCategories.map(({ id }) => id));

export function readExpandedCategories(storage: Pick<Storage, 'getItem'>): CategoryId[] {
  try {
    const stored: unknown = JSON.parse(storage.getItem(key) ?? 'null');
    if (Array.isArray(stored)) {
      return [
        ...new Set(
          stored.filter((id): id is CategoryId => typeof id === 'string' && categoryIds.has(id)),
        ),
      ];
    }
  } catch {
    // Use the default when storage cannot be read.
  }
  return ['sorting'];
}

export function writeExpandedCategories(
  storage: Pick<Storage, 'setItem'>,
  categories: readonly CategoryId[],
) {
  try {
    storage.setItem(key, JSON.stringify(categories));
  } catch {
    // Keep the in-memory preferences when storage is unavailable.
  }
}

export function isCategoryExpanded(
  id: CategoryId,
  saved: readonly CategoryId[],
  active: string | undefined,
  pathname: string,
  closedAt: string | undefined,
) {
  return saved.includes(id) || (id === active && pathname !== closedAt);
}

import { describe, expect, it } from 'vitest';
import { library, overview, personal, tools } from '@/app/navigation';
import { categories, curriculum } from '@/content/dsa';
import { categoryPath, entryPath, legacyTopics } from '@/content/dsa-routes';
import { normalizeRecent } from '@/features/overview/recent';

describe('Workspace navigation', () => {
  it('defines unique destinations and includes every learning topic', () => {
    const paths = [
      ...[overview, library, ...tools, ...personal].map(({ path }) => path),
      ...categories.map(categoryPath),
      ...curriculum.map(({ category, entry }) => entryPath(category, entry)),
    ];
    expect(new Set(paths).size).toBe(paths.length);
    expect(Object.keys(legacyTopics)).toHaveLength(15);
    expect(categories.every(({ entries }) => entries.length > 0)).toBe(true);
  });
});

describe('recent topic storage', () => {
  it('preserves order while dropping duplicates and invalid entries', () => {
    expect(normalizeRecent(['/learn/graphs', '/', null, '/learn/arrays', '/learn/graphs'])).toEqual(
      ['/dsa/graphs', '/dsa/arrays-and-strings/arrays'],
    );
  });

  it('bounds valid history and recovers from an unexpected payload', () => {
    expect(
      normalizeRecent(curriculum.map(({ category, entry }) => entryPath(category, entry))),
    ).toHaveLength(5);
    expect(normalizeRecent({ path: '/learn/arrays' })).toEqual([]);
  });
});

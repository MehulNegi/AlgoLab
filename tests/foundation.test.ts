import { describe, expect, it } from 'vitest';
import { overview, personal, tools } from '@/app/navigation';
import { learningGroups, topics } from '@/content/topics';
import { normalizeRecent } from '@/features/overview/recent';

describe('Phase 1 catalog', () => {
  it('defines unique destinations and includes every learning topic', () => {
    const paths = [overview, ...tools, ...topics, ...personal].map(({ path }) => path);
    expect(new Set(paths).size).toBe(paths.length);
    expect(topics).toHaveLength(15);
    expect(learningGroups.every(({ topics: entries }) => entries.length > 0)).toBe(true);
  });
});

describe('recent topic storage', () => {
  it('preserves order while dropping duplicates and invalid entries', () => {
    expect(normalizeRecent(['/learn/graphs', '/', null, '/learn/arrays', '/learn/graphs'])).toEqual(
      ['/learn/graphs', '/learn/arrays'],
    );
  });

  it('bounds valid history and recovers from an unexpected payload', () => {
    expect(normalizeRecent(topics.map(({ path }) => path))).toHaveLength(5);
    expect(normalizeRecent({ path: '/learn/arrays' })).toEqual([]);
  });
});

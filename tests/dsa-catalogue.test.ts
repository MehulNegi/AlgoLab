import { describe, expect, it } from 'vitest';
import { algorithmRegistry } from '@/algorithms/registry';
import {
  isCategoryExpanded,
  readExpandedCategories,
  writeExpandedCategories,
} from '@/app/categoryExpansion';
import { resolveBreadcrumbs, searchNavigation } from '@/app/navigation';
import { bubbleSortTopic, categories, curriculum, sortingCategory } from '@/content/dsa';
import {
  categoryPath,
  entryPath,
  legacyTopics,
  resolveDetailTab,
  resolveDsaRoute,
  resolveLearningPath,
} from '@/content/dsa-routes';
import { executableEntry, implementationProgress } from '@/features/dsa/catalogue';
import { normalizeRecent } from '@/features/overview/recent';
import { runRegisteredAlgorithm } from '@/features/visualizer/session';
import { readWorkspacePreferences } from '@/features/visualizer/workspacePreferences';

describe('DSA catalogue', () => {
  it('has unique category and entry identifiers, slugs, and learning positions', () => {
    expect(categories).toHaveLength(12);
    for (const field of ['id', 'slug', 'order'] as const) {
      expect(new Set(categories.map((category) => category[field])).size).toBe(12);
    }
    expect(new Set(curriculum.map(({ entry }) => entry.id)).size).toBe(curriculum.length);
    expect(new Set(curriculum.map(({ entry }) => entry.kind)).size).toBe(3);
    for (const { entry } of curriculum) {
      for (const id of entry.prerequisites ?? []) {
        expect(curriculum.some(({ entry }) => entry.id === id)).toBe(true);
      }
    }
  });

  it('joins executable algorithms by ID and counts availability independently from curricular topics', () => {
    expect(executableEntry(bubbleSortTopic)).toBe(algorithmRegistry.get('bubble-sort'));
    expect(implementationProgress(sortingCategory)).toEqual({ total: 5, implemented: 4 });
    const arrays = categories.find(({ id }) => id === 'arrays-and-strings')!;
    expect(implementationProgress(arrays)).toEqual({ total: 0, implemented: 0 });
    expect(executableEntry({ ...bubbleSortTopic, kind: 'technique' })).toBeUndefined();
    expect(executableEntry(sortingCategory.entries[1])).toBe(
      algorithmRegistry.get('selection-sort'),
    );
    expect(executableEntry(sortingCategory.entries[2])).toBe(
      algorithmRegistry.get('insertion-sort'),
    );
    expect(executableEntry(sortingCategory.entries[3])).toBe(algorithmRegistry.get('merge-sort'));
    expect(executableEntry(sortingCategory.entries[4])).toBeUndefined();
    expect(
      algorithmRegistry.entries.every(({ id }) =>
        curriculum.some(({ entry }) => entry.id === id && entry.kind === 'algorithm'),
      ),
    ).toBe(true);
  });
});

describe('DSA destinations', () => {
  it('resolves the library, category and direct entry destinations', async () => {
    expect(resolveDsaRoute('/dsa/')).toEqual({ kind: 'library' });
    expect(resolveDsaRoute(categoryPath(sortingCategory))).toMatchObject({
      kind: 'category',
      category: { id: 'sorting' },
    });
    const path = entryPath(sortingCategory, bubbleSortTopic);
    const direct = resolveDsaRoute(path);
    expect(direct).toMatchObject({
      kind: 'entry',
      category: { id: 'sorting' },
      entry: { id: 'bubble-sort' },
    });
    if (direct?.kind !== 'entry') throw new Error('Bubble Sort page is missing.');
    const execution = await runRegisteredAlgorithm(executableEntry(direct.entry)!, [3, -1, 0]);
    expect(execution.frameAt(execution.finalStep).values).toEqual([-1, 0, 3]);
    expect(resolveDetailTab('visualize')).toBe('visualize');
    expect(resolveDetailTab('python')).toBe('overview');
  });

  it.each([
    '/dsa/unknown',
    '/dsa/trees/bubble-sort',
    '/dsa/sorting/unknown',
    '/dsa/sorting/bubble-sort/more',
  ])('rejects invalid route %s and provides a library breadcrumb', (path) => {
    expect(resolveDsaRoute(path)).toBeUndefined();
    expect(resolveBreadcrumbs(path)).toEqual([
      { title: 'DSA Library', path: '/dsa' },
      { title: 'Page not found' },
    ]);
  });

  it('provides every old learning topic with a valid canonical destination', () => {
    for (const [slug, destination] of Object.entries(legacyTopics)) {
      expect(resolveLearningPath(`/learn/${slug}`)).toBe(destination);
      expect(resolveDsaRoute(destination)).toBeDefined();
    }
    expect(resolveLearningPath('/learn/nonexistent')).toBeUndefined();
  });

  it('searches topic titles and category context and provides section breadcrumbs', () => {
    expect(searchNavigation('sorting bubble')[0]).toMatchObject({
      path: '/dsa/sorting/bubble-sort',
      context: 'Sorting · Algorithm',
    });
    expect(searchNavigation('sorting')[0]).toMatchObject({ path: '/dsa/sorting' });
    expect(searchNavigation('playground').map(({ path }) => path)).toContain('/structures');
    expect(searchNavigation('definitely absent')).toEqual([]);
    expect(resolveBreadcrumbs('/dsa/sorting/bubble-sort')).toEqual([
      { title: 'DSA Library', path: '/dsa' },
      { title: 'Sorting', path: '/dsa/sorting' },
      { title: 'Bubble Sort' },
    ]);
  });
});

describe('stored preference compatibility', () => {
  it('persists expanded categories and opens active direct routes regardless of saved state', () => {
    const preferences = new Map<string, string>();
    const storage = {
      getItem: (key: string) => preferences.get(key) ?? null,
      setItem: (key: string, value: string) => {
        preferences.set(key, value);
      },
    };
    writeExpandedCategories(storage, ['graphs', 'trees']);
    expect(readExpandedCategories(storage)).toEqual(['graphs', 'trees']);
    const path = '/dsa/sorting/bubble-sort';
    expect(
      isCategoryExpanded('sorting', readExpandedCategories(storage), 'sorting', path, undefined),
    ).toBe(true);
    expect(
      isCategoryExpanded('sorting', readExpandedCategories(storage), 'sorting', path, path),
    ).toBe(false);
    expect(
      isCategoryExpanded('graphs', readExpandedCategories(storage), 'sorting', path, undefined),
    ).toBe(true);
  });

  it('canonicalizes recent visits without duplicating migrated entries and reads the prior visualizer key', () => {
    expect(
      normalizeRecent([
        '/learn/graphs',
        '/dsa/graphs',
        '/learn/arrays',
        '/dsa/sorting/bubble-sort',
        '/missing',
      ]),
    ).toEqual(['/dsa/graphs', '/dsa/arrays-and-strings/arrays', '/dsa/sorting/bubble-sort']);
    expect(
      readWorkspacePreferences({
        getItem: (key) =>
          key === 'algolab.visualizer.layout' ? '{"layout":"visual","ratio":0.58}' : null,
      }),
    ).toEqual({ layout: 'visual', ratio: 0.58 });
  });
});

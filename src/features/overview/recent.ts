import { resolveLearningPath } from '@/content/dsa-routes';

const storageKey = 'algolab.recent';

export function normalizeRecent(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [
    ...new Set(
      value.flatMap((path: unknown) => {
        const canonical = typeof path === 'string' ? resolveLearningPath(path) : undefined;
        return canonical ? [canonical] : [];
      }),
    ),
  ].slice(0, 5);
}

export function readRecent() {
  try {
    return normalizeRecent(JSON.parse(localStorage.getItem(storageKey) ?? '[]'));
  } catch {
    return [];
  }
}

export function recordTopic(path: string) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(normalizeRecent([path, ...readRecent()])));
  } catch {
    // Topic pages remain available without local storage.
  }
}

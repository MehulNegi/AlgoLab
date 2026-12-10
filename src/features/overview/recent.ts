import { topics } from '@/content/topics';

const storageKey = 'algolab.recent';

export function normalizeRecent(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [
    ...new Set(
      value.filter(
        (path): path is string =>
          typeof path === 'string' && topics.some((topic) => topic.path === path),
      ),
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

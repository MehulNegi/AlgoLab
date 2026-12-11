import { algorithmRegistry, isImplemented } from '@/algorithms/registry';
import type { CurriculumEntry, DsaCategory } from '@/content/dsa';

export function executableEntry(entry: CurriculumEntry) {
  if (entry.kind !== 'algorithm') return undefined;
  const registration = algorithmRegistry.get(entry.id);
  return registration && isImplemented(registration) ? registration : undefined;
}

export function implementationProgress(category: DsaCategory) {
  const algorithms = category.entries.filter(({ kind }) => kind === 'algorithm');
  return { implemented: algorithms.filter(executableEntry).length, total: algorithms.length };
}

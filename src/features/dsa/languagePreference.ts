import { parseLanguage, type LanguageId } from '@/algorithms/languages';
import type { DetailTab } from '@/content/dsa-routes';

const key = 'algolab.language';

export function readPreferredLanguage(storage: Pick<Storage, 'getItem'>): LanguageId {
  try {
    return parseLanguage(storage.getItem(key)) ?? 'typescript';
  } catch {
    return 'typescript';
  }
}

export function writePreferredLanguage(storage: Pick<Storage, 'setItem'>, language: LanguageId) {
  try {
    storage.setItem(key, language);
  } catch {
    /* Local storage is optional. */
  }
}

export function resolveDetailLanguage(search: string, preferred: LanguageId) {
  return parseLanguage(new URLSearchParams(search).get('lang')) ?? preferred;
}

export function detailSearch(tab: DetailTab, language?: LanguageId) {
  const params = new URLSearchParams();
  if (tab !== 'overview') params.set('tab', tab);
  if (language) params.set('lang', language);
  const query = params.toString();
  return query ? `?${query}` : '';
}

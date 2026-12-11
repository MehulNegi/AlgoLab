export const languages = {
  typescript: 'TypeScript',
  python: 'Python',
  java: 'Java',
} as const;
export type LanguageId = keyof typeof languages;

export function parseLanguage(value: unknown): LanguageId | undefined {
  return typeof value === 'string' && Object.hasOwn(languages, value)
    ? (value as LanguageId)
    : undefined;
}

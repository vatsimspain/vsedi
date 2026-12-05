import es from '../renderer/i18n/locales/es.json';
import en from '../renderer/i18n/locales/en.json';

const LOCALES = { es: es.main, en: en.main };

type Language = keyof typeof LOCALES;
export type MainTextKey = keyof typeof es.main;

let language: Language = 'es';

export function setLanguage(value: unknown): void {
  if (typeof value === 'string' && value in LOCALES) {
    language = value as Language;
  }
}

export function t(
  key: MainTextKey,
  vars: Record<string, string | number> = {},
): string {
  const template = LOCALES[language][key] ?? LOCALES.es[key];
  return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
    String(vars[name] ?? ''),
  );
}

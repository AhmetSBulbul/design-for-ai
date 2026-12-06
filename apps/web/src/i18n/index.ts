import { Locale } from '@design-for-ai/shared';
import { en, TranslationSchema } from './en';
import { tr } from './tr';
import { useAppStore } from '../store/useAppStore';

export const DICTIONARIES: Record<Locale, TranslationSchema> = {
  en,
  tr,
};

export function getDictionary(locale: Locale): TranslationSchema {
  return DICTIONARIES[locale] ?? en;
}

export function formatMessage(
  template: string,
  vars?: Record<string, string | number>,
): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_match, key: string) =>
    vars[key] !== undefined ? String(vars[key]) : `{${key}}`,
  );
}

export function useI18n() {
  const locale = useAppStore((s) => s.locale);
  const setLocale = useAppStore((s) => s.setLocale);
  const dict = getDictionary(locale);

  return {
    locale,
    setLocale,
    dict,
    fmt: formatMessage,
  };
}

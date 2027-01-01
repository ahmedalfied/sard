import type { Locale } from '../types';

export interface LanguageMeta {
  code: Locale;
  /** Name in its own language, the way the library lists them. */
  name: string;
  dir: 'rtl' | 'ltr';
  /** BCP 47 tag used for dates, numbers and times. */
  intl: string;
}

/** The twelve languages the library offers, in the same order. */
export const LANGUAGES: LanguageMeta[] = [
  { code: 'ar', name: 'العربية', dir: 'rtl', intl: 'ar-EG' },
  { code: 'en', name: 'English', dir: 'ltr', intl: 'en-GB' },
  { code: 'fr', name: 'Français', dir: 'ltr', intl: 'fr-FR' },
  { code: 'es', name: 'Español', dir: 'ltr', intl: 'es-ES' },
  { code: 'pt', name: 'Português', dir: 'ltr', intl: 'pt-PT' },
  { code: 'de', name: 'Deutsch', dir: 'ltr', intl: 'de-DE' },
  { code: 'ru', name: 'Русский', dir: 'ltr', intl: 'ru-RU' },
  { code: 'tr', name: 'Türkçe', dir: 'ltr', intl: 'tr-TR' },
  { code: 'ur', name: 'اردو', dir: 'rtl', intl: 'ur-PK' },
  { code: 'hi', name: 'हिन्दी', dir: 'ltr', intl: 'hi-IN' },
  { code: 'zh', name: '中文', dir: 'ltr', intl: 'zh-CN' },
  { code: 'id', name: 'Bahasa Indonesia', dir: 'ltr', intl: 'id-ID' },
];

const byCode = new Map(LANGUAGES.map((language) => [language.code, language]));

export function languageMeta(locale: Locale): LanguageMeta {
  return byCode.get(locale) ?? LANGUAGES[0];
}

export function intlOf(locale: Locale): string {
  return languageMeta(locale).intl;
}

export function dirOf(locale: Locale): 'rtl' | 'ltr' {
  return languageMeta(locale).dir;
}

export function isRtl(locale: Locale): boolean {
  return dirOf(locale) === 'rtl';
}

export function languageName(locale: Locale): string {
  return languageMeta(locale).name;
}

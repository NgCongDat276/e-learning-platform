import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import 'dayjs/locale/en';

export const SUPPORTED_LANGUAGES = ['vi', 'en'] as const;
export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number];

const STORAGE_KEY = 'lang';

const readSavedLanguage = (): AppLanguage => {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === 'en' ? 'en' : 'vi';
};

// Every locales/<lng>/<namespace>.json is picked up automatically.
const modules = import.meta.glob('./locales/*/*.json', { eager: true, import: 'default' }) as Record<
  string,
  Record<string, unknown>
>;

const resources: Record<string, Record<string, Record<string, unknown>>> = {};
for (const [path, content] of Object.entries(modules)) {
  const [, lng, file] = path.match(/\.\/locales\/([^/]+)\/([^/]+)\.json$/) ?? [];
  if (!lng) continue;
  resources[lng] ??= {};
  resources[lng][file] = content;
}

void i18n.use(initReactI18next).init({
  resources,
  lng: readSavedLanguage(),
  fallbackLng: 'vi',
  defaultNS: 'common',
  interpolation: { escapeValue: false },
});

const applyLanguage = (lng: string) => {
  dayjs.locale(lng);
  document.documentElement.lang = lng;
  localStorage.setItem(STORAGE_KEY, lng);
};

applyLanguage(i18n.language);
i18n.on('languageChanged', applyLanguage);

/** Locale code for toLocaleString / toLocaleDateString. */
export const getNumberLocale = (): string => (i18n.language === 'en' ? 'en-US' : 'vi-VN');

export default i18n;

import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';
import en from './en.json';
import kn from './kn.json';
import { LanguageCode } from '../core/types';

const deviceLang = Localization.getLocales?.()?.[0]?.languageCode;
const initialLang: LanguageCode = deviceLang === 'kn' ? 'kn' : 'en';

if (!i18next.isInitialized) {
  void i18next.use(initReactI18next).init({
    resources: {
      en: { translation: en },
      kn: { translation: kn },
    },
    lng: initialLang,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
    compatibilityJSON: 'v4',
  });
}

export function setAppLanguage(lang: LanguageCode): Promise<unknown> {
  return i18next.changeLanguage(lang);
}

export default i18next;

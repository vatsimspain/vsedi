import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import es from './locales/es.json';
import en from './locales/en.json';
import { STORAGE_KEYS } from '../../const/app.config';

i18n.on('languageChanged', (language) => {
  window.electron?.app.setLanguage(language);
});

i18n.use(initReactI18next).init({
  resources: {
    es: { translation: es },
    en: { translation: en },
  },
  lng: localStorage.getItem(STORAGE_KEYS.language) ?? 'es',
  fallbackLng: 'es',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;

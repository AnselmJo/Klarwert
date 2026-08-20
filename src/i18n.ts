import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import rechnerDe from "./locales/de/rechner.json";
import rechnerEn from "./locales/en/rechner.json";
import appDe from "./locales/de/app.json";
import appEn from "./locales/en/app.json";

export const defaultNS = "app";
export const resources = {
  de: {
    app: appDe,
    rechner: rechnerDe,
  },
  en: {
    app: appEn,
    rechner: rechnerEn,
  },
} as const;

i18n.use(initReactI18next).init({
  resources,
  lng: "de",
  fallbackLng: "de",
  ns: ["app", "rechner"],
  defaultNS,
  interpolation: {
    escapeValue: false, // react already safes from xss
  },
});

export default i18n;

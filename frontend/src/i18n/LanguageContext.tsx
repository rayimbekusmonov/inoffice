import React, { createContext, useContext, useState, useEffect } from "react";
import { translations, Language, TranslationKey } from "./translations";
import { getTelegramWebApp } from "../telegram";

interface LanguageContextType {
  lang: Language;
  language: Language;
  setLang: (lang: Language) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: "uz",
  language: "uz",
  setLang: () => {},
  t: (key) => translations.uz[key] || key,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    // 1. localStorage dan tekshirish
    const saved = localStorage.getItem("inoffice_lang") as Language | null;
    if (saved === "uz" || saved === "ru") {
      return saved;
    }

    // 2. Telegram WebApp ning language_code sini tekshirish
    try {
      const tg = getTelegramWebApp();
      const code = (tg as any)?.initDataUnsafe?.user?.language_code;
      if (typeof code === "string" && code.toLowerCase().startsWith("ru")) {
        return "ru";
      }
    } catch {
      // ignore
    }

    return "uz";
  });

  function setLang(newLang: Language) {
    setLangState(newLang);
    localStorage.setItem("inoffice_lang", newLang);
  }

  function t(key: TranslationKey): string {
    const dict = translations[lang] || translations.uz;
    return dict[key] || translations.uz[key] || key;
  }

  return (
    <LanguageContext.Provider value={{ lang, language: lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

/**
 * Zamonaviy, ixcham va chiroyli til o'zgartirgich komponenti
 */
export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className={`inline-flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 text-xs font-semibold select-none shadow-xs ${className}`}
    >
      <button
        type="button"
        onClick={() => setLang("uz")}
        className={`px-2 py-1 rounded-lg transition-all duration-150 flex items-center gap-1 ${
          lang === "uz"
            ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
            : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
        }`}
      >
        <span>🇺🇿</span>
        <span>O'z</span>
      </button>

      <button
        type="button"
        onClick={() => setLang("ru")}
        className={`px-2 py-1 rounded-lg transition-all duration-150 flex items-center gap-1 ${
          lang === "ru"
            ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
            : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
        }`}
      >
        <span>🇷🇺</span>
        <span>Ру</span>
      </button>
    </div>
  );
}

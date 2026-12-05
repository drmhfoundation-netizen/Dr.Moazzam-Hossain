import { createContext, useContext, useState, ReactNode } from 'react';

type Lang = 'bn' | 'en';
type TF = (bn?: string | null, en?: string | null) => string;
const Ctx = createContext<any>(null);

// Only the UI language choice is kept in localStorage. All content comes from the database.
export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setL] = useState<Lang>(() => (localStorage.getItem('lang') as Lang) || 'bn');
  const setLang = (l: Lang) => { setL(l); localStorage.setItem('lang', l); document.documentElement.lang = l; };
  const t: TF = (bn, en) => (lang === 'en' && en ? en : bn || en || '');
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx) as { lang: Lang; setLang: (l: Lang) => void; t: TF };

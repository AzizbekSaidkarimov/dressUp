import { createContext, useContext } from 'react';

/** Ekranlar navigatsiya kutubxonasini bilmaydi: yo‘llar src/app/_layout.tsx da. */
export type Nav = {
  go: (name: string, id?: string) => void;
  /** Joriy ekran o‘rniga ochadi: orqaga bosilganda unga qaytilmaydi. */
  replace: (name: string, id?: string) => void;
  /** Tarixni tozalab ochadi: tablar va kirishdan keyingi o‘tish uchun. */
  reset: (name: string) => void;
  back: () => void;
  id?: string;
};
export const NavContext = createContext<Nav>({ go() {}, replace() {}, reset() {}, back() {} });
export const useNav = () => useContext(NavContext);

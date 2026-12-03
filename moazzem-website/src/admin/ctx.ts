import { createContext, useContext } from 'react';
export const AdminCtx = createContext<{ role: string; toast: (m: string, kind?: 'ok' | 'err') => void }>({ role: 'editor', toast: () => {} });
export const useAdmin = () => useContext(AdminCtx);

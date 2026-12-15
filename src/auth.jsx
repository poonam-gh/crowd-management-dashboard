import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { getToken, setToken, login as apiLogin } from './api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [token, setTok] = useState(getToken());

  const login = useCallback(async (email, password) => {
    const t = await apiLogin(email, password);
    setToken(t);
    setTok(t);
  }, []);
  const logout = useCallback(() => {
    setToken(null);
    setTok(null);
  }, []);

  useEffect(() => {
    window.addEventListener('cms:unauthorized', logout);
    return () => window.removeEventListener('cms:unauthorized', logout);
  }, [logout]);

  return <Ctx.Provider value={{ token, isAuthed: !!token, login, logout }}>{children}</Ctx.Provider>;
}

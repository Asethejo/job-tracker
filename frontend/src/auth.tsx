import { createContext, useContext, useState, type ReactNode } from "react";
import { api, tokenStore } from "./api";
import type { User } from "./types";

interface AuthValue {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);
const USER_KEY = "jt_user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem(USER_KEY);
    return tokenStore.get() && raw ? (JSON.parse(raw) as User) : null;
  });

  function save(token: string, u: User) {
    tokenStore.set(token);
    localStorage.setItem(USER_KEY, JSON.stringify(u));
    setUser(u);
  }

  const value: AuthValue = {
    user,
    async login(email, password) {
      const res = await api.login({ email, password });
      save(res.token, res.user);
    },
    async register(email, password, name) {
      const res = await api.register({ email, password, name });
      save(res.token, res.user);
    },
    logout() {
      tokenStore.clear();
      localStorage.removeItem(USER_KEY);
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { authApi } from "../utils/endpoints";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("ff_token");
    const storedUser = localStorage.getItem("ff_user");
    if (token && storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setReady(true);
  }, []);

  const persistSession = (data) => {
    const sessionUser = { email: data.email, name: data.name, role: data.role };
    localStorage.setItem("ff_token", data.token);
    localStorage.setItem("ff_user", JSON.stringify(sessionUser));
    setUser(sessionUser);
    return sessionUser;
  };

  const login = useCallback(async (email, password) => {
    const res = await authApi.login({ email, password });
    return persistSession(res.data);
  }, []);

  const register = useCallback(async (name, email, password) => {
    const res = await authApi.register({ name, email, password });
    return persistSession(res.data);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("ff_token");
    localStorage.removeItem("ff_user");
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, ready, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

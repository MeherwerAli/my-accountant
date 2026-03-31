import React, { createContext, useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { notifications } from '@mantine/notifications';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

const authAxios = axios.create({
  baseURL: API_URL,
  withCredentials: true
});

export type User = { id: string; email: string; name?: string; role: string };

type AuthContextType = {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(localStorage.getItem('accessToken'));
  const [refreshToken, setRefreshToken] = useState<string | null>(localStorage.getItem('refreshToken'));
  const [isInitialized, setIsInitialized] = useState(false);

  const login = async (email: string, password: string) => {
    const res = await authAxios.post('/auth/login', { email, password });
    setAccessToken(res.data.accessToken);
    setRefreshToken(res.data.refreshToken);
    localStorage.setItem('accessToken', res.data.accessToken);
    localStorage.setItem('refreshToken', res.data.refreshToken);
    setUser(res.data.user);
  };

  const logout = () => {
    setUser(null);
    setAccessToken(null);
    setRefreshToken(null);
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  };

  useEffect(() => {
    const fetchMe = async () => {
      const storedToken = localStorage.getItem('accessToken');
      if (!storedToken) {
        setIsInitialized(true);
        return;
      }
      try {
        const res = await authAxios.get('/auth/me', { headers: { Authorization: `Bearer ${storedToken}` } });
        setUser(res.data.user);
        setAccessToken(storedToken);
      } catch (err: any) {
        // Only show notification and logout if it's an auth error, not on initial load
        if (err.response && (err.response.status === 401 || err.response.status === 403)) {
          // Token is invalid, clear everything
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          setAccessToken(null);
          setRefreshToken(null);
          setUser(null);
        }
      } finally {
        setIsInitialized(true);
      }
    };
    fetchMe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount

  // Don't render children until we've checked authentication
  if (!isInitialized) {
    return null;
  }

  return <AuthContext.Provider value={{ user, accessToken, refreshToken, login, logout }}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

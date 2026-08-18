import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  register: (payload: any) => Promise<void>;
  logout: () => void;
  updateUser: (updatedUser: Partial<User>) => void;
  quickDemoLogin: (role: 'OWNER' | 'STAFF' | 'ADMIN') => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('duka_ledger_token'));
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadUser() {
      const explicitLogout = sessionStorage.getItem('duka_explicit_logout');
      if (token) {
        try {
          const res = await api.getMe();
          if (res.success && res.user) {
            setUser(res.user);
          } else {
            logout();
          }
        } catch (err) {
          console.error('Session check failed:', err);
          logout();
        }
      } else if (!explicitLogout) {
        // Auto-login as default Shop Owner for instant seamless preview experience
        try {
          const res = await api.login({
            email: 'mama.njeri@gmail.com',
            password: 'Owner@2026!'
          });
          if (res.success && res.token && res.user) {
            localStorage.setItem('duka_ledger_token', res.token);
            setToken(res.token);
            setUser(res.user);
          }
        } catch (err) {
          console.error('Auto login failed:', err);
        }
      }
      setLoading(false);
    }
    loadUser();
  }, [token]);

  const login = async (credentials: { email: string; password: string }) => {
    sessionStorage.removeItem('duka_explicit_logout');
    const res = await api.login(credentials);
    if (res.success && res.token && res.user) {
      localStorage.setItem('duka_ledger_token', res.token);
      setToken(res.token);
      setUser(res.user);
    }
  };

  const register = async (payload: any) => {
    sessionStorage.removeItem('duka_explicit_logout');
    const res = await api.register(payload);
    if (res.success && res.token && res.user) {
      localStorage.setItem('duka_ledger_token', res.token);
      setToken(res.token);
      setUser(res.user);
    }
  };

  const logout = () => {
    sessionStorage.setItem('duka_explicit_logout', 'true');
    localStorage.removeItem('duka_ledger_token');
    setToken(null);
    setUser(null);
  };

  const updateUser = (updatedUser: Partial<User>) => {
    if (user) {
      setUser({ ...user, ...updatedUser });
    }
  };

  const quickDemoLogin = async (role: 'OWNER' | 'STAFF' | 'ADMIN') => {
    let email = 'mama.njeri@gmail.com';
    let password = 'Owner@2026!';

    if (role === 'STAFF') {
      email = 'dennis.staff@gmail.com';
      password = 'Staff@2026!';
    } else if (role === 'ADMIN') {
      email = 'admin@dukaledger.co.ke';
      password = 'Admin@2026!';
    }

    await login({ email, password });
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, updateUser, quickDemoLogin }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};


import React, { createContext, useContext, useEffect, useState } from "react";
import { db } from "../lib/db";
import { useToast } from "./use-toast";

interface User {
  id: string;
  email: string;
  name?: string;
  role?: string;
  settings?: any;
  createdAt: string;
}


interface AuthContextType {
  user: User | null;
  login: (email: string, password: string, token?: string) => Promise<{ success: boolean; require2FA?: boolean; error?: string }>;
  signup: (email: string, password: string, name?: string) => Promise<boolean>;


  logout: () => void;
  updateUser: (data: Partial<User & { settings?: any }>) => Promise<boolean>;
  isLoading: boolean;
}


const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const checkSession = async () => {
      const session = localStorage.getItem('dj_session');
      if (session) {
        try {
          const userId = session;
          const found = await db.findBy('users', u => u.id === userId);
          if (found) {
            setUser(found);
          }
        } catch (err) {
          console.error("Auth session restore failed", err);
          localStorage.removeItem('dj_session');
        }
      }
      setIsLoading(false);
    };
    checkSession();
  }, []);

  const login = async (email: string, password: string, token?: string) => {
    try {
      const res = await fetch('http://127.0.0.1:3001/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, token })
      });

      
      if (!res.ok) {
        const text = await res.text();
        console.error("Server error:", text);
        return { success: false, error: "Server error. Please try again later." };
      }

      const data = await res.json();

      
      if (data.require2FA) {
        return { success: false, require2FA: true, userId: data.userId };
      }

      if (data.success && data.user) {
        setUser(data.user);
        localStorage.setItem('dj_session', data.user.id);
        toast({
          title: "Успешный вход",
          description: "Вы вошли в систему DJ Platform",
        });
        return { success: true };
      }
      
      toast({
        variant: "destructive",
        title: "Ошибка входа",
        description: data.message || "Неверный email или пароль",
      });
      return { success: false, error: data.message };
    } catch (err) {
      console.error(err);
      return { success: false, error: "Network error" };
    }
  };



  const signup = async (email: string, password: string, name?: string) => {
    const existing = await db.findBy('users', u => u.email === email);
    if (existing) {
      toast({
        variant: "destructive",
        title: "Ошибка регистрации",
        description: "Пользователь с таким email уже существует",
      });
      return false;
    }

    const newUser = { email, password, name, id: Math.random().toString(36).substr(2, 9), createdAt: new Date().toISOString() };
    await db.insert('users', newUser);
    setUser(newUser);
    localStorage.setItem('dj_session', newUser.id);
    toast({
      title: "Регистрация успешна",
      description: "Аккаунт создан, добро пожаловать в DJ Platform",
    });
    return true;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('dj_session');
    toast({
      title: "Выход из системы",
      description: "Вы успешно вышли",
    });
  };

  const updateUser = async (data: any) => {
    if (!user) return false;
    const updatedUser = { ...user, ...data };
    await db.update('users', user.id, updatedUser);
    setUser(updatedUser);
    toast({
      title: "Профиль обновлен",
      description: "Ваши настройки успешно сохранены",
    });
    return true;
  };

  return (
    <AuthContext.Provider value={{ user, login, signup, logout, updateUser, isLoading }}>
      {children}
    </AuthContext.Provider>
  );

}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

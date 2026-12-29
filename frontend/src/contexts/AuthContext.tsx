import React, { createContext, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../services/supabase';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: 'admin' | 'researcher' | 'user';
  isDemo: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  supabaseReady: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error?: string }>;
  enterDemoMode: () => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEMO_STORAGE_KEY = 'realitytwin_demo_user';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        const sessionUser = data.session?.user;
        if (sessionUser) {
          setUser({
            id: sessionUser.id,
            email: sessionUser.email || '',
            fullName: (sessionUser.user_metadata?.full_name as string) || 'Researcher',
            role: 'user',
            isDemo: false,
          });
        }
        const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
          if (session?.user) {
            setUser({
              id: session.user.id,
              email: session.user.email || '',
              fullName: (session.user.user_metadata?.full_name as string) || 'Researcher',
              role: 'user',
              isDemo: false,
            });
          } else {
            setUser(null);
          }
        });
        setLoading(false);
        return () => sub.subscription.unsubscribe();
      } else {
        const saved = localStorage.getItem(DEMO_STORAGE_KEY);
        if (saved) {
          setUser(JSON.parse(saved) as AuthUser);
        }
        setLoading(false);
      }
    };
    void init();
  }, []);

  const signIn = async (email: string, password: string) => {
    if (supabase) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      return {};
    }
    const demoUser: AuthUser = {
      id: 'demo-user-001',
      email,
      fullName: email.split('@')[0] || 'Demo Researcher',
      role: 'researcher',
      isDemo: true,
    };
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoUser));
    setUser(demoUser);
    return {};
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    if (supabase) {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      if (error) return { error: error.message };
      return {};
    }
    const demoUser: AuthUser = {
      id: 'demo-user-001',
      email,
      fullName: fullName || 'Demo Researcher',
      role: 'researcher',
      isDemo: true,
    };
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoUser));
    setUser(demoUser);
    return {};
  };

  const enterDemoMode = () => {
    const demoUser: AuthUser = {
      id: 'demo-admin-001',
      email: 'demo@realitytwin.ai',
      fullName: 'Suresh (Demo Admin)',
      role: 'researcher',
      isDemo: true,
    };
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoUser));
    setUser(demoUser);
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(DEMO_STORAGE_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        supabaseReady: isSupabaseConfigured,
        signIn,
        signUp,
        enterDemoMode,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

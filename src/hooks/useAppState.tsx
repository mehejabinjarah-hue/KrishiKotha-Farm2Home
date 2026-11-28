import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Session, User } from '@supabase/supabase-js';
import type { Language } from '../../shared/types';
import { DHAKA_AREAS } from '../../shared/schemas';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { apiRequest } from '../lib/apiClient';

import { DEMO_GUEST_KEY, syncLocalCartToServer } from '../lib/cartUtils';

export interface ToastMessage {
  id: string;
  message: string;
  variant: 'success' | 'error' | 'info';
}

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  area: string;
  setArea: (area: string) => void;
  session: Session | null;
  user: User | null;
  userKey: string;
  isAuthenticated: boolean;
  isGuest: boolean;
  isDemoMode: boolean;
  authLoading: boolean;
  authModalOpen: boolean;
  authModalReason: string | null;
  openAuthModal: (reason?: string) => void;
  closeAuthModal: () => void;
  signInAsGuest: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, fullName: string) => Promise<{ needsConfirmation: boolean }>;
  upgradeGuestWithEmail: (email: string, password: string, fullName: string) => Promise<void>;
  upgradeGuestWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  cartDrawerOpen: boolean;
  openCartDrawer: () => void;
  closeCartDrawer: () => void;
  toasts: ToastMessage[];
  showToast: (message: string, variant?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const LANG_KEY = 'krishikotha_lang';
const AREA_KEY = 'krishikotha_area';

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();

  const [lang, setLangState] = useState<Language>(() => {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === 'bn' ? 'bn' : 'en';
  });

  const [area, setAreaState] = useState<string>(() => {
    const saved = localStorage.getItem(AREA_KEY);
    return saved && (DHAKA_AREAS as readonly string[]).includes(saved) ? saved : 'Gulshan';
  });

  const [demoGuest, setDemoGuest] = useState<boolean>(() => {
    if (isSupabaseConfigured) return false;
    return localStorage.getItem(DEMO_GUEST_KEY) === 'true';
  });

  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState<string | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const syncingCartRef = React.useRef<string | null>(null);

  const showToast = useCallback(
    (message: string, variant: 'success' | 'error' | 'info' = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const syncStagedCartIfNeeded = useCallback(
    async (activeSession: Session | null) => {
      if (!activeSession?.access_token) return;
      const uid = activeSession.user.id;
      if (syncingCartRef.current === uid) return;
      syncingCartRef.current = uid;
      try {
        const synced = await syncLocalCartToServer();
        if (synced) {
          queryClient.invalidateQueries({ queryKey: ['cart'] });
        }
      } finally {
        syncingCartRef.current = null;
      }
    },
    [queryClient]
  );

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setAuthLoading(false);
      if (data.session) {
        void syncStagedCartIfNeeded(data.session);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthLoading(false);
      if (nextSession) {
        void syncStagedCartIfNeeded(nextSession);
      }
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [queryClient, syncStagedCartIfNeeded]);

  const setLang = useCallback(
    (next: Language) => {
      setLangState(next);
      localStorage.setItem(LANG_KEY, next);
      document.documentElement.lang = next;
      if (supabase && session?.access_token) {
        apiRequest('/api/me', {
          method: 'PATCH',
          body: { preferred_language: next },
          requireAuth: true,
        }).catch(() => {
          // Non-blocking preference sync
        });
      }
    },
    [session]
  );

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'bn' : 'en');
  }, [lang, setLang]);

  const setArea = useCallback((next: string) => {
    setAreaState(next);
    localStorage.setItem(AREA_KEY, next);
  }, []);

  const openAuthModal = useCallback((reason?: string) => {
    setAuthModalReason(reason ?? null);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalReason(null);
  }, []);

  const signInAsGuest = useCallback(async () => {
    if (!supabase) {
      localStorage.setItem(DEMO_GUEST_KEY, 'true');
      setDemoGuest(true);
      closeAuthModal();
      showToast(
        lang === 'bn'
          ? 'অতিথি হিসেবে কেনাকাটা চালু হয়েছে'
          : 'Continuing as Guest — your basket and demo checkout are ready!'
      );
      return;
    }
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error) {
      throw new Error(
        error.message ||
          'Unable to start guest session. Make sure Anonymous Sign-Ins are enabled in Supabase Auth settings.'
      );
    }
    if (data.session) {
      await syncStagedCartIfNeeded(data.session);
    }
    closeAuthModal();
    showToast(lang === 'bn' ? 'অতিথি সেশন চালু হয়েছে' : 'Continuing as Guest — your basket is saved!');
  }, [closeAuthModal, lang, showToast, syncStagedCartIfNeeded]);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) {
      showToast('Google sign-in requires Supabase setup. You can continue as a Guest right now.', 'info');
      return;
    }
    const redirectTo = `${window.location.origin}/auth/callback`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (error) throw new Error(error.message);
  }, [showToast]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!supabase) {
        throw new Error('Supabase is not configured yet.');
      }
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      if (data.session) {
        await syncStagedCartIfNeeded(data.session);
      }
      closeAuthModal();
      showToast(lang === 'bn' ? 'স্বাগতম! সাইন ইন সম্পন্ন হয়েছে' : 'Signed in successfully.');
    },
    [closeAuthModal, lang, showToast, syncStagedCartIfNeeded]
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string, fullName: string) => {
      if (!supabase) {
        throw new Error('Supabase is not configured yet.');
      }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw new Error(error.message);
      const needsConfirmation = !data.session;
      if (data.session) {
        await syncStagedCartIfNeeded(data.session);
        closeAuthModal();
        showToast(lang === 'bn' ? 'অ্যাকাউন্ট তৈরি হয়েছে!' : 'Account created!');
      }
      return { needsConfirmation };
    },
    [closeAuthModal, lang, showToast, syncStagedCartIfNeeded]
  );

  const upgradeGuestWithEmail = useCallback(
    async (email: string, password: string, fullName: string) => {
      if (!supabase) throw new Error('Supabase is not configured yet.');
      const { error } = await supabase.auth.updateUser({
        email,
        password,
        data: { full_name: fullName },
      });
      if (error) {
        throw new Error(error.message);
      }
      await apiRequest('/api/me', {
        method: 'PATCH',
        body: { full_name: fullName },
        requireAuth: true,
      }).catch(() => {});
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      closeAuthModal();
      showToast('Account upgraded! Your guest basket and orders have been kept.');
    },
    [closeAuthModal, queryClient, showToast]
  );

  const upgradeGuestWithGoogle = useCallback(async () => {
    if (!supabase) throw new Error('Supabase is not configured yet.');
    const redirectTo = `${window.location.origin}/auth/callback`;
    const { error } = await supabase.auth.linkIdentity({
      provider: 'google',
      options: { redirectTo },
    });
    if (error) {
      const { error: fallbackErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });
      if (fallbackErr) throw new Error(fallbackErr.message);
    }
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(DEMO_GUEST_KEY);
    setDemoGuest(false);
    setSession(null);
    queryClient.clear();
    showToast(lang === 'bn' ? 'সাইন আউট সম্পন্ন হয়েছে' : 'Signed out.');
  }, [lang, queryClient, showToast]);

  const isAuthenticated = isSupabaseConfigured ? Boolean(session?.user) : demoGuest;
  const isGuest = isSupabaseConfigured ? Boolean(session?.user?.is_anonymous) : demoGuest;
  const userKey = isSupabaseConfigured
    ? session?.user?.id ?? 'visitor'
    : demoGuest
    ? 'demo-guest'
    : 'visitor';

  const value: AppContextValue = {
    lang,
    setLang,
    toggleLang,
    area,
    setArea,
    session,
    user: session?.user ?? null,
    userKey,
    isAuthenticated,
    isGuest,
    isDemoMode: !isSupabaseConfigured,
    authLoading,
    authModalOpen,
    authModalReason,
    openAuthModal,
    closeAuthModal,
    signInAsGuest,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    upgradeGuestWithEmail,
    upgradeGuestWithGoogle,
    signOut,
    cartDrawerOpen,
    openCartDrawer: () => setCartDrawerOpen(true),
    closeCartDrawer: () => setCartDrawerOpen(false),
    toasts,
    showToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppState(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}

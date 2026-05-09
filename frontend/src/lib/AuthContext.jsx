/* Auth + global app state context */
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from './supabase';
import { showToast } from './utils';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined);     // undefined = loading, null = signed out, object = signed in
  const [profile, setProfile] = useState(null);

  const loadProfile = useCallback(async (uid) => {
    const { data, error } = await supabase.from('profiles').select('*').eq('id', uid).single();
    if (!error) setProfile(data);
    else setProfile({ id: uid, name: 'User', company: 'My Company', email: '', plan: 'starter' });
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) { setUser(session.user); loadProfile(session.user.id); }
      else setUser(null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session?.user) { setUser(session.user); loadProfile(session.user.id); }
      else { setUser(null); setProfile(null); }
    });
    return () => subscription.unsubscribe();
  }, [loadProfile]);

  const signUp = async ({ email, password, name, company }) => {
    // Use backend admin signup to bypass email confirmation
    try {
      const apiUrl = process.env.REACT_APP_BACKEND_URL + '/api/auth/signup';
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name, company })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const msg = err.detail || 'Signup failed';
        showToast(msg, 'error');
        throw new Error(msg);
      }
    } catch (e) {
      if (!e.message?.includes('Signup failed') && !e.message?.includes('already')) {
        showToast(e.message || 'Signup failed', 'error');
      }
      throw e;
    }
    // Auto-login
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { showToast(error.message, 'error'); throw error; }
    showToast(`Welcome to PayGenie, ${name}! 🎉`);
    return data;
  };

  const signIn = async ({ email, password }) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { showToast(error.message, 'error'); throw error; }
    showToast(`Welcome back!`);
    return data;
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    showToast('Signed out');
  };

  const refreshProfile = useCallback(async () => {
    if (user?.id) await loadProfile(user.id);
  }, [user, loadProfile]);

  return (
    <AuthCtx.Provider value={{ user, profile, signUp, signIn, signOut, refreshProfile, setProfile }}>
      {children}
    </AuthCtx.Provider>
  );
}

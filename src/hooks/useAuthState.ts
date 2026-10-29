import { useState, useEffect, useCallback, type FormEvent } from 'react';
import { supabase } from '../lib/supabaseClient';
import { getAuthMode, getRecoveryCode, clearAuthParams, type AuthMode } from '../lib/auth/authRedirect';
import { sanitizeAuthError } from '../lib/auth/authErrorMessages';

export type AuthStatus = 'resolving' | 'authenticated' | 'anonymous' | 'session-expired' | 'temporary-error' | 'recovery' | 'confirm';

export type AuthIntent = 'signin' | 'signup';

interface AuthUser {
  id: string;
  email?: string;
}

export interface AuthState {
  authEmail: string;
  setAuthEmail: (email: string) => void;
  authPassword: string;
  setAuthPassword: (password: string) => void;
  authUser: AuthUser | null;
  authResolved: boolean;
  authStatus: AuthStatus;
  authMessage: string | null;
  authLoading: boolean;
  authMode: AuthMode;
  recoveryEmail: string;
  setRecoveryEmail: (email: string) => void;
  resetPasswordLoading: boolean;
  requestPasswordReset: (email: string) => Promise<void>;
  submitNewPassword: (newPassword: string, confirm: string) => Promise<void>;
  authIntent: AuthIntent;
  setAuthIntent: (intent: AuthIntent) => void;
  handleAuthSubmit: (e: FormEvent) => Promise<void>;
  handleLogout: () => Promise<void>;
}

function getRedirectTo(): string {
  const origin = window.location.origin;
  return `${origin}/?auth=recovery`;
}

// ---------------------------------------------------------------------------
// Development/test identity bridge
// ---------------------------------------------------------------------------
// The browser suite must be able to verify the signed-in lifecycle (account
// sync, logout, account switch) without a live Supabase project. A harness may
// install `window.__bodysignalDevAuthUser` BEFORE the app boots; when it does,
// the app treats that id as the resolved session instead of asking Supabase.
//
// Hard gates: a Vite development runtime AND an explicitly pre-installed global.
// A normal dev session (no global) falls through to real Supabase auth, and a
// production bundle never reads this at all.
const DEV_AUTH_USER_GLOBAL = '__bodysignalDevAuthUser';
const DEV_AUTH_EVENT = 'bodysignal:dev-auth-changed';

function devAuthBridgeEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (!import.meta.env?.DEV) return false;
  } catch {
    return false;
  }
  return DEV_AUTH_USER_GLOBAL in window;
}

function readDevAuthUserId(): string | null {
  if (typeof window === 'undefined') return null;
  const value = (window as unknown as Record<string, unknown>)[DEV_AUTH_USER_GLOBAL];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function setDevAuthUserId(userId: string | null): void {
  if (typeof window === 'undefined') return;
  (window as unknown as Record<string, unknown>)[DEV_AUTH_USER_GLOBAL] = userId;
  window.dispatchEvent(new CustomEvent(DEV_AUTH_EVENT));
}

function resolveAuthStatus(user: AuthUser | null, resolved: boolean, mode: AuthMode | null): AuthStatus {
  if (!resolved) return 'resolving';
  if (user) return 'authenticated';
  if (mode === 'recovery' || mode === 'confirm') return mode;
  return 'anonymous';
}

export function useAuthState(): AuthState {
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authResolved, setAuthResolved] = useState(false);
  const [authStatus, setAuthStatus] = useState<AuthStatus>('resolving');
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  // Explicit intent: signing in never falls through into creating an account.
  // A wrong password must not silently produce a new account.
  const [authIntent, setAuthIntent] = useState<AuthIntent>('signin');
  const [authMode, setAuthMode] = useState<AuthMode>(null);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [resetPasswordLoading, setResetPasswordLoading] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [codeExchanged, setCodeExchanged] = useState(false);

  useEffect(() => {
    const search = new URLSearchParams(window.location.search);
    const mode = getAuthMode(search);
    setAuthMode(mode);

    if (mode === 'recovery') {
      const code = getRecoveryCode(search);
      if (code && supabase && !codeExchanged) {
        setCodeExchanged(true);
        supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
          if (error) {
            setAuthMessage(sanitizeAuthError(error));
          } else {
            setAuthMessage(null);
          }
          clearAuthParams();
        });
      }
    }
    if (mode === 'confirm') {
      const code = getRecoveryCode(search);
      if (code && supabase && !codeExchanged) {
        setCodeExchanged(true);
        supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
          if (error) {
            setAuthMessage(sanitizeAuthError(error));
          }
          clearAuthParams();
        });
      }
    }
  }, [codeExchanged]);

  useEffect(() => {
    if (!supabase) {
      setAuthStatus('temporary-error');
      setAuthMessage('Supabase frontend env is missing. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.');
      setAuthResolved(true);
      return;
    }

    // Dev/test bridge: a pre-installed identity replaces session resolution.
    if (devAuthBridgeEnabled()) {
      const applyBridge = () => {
        const id = readDevAuthUserId();
        setAuthUser(id ? { id } : null);
        setAuthResolved(true);
        setAuthStatus(id ? 'authenticated' : 'anonymous');
      };
      applyBridge();
      (window as unknown as Record<string, unknown>).__bodysignalDevSetUser = (id: string | null) => setDevAuthUserId(id);
      window.addEventListener(DEV_AUTH_EVENT, applyBridge);
      return () => window.removeEventListener(DEV_AUTH_EVENT, applyBridge);
    }

    let alive = true;
    setAuthStatus('resolving');

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!alive) return;
        const user = (data.session?.user as AuthUser | null) ?? null;
        setAuthUser(user);
        setAuthResolved(true);
        setAuthStatus(resolveAuthStatus(user, true, null));
      })
      .catch((err) => {
        if (!alive) return;
        setAuthUser(null);
        setAuthResolved(true);
        setAuthStatus('temporary-error');
        setAuthMessage(err?.message?.includes('Network')
          ? 'Network error while checking session. Your data is safe.'
          : 'Could not verify session. Your data is safe.');
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!alive) return;

      if (event === 'PASSWORD_RECOVERY') {
        setAuthMode('recovery');
        setAuthMessage(null);
        setAuthStatus('recovery');
        return;
      }

      const user = (session?.user as AuthUser | null) ?? null;
      setAuthUser(user);
      setAuthResolved(true);

        switch (event) {
        case 'SIGNED_IN':
        case 'TOKEN_REFRESHED':
          setAuthStatus('authenticated');
          setAuthMessage(null);
          break;
        case 'SIGNED_OUT':
          setAuthStatus('anonymous');
          setAuthMessage('Signed out.');
          setAuthMode(null);
          clearAuthParams();
          break;
        default:
          setAuthStatus(resolveAuthStatus(user, true, null));
      }
    });

    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function requestPasswordReset(email: string): Promise<void> {
    if (!supabase) {
      setAuthMessage('Supabase is not configured on the frontend.');
      return;
    }
    const trimmed = email.trim();
    if (!trimmed) {
      setAuthMessage('Please enter your email address.');
      return;
    }
    setResetPasswordLoading(true);
    setAuthMessage(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
        redirectTo: getRedirectTo(),
      });
      if (error) {
        setAuthMessage(sanitizeAuthError(error));
      } else {
        setAuthMessage('If an account exists for that email, you will receive a password reset link.');
      }
    } finally {
      setResetPasswordLoading(false);
    }
  }

  async function submitNewPassword(newPassword: string, confirm: string): Promise<void> {
    if (!supabase) {
      setAuthMessage('Supabase is not configured on the frontend.');
      return;
    }
    if (newPassword.length < 8) {
      setAuthMessage('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirm) {
      setAuthMessage('Passwords do not match.');
      return;
    }
    setAuthLoading(true);
    setAuthMessage(null);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        setAuthMessage(sanitizeAuthError(error));
      } else {
        setAuthMessage('Your password has been updated.');
        setAuthMode(null);
        clearAuthParams();
      }
    } finally {
      setAuthLoading(false);
    }
  }

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setAuthMessage('Supabase is not configured on the frontend.');
      return;
    }
    if (!authEmail.trim() || !authPassword.trim()) {
      setAuthMessage('Enter an email and password first.');
      return;
    }

    setAuthLoading(true);
    setAuthMessage(null);

    try {
      const email = authEmail.trim();

      if (authIntent === 'signup') {
        // Explicit account creation only. Pending verification is reported as
        // such; a created-but-unverified account is never presented as signed in.
        const signup = await supabase.auth.signUp({
          email,
          password: authPassword,
          options: { data: { display_name: email.split('@')[0] } },
        });

        if (signup.error) throw signup.error;

        setAuthUser((signup.data.user as AuthUser | null) ?? null);
        setAuthResolved(true);
        setAuthStatus('authenticated');
        setAuthMessage(signup.data.session ? 'Account created and signed in.' : 'Account created. Check your email to confirm your address before signing in.');
        return;
      }

      // Explicit sign-in only. A failed sign-in reports the failure; it never
      // creates an account as a side effect.
      const login = await supabase.auth.signInWithPassword({ email, password: authPassword });

      if (login.error) {
        setAuthMessage(sanitizeAuthError(login.error) || 'Sign-in failed. Check your email and password. If you do not have an account yet, choose Create account.');
        return;
      }

      setAuthUser((login.data.user as AuthUser | null) ?? null);
      setAuthResolved(true);
      setAuthStatus('authenticated');
      setAuthMessage('Signed in.');
    } catch (error: any) {
      setAuthMessage(error.message || 'Supabase auth failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (devAuthBridgeEnabled()) {
      setDevAuthUserId(null);
      setAuthMessage('Signed out.');
      return;
    }
    if (!supabase) return;
    setAuthLoading(true);
    try {
      await supabase.auth.signOut();
      setAuthUser(null);
      setAuthResolved(true);
      setAuthStatus('anonymous');
      setAuthMessage('Signed out.');
      setAuthMode(null);
      clearAuthParams();
    } catch (error: any) {
      setAuthMessage(error.message || 'Logout failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  return {
    authEmail, setAuthEmail,
    authPassword, setAuthPassword,
    authUser, authResolved, authStatus, authMessage, authLoading,
    authMode,
    recoveryEmail, setRecoveryEmail,
    resetPasswordLoading,
    requestPasswordReset,
    submitNewPassword,
    authIntent, setAuthIntent,
    handleAuthSubmit, handleLogout,
  };
}

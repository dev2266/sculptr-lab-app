import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, googleProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged, User } from '../lib/firebase';
import { useToast } from './ToastContext';
import { dbService } from '../lib/db';
import { setPersistence, browserLocalPersistence } from 'firebase/auth';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isGuest: boolean;
  authError: string | null;
  retryAuth: () => void;
  signIn: () => Promise<void>;
  logout: () => Promise<void>;
  skipAuth: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_TIMEOUT_MS = 3500;

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore storage errors in restricted iframes
  }
}

function removeStorage(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore storage errors in restricted iframes
  }
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'object' && error && 'message' in error) {
    return String((error as { message?: unknown }).message || '');
  }
  return '';
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authAttempt, setAuthAttempt] = useState(0);
  const [isGuest, setIsGuest] = useState(() => readStorage('isGuestMode') === 'true');
  const { showToast } = useToast();

  useEffect(() => {
    let active = true;
    let resolved = false;

    const finishLoading = () => {
      if (!active || resolved) return;
      resolved = true;
      setLoading(false);
    };

    const timeoutId = window.setTimeout(() => {
      if (!active || resolved) return;
      setAuthError('Sign-in check took too long. Retry or continue as guest.');
      finishLoading();
    }, AUTH_TIMEOUT_MS);

    const handleRedirect = async () => {
      try {
        const result = await getRedirectResult(auth);
        if (result && active) {
          showToast('Signed in successfully', 'success');
        }
      } catch (error: unknown) {
        console.error('Redirect check failed:', error);
        const msg = getErrorMessage(error);
        if (msg.includes('missing initial state')) {
          showToast('Browser session lost. Please clear cache and try again.', 'error');
        }
      }
    };

    handleRedirect();

    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = onAuthStateChanged(
        auth,
        (nextUser) => {
          if (!active) return;
          window.clearTimeout(timeoutId);
          setAuthError(null);
          setUser(nextUser);
          if (nextUser) {
            setIsGuest(false);
            removeStorage('isGuestMode');
            // Sync in the background so a slow/failed Firestore call never blanks or blocks the app.
            dbService.syncFromFirestore().catch((syncErr) => {
              console.warn('[AuthContext] Background Firestore sync failed:', syncErr);
            });
          }
          finishLoading();
        },
        (error) => {
          if (!active) return;
          window.clearTimeout(timeoutId);
          console.error('Auth state listener failed:', error);
          setAuthError('Unable to check sign-in status. Retry or continue as guest.');
          finishLoading();
        }
      );
    } catch (error) {
      window.clearTimeout(timeoutId);
      console.error('Auth listener setup failed:', error);
      setAuthError('Authentication is unavailable right now. Continue as guest to use local storage.');
      finishLoading();
    }

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      if (unsubscribe) unsubscribe();
    };
  }, [authAttempt]);

  const retryAuth = () => {
    setAuthError(null);
    setLoading(true);
    setAuthAttempt((n) => n + 1);
  };

  const signIn = async () => {
    try {
      setAuthError(null);
      await setPersistence(auth, browserLocalPersistence);

      try {
        await signInWithPopup(auth, googleProvider);
        showToast('Signed in successfully', 'success');
      } catch (error: any) {
        if (error?.code === 'auth/popup-closed-by-user' || error?.code === 'auth/cancelled-popup-request') {
          await signInWithRedirect(auth, googleProvider);
        } else {
          throw error;
        }
      }
    } catch (error: unknown) {
      console.error('Sign in failed:', error);
      const msg = getErrorMessage(error);
      if (msg.includes('missing initial state')) {
        const message = 'Browser error. Please clear cache and allow third-party cookies.';
        setAuthError(message);
        showToast(message, 'error');
      } else {
        const message = msg ? `Authentication failed: ${msg}` : 'Authentication failed. Please try again.';
        setAuthError(message);
        showToast(message, 'error');
      }
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setIsGuest(false);
      removeStorage('isGuestMode');

      removeStorage('sculptr_workout_start_time');
      removeStorage('sculptr_rest_end_time');
      removeStorage('sculptr_rest_duration');
      removeStorage('sculptr_logging_active');

      showToast('Signed out', 'success');
    } catch (error) {
      console.error('Sign out failed:', error);
      showToast('Could not sign out. Please try again.', 'error');
    }
  };

  const skipAuth = () => {
    setAuthError(null);
    setIsGuest(true);
    writeStorage('isGuestMode', 'true');
    showToast('Guest mode enabled', 'info');
  };

  return (
    <AuthContext.Provider value={{ user, loading, isGuest, authError, retryAuth, signIn, logout, skipAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

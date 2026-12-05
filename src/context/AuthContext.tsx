import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';

export type UserRole = 'admin' | 'customer' | null;

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  role: UserRole;
  hasAdminClaim: boolean;
  isAdmin: boolean;
  roleLoading: boolean;
  authError: string;
  signInWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<UserRole>(null);
  const [hasAdminClaim, setHasAdminClaim] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [roleLoading, setRoleLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    let active = true;

    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      if (!active) return;
      setUser(currentUser);
      setLoading(false);

      if (!currentUser) {
        setRole(null);
        setHasAdminClaim(false);
        setIsAdmin(false);
        setRoleLoading(false);
        return;
      }

      setRoleLoading(true);
      try {
        // 1. Inspect Firebase ID token custom claims (admin: true or role: 'admin')
        const tokenResult = await currentUser.getIdTokenResult();
        if (!active) return;
        const claimIsAdmin =
          tokenResult.claims.admin === true || tokenResult.claims.role === 'admin';
        setHasAdminClaim(claimIsAdmin);

        // 2. Verify authoritative database role from server (/api/me)
        let serverIsAdmin = false;
        let serverRole: UserRole = claimIsAdmin ? 'admin' : 'customer';
        try {
          const res = await fetch('/api/me', {
            headers: { Authorization: `Bearer ${tokenResult.token}` },
          });
          if (active && res.ok) {
            const data = (await res.json()) as { isAdmin?: boolean; role?: string };
            serverIsAdmin = Boolean(data.isAdmin || data.role === 'admin');
            if (data.role === 'admin' || data.role === 'customer') {
              serverRole = data.role;
            }
          }
        } catch {
          // Retain claim-derived state if network check fails transiently
        }

        if (!active) return;
        const resolvedAdmin = claimIsAdmin || serverIsAdmin;
        setIsAdmin(resolvedAdmin);
        setRole(resolvedAdmin ? 'admin' : serverRole);
      } catch {
        if (active) {
          setHasAdminClaim(false);
          setIsAdmin(false);
          setRole('customer');
        }
      } finally {
        if (active) setRoleLoading(false);
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, []);

  const signInWithGoogle = async () => {
    setAuthError('');
    try {
      setRoleLoading(true);
      const result = await signInWithPopup(auth, googleAuthProvider);
      return result.user;
    } catch (error: unknown) {
      setRoleLoading(false);
      const msg = error instanceof Error ? error.message : 'Google Sign-In could not complete.';
      setAuthError(msg);
      return null;
    }
  };

  const logout = async () => {
    setAuthError('');
    setRole(null);
    setHasAdminClaim(false);
    setIsAdmin(false);
    await signOut(auth);
  };

  const getIdToken = async () => {
    if (!auth.currentUser) return null;
    return await auth.currentUser.getIdToken();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        role,
        hasAdminClaim,
        isAdmin,
        roleLoading,
        authError,
        signInWithGoogle,
        logout,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

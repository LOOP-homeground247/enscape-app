"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { fetchMe, logout as logoutRequest, readToken } from "@/lib/api/auth";
import type { AuthUser } from "@/lib/auth/types";

type AuthContextValue = {
  user: AuthUser | null;
  ready: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const publicPaths = new Set(["/login", "/signup"]);

function goToLogin() {
  window.location.assign("/login");
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);
  const [checkedPath, setCheckedPath] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const me = await fetchMe();
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setReady(true);
      setCheckedPath(pathname);
    }
  }, [pathname]);

  useEffect(() => {
    let cancelled = false;
    const isPublic = publicPaths.has(pathname);

    if (isPublic && !readToken()) {
      setUser(null);
      setReady(true);
      setCheckedPath(pathname);
      return;
    }

    fetchMe()
      .then((me) => {
        if (!cancelled) {
          setUser(me);
        }
      })
      .catch(async () => {
        if (cancelled) {
          return;
        }
        setUser(null);
        if (!isPublic) {
          await logoutRequest();
          if (!cancelled) {
            goToLogin();
          }
        }
      })
      .finally(() => {
        if (!cancelled) {
          setReady(true);
          setCheckedPath(pathname);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    if (!ready || checkedPath !== pathname) {
      return;
    }
    const isPublic = publicPaths.has(pathname);
    if (!user && !isPublic) {
      goToLogin();
      return;
    }
    if (user && isPublic) {
      router.replace("/");
    }
  }, [checkedPath, pathname, ready, router, user]);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      setUser(null);
      goToLogin();
    }
  }, []);

  const value = useMemo(
    () => ({ user, ready, refresh, logout }),
    [user, ready, refresh, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("AuthProvider가 필요합니다.");
  }
  return context;
}

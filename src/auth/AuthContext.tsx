// AuthContext — Phase 1 of the AI Voice Agent frontend.
// See `docs/Phase 1 — Frontend Implementation.md` §4 / §8 for context.
//
// Responsibilities:
//  - Hold the authenticated `user` and session metadata.
//  - Expose `login`, `register`, `logout` actions that wire into
//    `src/api/auth.ts` and the shared axios client in `src/api/client.ts`.
//  - On boot, try to restore the session by calling `/api/v1/users/me`
//    (which itself transparently refreshes the access token via the
//    singleton refresh interceptor if the JWT is expired).
//  - Expose a `loading` flag so route guards can show a loader while the
//    initial session restore is in flight.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { fetchMe, loginUser, logoutUser, registerUser } from "@/api/auth";
import { setTokens, clearTokens, getAccessToken, getRefreshToken } from "@/api/tokens";
import { loginSchema, registerSchema, type LoginInput, type RegisterInput } from "@/lib/validation";
import type { User } from "@/types/auth";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (input: LoginInput) => Promise<User>;
  register: (input: RegisterInput) => Promise<{ id: string; name: string; email: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function summarizeZodError(err: unknown): string {
  if (err && typeof err === "object" && "issues" in err) {
    const issues = (err as { issues?: Array<{ message?: string }> }).issues;
    if (Array.isArray(issues) && issues.length > 0) {
      return issues
        .map((i) => i.message)
        .filter((m): m is string => Boolean(m))
        .join(". ");
    }
  }
  return "Please check the form fields and try again.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Attempt to restore an existing session on first mount.
  useEffect(() => {
    let active = true;

    const hasTokens = Boolean(getAccessToken() || getRefreshToken());
    if (!hasTokens) {
      setLoading(false);
      return;
    }

    (async () => {
      try {
        const { data } = await fetchMe();
        if (active) setUser(data);
      } catch {
        // The refresh interceptor in `api/client.ts` already cleared tokens
        // and forced a redirect to /login when the session is unrecoverable.
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (raw: LoginInput): Promise<User> => {
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      throw new Error(summarizeZodError(parsed.error));
    }

    const { data } = await loginUser(parsed.data);
    setTokens({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
    });

    const me = await fetchMe();
    setUser(me.data);
    return me.data;
  }, []);

  const register = useCallback(async (raw: RegisterInput) => {
    const parsed = registerSchema.safeParse(raw);
    if (!parsed.success) {
      throw new Error(summarizeZodError(parsed.error));
    }

    const { data } = await registerUser(parsed.data);
    // Registration does NOT auto-login per the Phase 1 spec: the user must
    // explicitly log in afterwards. We return the created user so the page
    // can redirect to /login.
    return data;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    const refresh = getRefreshToken();
    try {
      if (refresh) {
        await logoutUser(refresh);
      }
    } catch {
      // Best effort: still clear local state even if the server call fails.
    }
    clearTokens();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async (): Promise<User> => {
    const { data } = await fetchMe();
    setUser(data);
    return data;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, loading, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuthContext must be used within an <AuthProvider>");
  }
  return ctx;
}

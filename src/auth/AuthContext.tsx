import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AuthContext } from "./auth.context";
import { tokenStorage } from "./token.storage";
import { readValidToken } from "./token.utils";
import { setUnauthorizedHandler } from "../services/api.client";
import { usersService } from "../services/users.service";
import { institutionService } from "../services/institution.service";
import type { IInstitutionConfig } from "../interfaces/institution.interface";
import type { IUserPublic } from "../interfaces/user.interface";

interface LoadedSessionInfo {
  token: string;
  profile: IUserPublic | null;
  institution: IInstitutionConfig | null;
}

function getInitialToken(): string | null {
  const stored = tokenStorage.get();
  if (readValidToken(stored)) return stored;
  tokenStorage.clear();
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(getInitialToken);
  const [loadedSession, setLoadedSession] = useState<LoadedSessionInfo | null>(null);
  const user = useMemo(() => readValidToken(token), [token]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    void Promise.allSettled([usersService.me(), institutionService.getConfig()]).then(
      ([profileRes, institutionRes]) => {
        if (cancelled) return;
        setLoadedSession({
          token,
          profile: profileRes.status === "fulfilled" ? profileRes.value : null,
          institution: institutionRes.status === "fulfilled" ? institutionRes.value : null,
        });
      },
    );

    return () => {
      cancelled = true;
    };
  }, [token]);

  const refreshSessionInfo = useCallback(async () => {
    if (!token) return;
    const [profileRes, institutionRes] = await Promise.allSettled([
      usersService.me(),
      institutionService.getConfig(),
    ]);
    setLoadedSession((prev) => ({
      token,
      profile:
        profileRes.status === "fulfilled"
          ? profileRes.value
          : prev?.token === token
            ? prev.profile
            : null,
      institution:
        institutionRes.status === "fulfilled"
          ? institutionRes.value
          : prev?.token === token
            ? prev.institution
            : null,
    }));
  }, [token]);

  const login = useCallback((newToken: string) => {
    const decoded = readValidToken(newToken);
    if (!decoded) return null; // malformed or already-expired token: do not store
    tokenStorage.set(newToken);
    setToken(newToken);
    return decoded;
  }, []);

  const logout = useCallback(() => {
    tokenStorage.clear();
    setToken(null);
    setLoadedSession(null);
    window.location.href = "/";
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const profile = token && loadedSession?.token === token ? loadedSession.profile : null;
  const institution = token && loadedSession?.token === token ? loadedSession.institution : null;
  const isSessionLoading = Boolean(token && loadedSession?.token !== token);

  const value = useMemo(
    () => ({
      user,
      profile,
      institution,
      isSessionLoading,
      token,
      isAuthenticated: user !== null,
      login,
      logout,
      refreshSessionInfo,
    }),
    [user, profile, institution, isSessionLoading, token, login, logout, refreshSessionInfo],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

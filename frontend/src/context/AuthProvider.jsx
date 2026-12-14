import { useCallback, useEffect, useState } from "react";
import { AuthContext } from "./AuthContext";
import {
  authenticateWithGoogle,
  fetchCurrentUser,
  loginUser,
  logoutUser,
} from "../services/authService";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoadingSession, setIsLoadingSession] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const data = await fetchCurrentUser();
      setUser(data?.user || null);
      return data?.user || null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setIsLoadingSession(false);
    }
  }, []);

  useEffect(() => {
    let isActive = true;

    fetchCurrentUser()
      .then((data) => {
        if (isActive) {
          setUser(data?.user || null);
        }
      })
      .catch(() => {
        if (isActive) {
          setUser(null);
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoadingSession(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const data = await loginUser({ email, password });
    setUser(data?.user || null);
    return data;
  }, []);

  const loginWithGoogle = useCallback(async ({ credential, mode = "login" }) => {
    const data = await authenticateWithGoogle({ credential, mode });
    setUser(data?.user || null);
    return data;
  }, []);

  const updateUser = useCallback((nextUser) => {
    setUser((prev) => (nextUser ? { ...(prev || {}), ...nextUser } : null));
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoadingSession,
        login,
        loginWithGoogle,
        updateUser,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

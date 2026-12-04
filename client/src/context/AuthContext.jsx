import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  AUTH_EXPIRED_EVENT,
  TOKEN_KEY,
  USER_KEY,
  clearAuth,
  getStoredToken,
  getStoredUser,
  isTokenExpired,
  saveAuth,
} from "../api/authStorage";

const AuthContext = createContext(null);

// Read the saved login once, when the app starts. An expired token counts as logged out.
function loadInitialAuth() {
  const token = getStoredToken();
  if (!token || isTokenExpired(token)) {
    clearAuth();
    return { token: null, user: null };
  }
  return { token, user: getStoredUser() };
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadInitialAuth);

  // Call after a successful POST /auth/login.
  const login = useCallback((token, user) => {
    saveAuth(token, user);
    setAuth({ token, user });
  }, []);

  const logout = useCallback(() => {
    clearAuth();
    setAuth({ token: null, user: null });
  }, []);

  useEffect(() => {
    // The server said our token is no longer valid -> log out.
    window.addEventListener(AUTH_EXPIRED_EVENT, logout);

    // Keep several browser tabs in sync: logging out in one tab logs out the others.
    function handleStorage(event) {
      if (event.key === TOKEN_KEY || event.key === USER_KEY || event.key === null) {
        setAuth(loadInitialAuth());
      }
    }
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(AUTH_EXPIRED_EVENT, logout);
      window.removeEventListener("storage", handleStorage);
    };
  }, [logout]);

  const value = useMemo(
    () => ({
      token: auth.token,
      user: auth.user,
      isAuthenticated: Boolean(auth.token),
      isLibrarian: auth.user?.role === "LIBRARIAN",
      login,
      logout,
    }),
    [auth, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Convenient hook: const { isAuthenticated, user, login, logout } = useAuth();
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}

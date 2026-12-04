// One place that knows where the login token lives in the browser.
// Both the API client (to attach the token) and AuthContext (to manage it) use these.
export const TOKEN_KEY = "openshelf_token";
export const USER_KEY = "openshelf_user";
// Fired when the server answers 401 to a request that carried a token (expired or invalid token).
export const AUTH_EXPIRED_EVENT = "openshelf:auth-expired";

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null; // localStorage can be blocked (private mode, strict settings)
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveAuth(token, user) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // If storage is unavailable the user stays logged in until the page is closed.
  }
}

export function clearAuth() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // nothing to clear
  }
}

// A JWT is three base64 parts separated by dots; the middle part holds the claims, including "exp".
// This only reads the expiry for a nicer experience. The server still verifies every token.
export function isTokenExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp === "number" && payload.exp * 1000 <= Date.now();
  } catch {
    return true; // unreadable token -> treat as not usable
  }
}

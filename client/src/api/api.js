import axios from "axios";
import { AUTH_EXPIRED_EVENT, getStoredToken } from "./authStorage";

const baseURL = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/+$/, "");

const api = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

// Attach "Authorization: Bearer <token>" to every request when the user is logged in.
api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the server rejects a token we sent, tell AuthContext so it can log the user out.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const sentToken = Boolean(error.config?.headers?.Authorization);
    if (error.response?.status === 401 && sentToken) {
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error) {
  if (axios.isAxiosError(error)) {
    if (error.code === "ERR_CANCELED") return "Request cancelled.";
    if (error.response) {
      const payload = error.response.data;
      const message = payload?.message;
      return Array.isArray(message)
        ? message.join(", ")
        : message || `The server returned an error (${error.response.status}).`;
    }
    if (error.request) {
      return `Could not reach the API at ${baseURL}. Check that your NestJS server is running and CORS is enabled.`;
    }
  }
  return error?.message || "Something went wrong. Please try again.";
}

export default api;
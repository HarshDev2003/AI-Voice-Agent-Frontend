// Axios client with the auto-refresh interceptor described in
// `docs/Phase 1 — Frontend Implementation.md` §8.
//
// Highlights:
//  - Adds `Authorization: Bearer <access>` to every outgoing request.
//  - On a 401 for a non-auth endpoint, performs ONE refresh attempt.
//  - Uses a singleton refresh promise so concurrent 401s queue behind it.
//  - On refresh failure: clears the session and forces redirect to /login
//    (covers reuse-detection / rotated-refresh-token revocation).
//  - Skips refresh for the auth endpoints themselves to avoid infinite loops.

import axios from "axios";
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from "./tokens";

const baseURL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export const api = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const token = getRefreshToken();
  if (!token) throw new Error("No refresh token available");

  const { data } = await axios.post(`${baseURL}/api/v1/auth/refresh`, {
    refresh_token: token,
  });

  setTokens({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
  });
  return data.access_token as string;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config as
      | (import("axios").InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    if (!original) return Promise.reject(error);

    const requestUrl: string = original.url ?? "";
    const isAuthCall =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/refresh") ||
      requestUrl.includes("/auth/register") ||
      requestUrl.includes("/auth/logout");

    if (error.response?.status !== 401 || isAuthCall || original._retry) {
      return Promise.reject(error);
    }

    original._retry = true;

    try {
      refreshPromise = refreshPromise ?? refreshAccessToken();
      const newAccessToken = await refreshPromise;
      refreshPromise = null;

      original.headers = original.headers ?? {};
      original.headers.Authorization = `Bearer ${newAccessToken}`;

      return api(original); // retry the failed request once
    } catch (refreshErr) {
      refreshPromise = null;
      clearTokens();
      // Session fully dead (incl. reuse-detection revocation on the backend).
      if (
        typeof window !== "undefined" &&
        window.location.pathname !== "/login"
      ) {
        window.location.href = "/login";
      }
      return Promise.reject(refreshErr);
    }
  }
);

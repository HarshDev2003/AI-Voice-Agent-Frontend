// Phase 1 token store — see docs/Phase 1 — Frontend Implementation.md §3 & §8.
//
// Rules from the doc:
//  - Access token lives ONLY in memory (XSS exposure).
//  - Refresh token uses sessionStorage as a Phase-1-friendly compromise.
//    The recommended follow-up is an HttpOnly + Secure + SameSite=Strict cookie.
//  - We never log or render the token values.

import type { TokenPair } from "@/types/auth";

let accessToken: string | null = null;
let refreshToken: string | null = null;

const REFRESH_KEY = "refresh_token";

export const setTokens = (pair: Pick<TokenPair, "access_token" | "refresh_token">): void => {
  accessToken = pair.access_token;
  refreshToken = pair.refresh_token;
  sessionStorage.setItem(REFRESH_KEY, pair.refresh_token);
};

export const getAccessToken = (): string | null => accessToken;

export const getRefreshToken = (): string | null =>
  refreshToken ?? sessionStorage.getItem(REFRESH_KEY);

export const clearTokens = (): void => {
  accessToken = null;
  refreshToken = null;
  sessionStorage.removeItem(REFRESH_KEY);
};

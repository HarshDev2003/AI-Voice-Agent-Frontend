// Auth API wrappers — see `docs/Phase 1 — Frontend Implementation.md` §9.
// These call the FastAPI backend via the shared axios `api` client so that
// the access-token request interceptor and the 401-refresh response
// interceptor in `./client` apply uniformly.

import { api } from "./client";
import type { LoginPayload, RegisterPayload, TokenPair, User } from "@/types/auth";

export const registerUser = (payload: RegisterPayload) =>
  api.post<{ id: string; name: string; email: string }>(
    "/api/v1/auth/register",
    payload
  );

export const loginUser = (payload: LoginPayload) => {
  // The login call must NOT carry a stale Authorization header from a
  // previous session, so we explicitly blank it on this single request.
  return api.post<TokenPair>("/api/v1/auth/login", payload, {
    headers: { Authorization: "" },
  });
};

export const logoutUser = (refresh_token: string) =>
  api.post("/api/v1/auth/logout", { refresh_token });

export const fetchMe = () => api.get<User>("/api/v1/users/me");

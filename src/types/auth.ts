// Shared TypeScript types for the Phase 1 authentication API.
// Mirrors the FastAPI backend contract documented in
// `docs/Phase 1 — Frontend Implementation.md` (Section 6 & 7).

export interface User {
  id: string;
  name: string;
  email: string;
  is_active?: boolean;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

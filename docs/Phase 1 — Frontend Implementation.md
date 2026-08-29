# Phase 1 — Frontend Implementation (Simple Authentication System)

Companion to **Phase 1 — Simple Authentication System.md**. This document specifies the frontend that consumes the Phase 1 backend API (including the access/refresh token flow with rotation, reuse detection, and logout).

---

## 1. Objective

Build a minimal but production-structured frontend that supports:

1. User registration
2. User login
3. Authenticated session handling (access + refresh tokens)
4. Silent token refresh with retry of failed requests
5. Protected routes (redirect to login when unauthenticated)
6. Current-user profile display (`/users/me`)
7. Logout (revokes the refresh token server-side)
8. Basic client-side validation and error handling

### Out of Scope (later phases)

- Email verification / OTP flows
- Forgot / reset password
- OAuth / social login
- Role-based UI (admin panels)
- Multi-factor authentication

---

## 2. Technology Stack

| Component | Technology |
|---|---|
| Framework | React 18 + Vite |
| Language | TypeScript |
| Routing | React Router v6 |
| HTTP Client | Axios (with interceptors for refresh) |
| Styling | Tailwind CSS (or plain CSS modules) |
| State | React Context (AuthContext) — no heavyweight store needed for Phase 1 |
| Validation | Zod (mirrors backend Pydantic rules) |
| API Docs Reference | Backend Swagger at `http://localhost:8000/docs` |

---

## 3. Token Strategy (Best Practices)

The backend issues:

```json
{
  "access_token": "eyJ...",
  "refresh_token": "eyJ...",
  "token_type": "bearer"
}
```

| Token | Lifetime | Usage |
|---|---|---|
| Access token | 30 min | `Authorization: Bearer <token>` header on every protected request |
| Refresh token | 7 days | Sent **only** to `POST /api/v1/auth/refresh` and `POST /api/v1/auth/logout` |

### Storage rules

- **Access token**: keep in **memory only** (AuthContext / module variable). Never in `localStorage` — it is the most exposed token to XSS.
- **Refresh token**: preferred — backend sets it as an **`HttpOnly; Secure; SameSite=Strict` cookie** (recommended follow-up on the backend). Interim acceptable (Phase 1 frontend-only): `sessionStorage`, accepting the trade-off and documenting it.
- Never render tokens, log them, or put them in URLs.

### Refresh flow (matches backend behavior)

1. Any API call returning `401` with a non-auth-endpoint failure triggers **one** refresh attempt.
2. `POST /api/v1/auth/refresh` with the refresh token returns a **new pair** (rotation — the old refresh token is now dead).
3. The failed original request is retried once with the new access token.
4. If refresh fails (`401`):
   - If the refresh token was **reused/rotated**, the backend has already revoked *all* sessions for the user → force logout and redirect to `/login`.
   - Clear local state, redirect to `/login`.
5. Concurrent requests during a refresh must **queue** behind a single in-flight refresh call (singleton promise).

---

## 4. Project Structure

```text
frontend/
├── src/
│   ├── main.tsx
│   ├── App.tsx                  # Router setup + providers
│   │
│   ├── api/
│   │   ├── client.ts            # Axios instance + interceptors (refresh logic)
│   │   ├── auth.ts              # register / login / refresh / logout / me
│   │   └── tokens.ts            # in-memory token store helpers
│   │
│   ├── auth/
│   │   ├── AuthContext.tsx      # user state, login/logout/register actions
│   │   ├── ProtectedRoute.tsx   # route guard
│   │   └── useAuth.ts           # context hook
│   │
│   ├── pages/
│   │   ├── LoginPage.tsx
│   │   ├── RegisterPage.tsx
│   │   ├── ProfilePage.tsx      # GET /api/v1/users/me
│   │   └── NotFoundPage.tsx
│   │
│   ├── components/
│   │   ├── AuthLayout.tsx
│   │   ├── FormField.tsx
│   │   └── Spinner.tsx
│   │
│   ├── lib/
│   │   └── validation.ts        # Zod schemas (mirror backend rules)
│   │
│   └── types/
│       └── auth.ts              # TS types for API payloads
│
├── .env                         # VITE_API_BASE_URL (never commit)
├── .env.example
└── package.json
```

---

## 5. Environment Variables

`.env` (never commit — add `.env` to the frontend `.gitignore`):

```env
VITE_API_BASE_URL=http://localhost:8000
```

`.env.example`:

```env
VITE_API_BASE_URL=
```

---

## 6. API Contract (consumed endpoints)

| Method | Endpoint | Request | Success | Errors |
|---|---|---|---|---|
| GET | `/health` | — | `{ "status": "ok" }` | — |
| POST | `/api/v1/auth/register` | `{ name, email, password }` | 201 `{ id, name, email }` | 409 `"Email is already registered"`, 422 field errors |
| POST | `/api/v1/auth/login` | `{ email, password }` | 200 `{ access_token, refresh_token, token_type }` | 401 `"Invalid email or password"` |
| POST | `/api/v1/auth/refresh` | `{ refresh_token }` | 200 new token pair | 401 `"Invalid or expired refresh token"` |
| POST | `/api/v1/auth/logout` | `{ refresh_token }` | 204 | 401 |
| GET | `/api/v1/users/me` | Bearer JWT | 200 `{ id, name, email, is_active }` | 401 `"Authentication required"` / `"Invalid or expired token"` |

---

## 7. TypeScript Types

```ts
// src/types/auth.ts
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
```

---

## 8. API Client with Auto-Refresh

```ts
// src/api/tokens.ts
let accessToken: string | null = null;
let refreshToken: string | null = null;

export const setTokens = (pair: { access_token: string; refresh_token: string }) => {
  accessToken = pair.access_token;
  refreshToken = pair.refresh_token; // Phase 1: sessionStorage; prefer HttpOnly cookie later
  sessionStorage.setItem("refresh_token", pair.refresh_token);
};

export const getAccessToken = () => accessToken;
export const getRefreshToken = () => refreshToken ?? sessionStorage.getItem("refresh_token");

export const clearTokens = () => {
  accessToken = null;
  refreshToken = null;
  sessionStorage.removeItem("refresh_token");
};
```

```ts
// src/api/client.ts
import axios from "axios";
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from "./tokens";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
});

// Attach the access token to every request
api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Singleton refresh: concurrent 401s queue behind one refresh call
let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const token = getRefreshToken();
  if (!token) throw new Error("No refresh token");
  const { data } = await axios.post(
    `${import.meta.env.VITE_API_BASE_URL}/api/v1/auth/refresh`,
    { refresh_token: token }
  );
  setTokens(data);
  return data.access_token;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const isAuthCall =
      original?.url?.includes("/auth/login") ||
      original?.url?.includes("/auth/refresh") ||
      original?.url?.includes("/auth/register") ||
      original?.url?.includes("/auth/logout");

    if (error.response?.status !== 401 || isAuthCall || original._retry) {
      return Promise.reject(error);
    }
    original._retry = true;

    try {
      refreshPromise = refreshPromise ?? refreshAccessToken();
      const newAccessToken = await refreshPromise;
      refreshPromise = null;
      original.headers.Authorization = `Bearer ${newAccessToken}`;
      return api(original); // retry the failed request once
    } catch {
      refreshPromise = null;
      clearTokens();
      window.location.href = "/login"; // session fully dead (incl. reuse-detection revocation)
      return Promise.reject(error);
    }
  }
);
```

---

## 9. Auth API Wrappers

```ts
// src/api/auth.ts
import { api } from "./client";
import type { LoginPayload, RegisterPayload, TokenPair, User } from "../types/auth";

export const registerUser = (payload: RegisterPayload) =>
  api.post<{ id: string; name: string; email: string }>("/api/v1/auth/register", payload);

export const loginUser = (payload: LoginPayload) => {
  // login must not send a stale Authorization header
  return api.post<TokenPair>("/api/v1/auth/login", payload, { headers: { Authorization: "" } });
};

export const logoutUser = (refresh_token: string) =>
  api.post("/api/v1/auth/logout", { refresh_token });

export const fetchMe = () => api.get<User>("/api/v1/users/me");
```

---

## 10. Validation (mirrors backend Pydantic rules)

```ts
// src/lib/validation.ts
import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Password is required").max(128),
});
```

---

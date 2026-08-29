// Convenience hook that wraps the AuthContext for ergonomic imports:
//   import { useAuth } from "@/auth/useAuth";
// Matches the import surface described in
// `docs/Phase 1 — Frontend Implementation.md` §4.

import { useAuthContext } from "./AuthContext";

export const useAuth = useAuthContext;

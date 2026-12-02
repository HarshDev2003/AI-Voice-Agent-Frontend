// App root — see `docs/Phase 1 — Frontend Implementation.md` §4.
// The single provider is `<AuthProvider>`, defined in
// `src/auth/AuthContext.tsx`. Router setup lives in `./routes/AppRoutes`.

import { Analytics } from "@vercel/analytics/react";
import { AuthProvider } from "@/auth/AuthContext";
import AppRoutes from "./routes/AppRoutes";

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
      <Analytics />
    </AuthProvider>
  );
}

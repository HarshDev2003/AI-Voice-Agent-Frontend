// Profile page — Phase 1. Calls GET /api/v1/users/me (§6).
import { AudioWaveform, LogOut, Mail, RefreshCw, UserRound } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { fetchMe } from "@/api/auth";
import { useAuth } from "@/auth/useAuth";
import { Button } from "@/components/common/Button";
import { Container } from "@/components/common/Container";
import { PageLoader } from "@/components/common/PageLoader";
import { Spinner } from "@/components/common/Spinner";
import { cn } from "@/lib/utils";
import { extractApiError } from "@/lib/apiError";
import type { User } from "@/types/auth";

function ProfileRow({ icon, label, value, truncate, breakAll, wide }: {
  icon: ReactNode; label: string; value: string; truncate?: boolean; breakAll?: boolean; wide?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-3", wide && "sm:col-span-2")}>
      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs text-muted">{label}</dt>
        <dd className={cn("text-sm font-medium", truncate && "truncate", breakAll && "break-all")}>{value}</dd>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { user, loading, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<User | null>(user);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const next = await refreshUser();
        if (active) { setProfile(next); setError(""); }
      } catch (err) { if (active) setError(extractApiError(err).message); }
    })();
    return () => { active = false; };
  }, [refreshUser]);

  const onLogout = useCallback(async () => {
    await logout();
    navigate("/login", { replace: true });
  }, [logout, navigate]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const { data } = await fetchMe();
      setProfile(data);
      setError("");
    } catch (err) { setError(extractApiError(err).message); }
    finally { setRefreshing(false); }
  }, []);

  if (loading) return <PageLoader label="Loading your profile…" />;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/75 backdrop-blur-xl">
        <Container className="flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5" aria-label="AI Voice Assistant home">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-accent-strong to-glow shadow-glow">
              <AudioWaveform className="h-5 w-5 text-white" aria-hidden="true" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight">AI Voice<span className="text-muted"> Assistant</span></span>
          </Link>
          <div className="flex items-center gap-2.5">
            <Button variant="ghost" size="sm" onClick={onRefresh} disabled={refreshing} aria-label="Refresh profile">
              {refreshing ? <Spinner size={14} /> : <RefreshCw className="h-4 w-4" aria-hidden="true" />}
              Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={onLogout}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Log out
            </Button>
          </div>
        </Container>
      </header>

      <main>
        <Container className="py-12 sm:py-16">
          <div className="mx-auto max-w-3xl">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Your profile</h1>
            <p className="mt-2 text-muted">Sourced from <code className="text-foreground/80">GET /api/v1/users/me</code>.</p>

            {error ? (
              <div className="mt-8 rounded-2xl border border-danger/40 bg-danger/10 p-6 text-sm text-danger">{error}</div>
            ) : profile ? (
              <div className="mt-8 rounded-3xl border border-border bg-card p-6 shadow-card sm:p-8">
                <dl className="grid gap-5 sm:grid-cols-2">
                  <ProfileRow icon={<UserRound className="h-5 w-5 text-accent" />} label="Name" value={profile.name || "—"} />
                  <ProfileRow icon={<Mail className="h-5 w-5 text-accent" />} label="Email" value={profile.email} truncate />
                  <ProfileRow icon={<UserRound className="h-5 w-5 text-accent" />} label="User ID" value={profile.id} wide breakAll />
                </dl>
              </div>
            ) : (
              <div className="mt-8 rounded-2xl border border-border bg-card p-6 text-sm text-muted">No profile data available.</div>
            )}

            <div className="mt-8 rounded-3xl border border-dashed border-border-strong bg-surface/40 p-8 text-center">
              <h2 className="text-lg font-semibold">Phase 1 complete</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                Registration, login, silent session refresh and the protected
                <code className="mx-1 rounded bg-surface px-1.5 py-0.5 text-foreground/80">/users/me</code>
                endpoint are wired up. Calls, conversations and assistant configuration arrive in later phases.
              </p>
            </div>
          </div>
        </Container>
      </main>
    </div>
  );
}
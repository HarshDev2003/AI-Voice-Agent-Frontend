// Login page — Phase 1 implementation, see
// `docs/Phase 1 — Frontend Implementation.md` §1 / §6.
// Hits `POST /api/v1/auth/login` through the shared axios client which
// handles the access/refresh token dance in the background.

import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { FormField } from "@/components/auth/FormField";
import { Button } from "@/components/common/Button";
import { Spinner } from "@/components/common/Spinner";
import { useAuth } from "@/auth/useAuth";
import { extractApiError } from "@/lib/apiError";
import { loginSchema, type LoginInput } from "@/lib/validation";

interface LocationState {
  from?: string;
}

export default function LoginPage() {
  const { isAuthenticated, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as LocationState | null)?.from ?? "/profile";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!loading && isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFieldErrors({});

    const raw: LoginInput = { email: email.trim(), password };
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = typeof issue.path[0] === "string" ? (issue.path[0] as string) : "form";
        if (!errs[field]) errs[field] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      await login(parsed.data);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const { message, fieldErrors: apiFieldErrors } = extractApiError(err);
      if (apiFieldErrors.length > 0) {
        const errs: Record<string, string> = {};
        for (const f of apiFieldErrors) {
          if (!errs[f.field]) errs[f.field] = f.message;
        }
        setFieldErrors(errs);
      }
      setFormError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to manage your AI voice assistant."
    >
      <form onSubmit={onSubmit} noValidate>
        {formError ? (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-danger/40 bg-danger/10 p-3.5 text-sm text-danger"
          >
            {formError}
          </p>
        ) : null}

        <div className="space-y-5">
          <FormField
            id="email"
            label="Email"
            type="email"
            value={email}
            onChange={setEmail}
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            error={fieldErrors.email}
            autoFocus
            required
          />
          <FormField
            id="password"
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            error={fieldErrors.password}
            required
          />
        </div>

        <Button type="submit" size="lg" className="mt-6 w-full" disabled={submitting}>
          {submitting ? <Spinner size={16} /> : null}
          {submitting ? "Logging in…" : "Log in"}
        </Button>

        <p className="mt-5 text-center text-sm text-muted">
          Don't have an account?{" "}
          <Link to="/register" className="font-medium text-accent hover:underline">
            Create one
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

// Register page — Phase 1 implementation, see
// `docs/Phase 1 — Frontend Implementation.md` §1 / §6.
// Hits `POST /api/v1/auth/register` and, on success, redirects to /login.

import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { FormField } from "@/components/auth/FormField";
import { Button } from "@/components/common/Button";
import { Spinner } from "@/components/common/Spinner";
import { useAuth } from "@/auth/useAuth";
import { extractApiError } from "@/lib/apiError";
import { registerSchema, type RegisterInput } from "@/lib/validation";

export default function RegisterPage() {
  const { isAuthenticated, loading, register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!loading && isAuthenticated) {
    return <Navigate to="/profile" replace />;
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFieldErrors({});

    if (password !== confirm) {
      setFieldErrors({ confirm: "Passwords do not match." });
      return;
    }

    const raw: RegisterInput = { name: name.trim(), email: email.trim(), password };
    const parsed = registerSchema.safeParse(raw);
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
      await register(parsed.data);
      // Registration does not auto-login in Phase 1. Send the user to
      // /login with a friendly hint pre-filled.
      navigate("/login?registered=1", { replace: true });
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
      title="Create account"
      subtitle="Set up your AI voice assistant in under a minute."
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
            id="name"
            label="Name"
            type="text"
            value={name}
            onChange={setName}
            autoComplete="name"
            placeholder="Your full name"
            error={fieldErrors.name}
            autoFocus
            maxLength={100}
            required
          />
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
            required
          />
          <FormField
            id="password"
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            hint="At least 8 characters."
            error={fieldErrors.password}
            required
          />
          <FormField
            id="confirm"
            label="Confirm password"
            type="password"
            value={confirm}
            onChange={setConfirm}
            autoComplete="new-password"
            error={fieldErrors.confirm}
            required
          />
        </div>

        <Button type="submit" size="lg" className="mt-7 w-full" disabled={submitting}>
          {submitting ? <Spinner size={16} /> : null}
          {submitting ? "Creating account…" : "Create account"}
        </Button>

        <p className="mt-5 text-center text-sm text-muted">
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-accent hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

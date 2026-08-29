// 404 page — Phase 1 implementation, see
// `docs/Phase 1 — Frontend Implementation.md` §4 (pages/NotFoundPage).

import { Compass } from "lucide-react";
import { Button } from "@/components/common/Button";
import { Container } from "@/components/common/Container";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5">
      <Container className="max-w-lg text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/15">
          <Compass className="h-8 w-8 text-accent" aria-hidden="true" />
        </span>
        <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-5xl">
          404
        </h1>
        <p className="mt-3 text-muted">
          We couldn't find that page. The link may be outdated, or the
          assistant has not been trained on this URL yet.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
          <Button size="lg" to="/">
            Back to home
          </Button>
          <Button variant="secondary" size="lg" to="/login">
            Log in
          </Button>
        </div>
      </Container>
    </div>
  );
}


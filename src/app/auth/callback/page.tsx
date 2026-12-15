"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AuthCallbackPage() {
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");

    const redirectWithError = (reason: string) => {
      const url = new URL("/", window.location.origin);
      url.searchParams.set("auth", "error");
      url.searchParams.set("reason", /^[a-z0-9_]+$/i.test(reason) ? reason : "verification_failed");
      window.location.replace(url);
    };

    if (!code) {
      redirectWithError(params.get("error_code") ?? params.get("error") ?? "missing_auth_code");
      return () => { active = false; };
    }

    createClient().auth.exchangeCodeForSession(code)
      .then(({ error }) => {
        if (!active) return;
        if (error) {
          redirectWithError(error.code ?? error.name ?? "exchange_failed");
          return;
        }
        window.location.replace("/");
      })
      .catch((error: unknown) => {
        if (!active) return;
        const reason = error instanceof Error ? error.name : "exchange_failed";
        redirectWithError(reason);
      });

    return () => { active = false; };
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10">
      <p role="status" className="rounded-xl border border-slate-200 bg-white px-6 py-4 text-sm text-slate-700 shadow-sm">
        Verifying your sign-in link…
      </p>
    </main>
  );
}

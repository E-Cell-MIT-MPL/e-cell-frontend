"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import styles from "./mandate.module.css";

export default function TeamLogin({
  confirmationError = false,
  organizerAccessError = false,
  passwordUpdated = false,
  organizer = false,
}: {
  confirmationError?: boolean;
  organizerAccessError?: boolean;
  passwordUpdated?: boolean;
  organizer?: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(
    confirmationError
      ? "That confirmation link is missing, invalid, or expired."
      : organizerAccessError ? "This account does not have organizer access." : "",
  );
  const input =
    "w-full rounded-lg border border-white/25 bg-black/45 px-3 py-2.5 text-white";

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");

    try {
      const { error } = await createClient().auth.signInWithPassword({
        email: String(form.get("email")).trim(),
        password: String(form.get("password")),
      });
      if (error) {
        setError(
          error.code === "email_not_confirmed"
            ? "Confirm your email before signing in."
            : "Could not sign in. Check your email and Business Mandate password.",
        );
        setPending(false);
        return;
      }
      router.replace(
        organizer ? "/business-mandate/admin" : "/business-mandate/dashboard",
      );
      router.refresh();
    } catch {
      setError("Could not reach the sign-in service. Please try again.");
      setPending(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-[620px] max-w-5xl items-center gap-10 px-6 py-16 md:grid-cols-2">
      <div>
        <Link
          href="/business-mandate"
          className="text-sm text-white/65 hover:text-white"
        >
          Business Mandate
        </Link>
        <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
          {organizer ? "Organizer login" : "Team login"}
        </h1>
        <p className="mt-4 max-w-sm text-sm leading-7 text-white/70">
          {organizer
            ? "Sign in with your organizer account to review Round 1 and publish results."
            : "Sign in as the team lead to see your roster and Round 1 information."}
        </p>
      </div>
      <section data-mandate-box className={`${styles.sectionBox} p-6 sm:p-8`}>
        {passwordUpdated && <p role="status" className="mb-4 text-sm text-emerald-200">Password updated. Sign in with your new password.</p>}
        <form method="post" onSubmit={signIn} className="grid gap-4">
          <label className="grid gap-2 text-sm">
            {organizer ? "Organizer email" : "Team lead email"}
            <input
              className={input}
              type="email"
              name="email"
              autoComplete="username"
              required
            />
          </label>
          <label className="grid gap-2 text-sm">
            Business Mandate password
            <input
              className={input}
              type="password"
              name="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button
            type="submit"
            disabled={pending}
            className="mt-2 rounded-lg bg-white px-4 py-2.5 font-semibold text-black disabled:opacity-60"
          >
            {pending ? "Signing in…" : "Sign in"}
          </button>
          {error && (
            <p role="alert" className="text-sm text-red-300">
              {error}
            </p>
          )}
        </form>
        <Link href="/business-mandate/recover" className="mt-6 mr-5 inline-block text-sm text-white/70 underline underline-offset-4 hover:text-white">
          Forgot password?
        </Link>
        {!organizer && (
          <Link
            href="/business-mandate/register"
            className="mt-6 inline-block text-sm text-white/70 underline underline-offset-4 hover:text-white"
          >
            Register a team
          </Link>
        )}
      </section>
    </main>
  );
}

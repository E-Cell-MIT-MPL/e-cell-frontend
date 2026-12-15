"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { getSiteOrigin } from "@/lib/site-origin";
import { createClient } from "@/lib/supabase/client";
import styles from "./mandate.module.css";

const minimumPasswordLength = 8;

const signupErrors = new Map([
  ["email_address_invalid", "Enter a valid email address and try again."],
  ["weak_password", "Choose a stronger password and try again."],
  [
    "over_email_send_rate_limit",
    "Too many emails were requested. Wait a minute, then try again.",
  ],
  [
    "over_request_rate_limit",
    "Too many signup attempts. Wait a minute, then try again.",
  ],
]);

const inputClass =
  "w-full rounded-xl border border-white/20 bg-black/45 px-4 py-3 text-base text-white outline-none transition focus-visible:border-white/70 focus-visible:ring-2 focus-visible:ring-white/15";

export default function TeamSignup() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [outcome, setOutcome] = useState<"confirmation" | "existing" | null>(null);
  const confirmationHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (outcome) confirmationHeading.current?.focus();
  }, [outcome]);

  async function signUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = new FormData(event.currentTarget);
    const submittedEmail = String(form.get("email")).trim();
    setPending(true);
    setError("");

    try {
      const callback = new URL(
        "/business-mandate/auth/confirm",
        getSiteOrigin(window.location.origin),
      );
      const { data, error: signupError } = await createClient().auth.signUp({
        email: submittedEmail,
        password: String(form.get("password")),
        options: { emailRedirectTo: callback.toString() },
      });

      if (
        signupError?.code === "user_already_exists" ||
        signupError?.code === "email_exists" ||
        (!signupError && data.user?.identities?.length === 0)
      ) {
        setOutcome("existing");
        return;
      }

      if (signupError) {
        setError(
          signupErrors.get(signupError.code ?? "") ??
            "We couldn’t send a confirmation email. Check your address and try again.",
        );
        return;
      }

      setEmail(submittedEmail);
      setOutcome("confirmation");
    } catch {
      setError("We couldn’t reach the signup service. Try again in a moment.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-[calc(100svh-5rem)] max-w-6xl items-center gap-9 px-6 pb-16 pt-24 sm:px-10 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:py-24">
      <div className="max-w-md">
        <Link
          href="/business-mandate"
          className="text-sm font-medium text-white/70 underline-offset-4 hover:text-white hover:underline"
        >
          Business Mandate
        </Link>
        <h1 className="mt-5 text-4xl font-black leading-[.95] tracking-[-.06em] sm:text-6xl">
          Register your team
        </h1>
        <p className="mt-5 max-w-sm text-base leading-7 text-white/70">
          The team lead verifies their email first, then saves the team details and adds members from the dashboard.
        </p>
        <ol
          aria-label="Registration steps"
          className="mt-7 grid max-w-sm gap-2 border-t border-white/15 pt-4 text-sm"
        >
          <li className="flex items-baseline gap-3">
            <span
              aria-hidden="true"
              className="font-mono text-xs text-white/55"
            >
              01
            </span>
            Confirm your email
          </li>
          <li className="flex items-baseline gap-3 text-white/65">
            <span
              aria-hidden="true"
              className="font-mono text-xs text-white/55"
            >
              02
            </span>
            Add your team details
          </li>
        </ol>
      </div>

      <section
        aria-labelledby="signup-title"
        data-mandate-box
        className={`${styles.sectionBox} min-w-0 p-6 sm:p-8`}
      >
        {outcome === "existing" ? (
          <>
            <h2
              id="signup-title"
              ref={confirmationHeading}
              tabIndex={-1}
              className="text-2xl font-bold tracking-tight sm:text-3xl"
            >
              You already have an account
            </h2>
            <p className="mt-3 text-sm leading-6 text-white/75">
              This email is already registered for Business Mandate. Sign in to continue your registration or open your team dashboard.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4 text-sm">
              <Link href="/business-mandate/login" className="rounded-xl bg-white px-4 py-3 font-semibold text-black hover:bg-white/85">
                Sign in
              </Link>
              <Link href="/business-mandate/recover" className="underline underline-offset-4">
                Reset password
              </Link>
              <button type="button" onClick={() => setOutcome(null)} className="text-white/75 underline underline-offset-4">
                Use a different email
              </button>
            </div>
          </>
        ) : outcome === "confirmation" ? (
          <>
            <h2
              id="signup-title"
              ref={confirmationHeading}
              tabIndex={-1}
              className="text-2xl font-bold tracking-tight sm:text-3xl"
            >
              Check your inbox
            </h2>
            <p className="mt-3 text-sm leading-6 text-white/75">
              Look for a confirmation email at{" "}
              <strong className="break-all text-white">{email}</strong>.
            </p>
            <div className="mt-4 space-y-2 rounded-xl border border-white/15 bg-black/25 px-4 py-3 text-sm leading-6 text-white/75">
              <p>
                Select <strong className="text-white">Confirm my email</strong>{" "}
                in the message to continue your registration.
              </p>
              <p>
                Can’t find it? Check Spam for the email from E-Cell, MIT
                Manipal. In Gmail, open it and choose{" "}
                <strong className="text-white">Not spam</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOutcome(null)}
              className="mt-4 text-sm font-medium text-white/80 underline underline-offset-4 hover:text-white"
            >
              Use a different email
            </button>
          </>
        ) : (
          <>
            <h2
              id="signup-title"
              className="text-2xl font-bold tracking-tight sm:text-3xl"
            >
              Create a team lead account
            </h2>
            <form
              method="post"
              onSubmit={signUp}
              onInput={() => setError("")}
              aria-busy={pending}
              className="mt-6 grid gap-4"
            >
              <label className="grid gap-2 text-sm font-medium">
                Team lead’s college email
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  defaultValue={email}
                  readOnly={pending}
                  required
                  className={inputClass}
                />
              </label>
              <label className="grid gap-2 text-sm font-medium">
                Create a password
                <input
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={minimumPasswordLength}
                  aria-describedby="signup-password-hint"
                  readOnly={pending}
                  required
                  className={inputClass}
                />
                <span
                  id="signup-password-hint"
                  className="font-normal text-white/65"
                >
                  Use at least {minimumPasswordLength} characters.
                </span>
              </label>
              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-300/25 bg-red-400/10 px-4 py-3 text-sm leading-6 text-red-100"
                >
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={pending}
                className="mt-1 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black transition hover:bg-white/85 disabled:opacity-60"
              >
                {pending ? "Sending confirmation…" : "Send confirmation email"}
              </button>
            </form>
          </>
        )}

        <p className="mt-6 border-t border-white/15 pt-4 text-sm text-white/65">
          Already confirmed your email?{" "}
          <Link
            href="/business-mandate/login"
            className="font-semibold text-white underline underline-offset-4"
          >
            Sign in
          </Link>
        </p>
      </section>
    </main>
  );
}

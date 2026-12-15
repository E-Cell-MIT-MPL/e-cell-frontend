"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { getSiteOrigin } from "@/lib/site-origin";
import { setRecoveredPassword } from "@/app/business-mandate/recover/password/action";
import styles from "./mandate.module.css";

const inputClass = "rounded-lg border border-white/25 bg-black/45 px-3 py-2.5 text-white";

export default function RecoveryForm({
  invalidLink = false,
  changePassword = false,
}: { invalidLink?: boolean; changePassword?: boolean }) {
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(invalidLink ? "This reset link is invalid or expired. Request a new one." : "");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      if (changePassword) {
        const result = await setRecoveredPassword(form);
        if (result?.error) setError(result.error);
        return;
      }
      const origin = getSiteOrigin(window.location.origin);
      if (!origin) {
        setError("Password recovery is unavailable on this site.");
        return;
      }
      const { error } = await createClient().auth.resetPasswordForEmail(
        String(form.get("email") ?? "").trim(),
        { redirectTo: new URL("/business-mandate/auth/recovery", origin).href },
      );
      if (error && (error.status === 429 || (error.status ?? 0) >= 500)) {
        setError("The reset email could not be requested. Try again in a moment.");
        return;
      }
      setSent(true);
    } catch {
      setError("Could not reach the password recovery service. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto min-h-[calc(100svh-5rem)] max-w-lg px-6 py-24">
      <section data-mandate-box className={`${styles.sectionBox} p-6 sm:p-8`}>
        <h1 className="mb-5 text-3xl font-bold">{changePassword ? "Set a new password" : "Reset your password"}</h1>
        {sent ? (
          <p role="status" className="text-sm text-white/75">
            If an account uses that address, you’ll receive a reset link. Check your inbox and spam folder.
          </p>
        ) : (
          <form method="post" onSubmit={submit} className="grid gap-4">
            {changePassword ? (
              <>
                <label className="grid gap-2 text-sm">New password
                  <input name="password" className={inputClass} type="password" autoComplete="new-password" minLength={8} maxLength={72} required />
                </label>
                <label className="grid gap-2 text-sm">Repeat new password
                  <input name="repeat" className={inputClass} type="password" autoComplete="new-password" minLength={8} maxLength={72} required />
                </label>
              </>
            ) : (
              <label className="grid gap-2 text-sm">Account email
                <input name="email" className={inputClass} type="email" autoComplete="email" required />
              </label>
            )}
            <button type="submit" disabled={pending} className="rounded-lg bg-white px-4 py-2.5 font-semibold text-black disabled:opacity-60">
              {pending ? "Please wait…" : changePassword ? "Save new password" : "Send reset link"}
            </button>
          </form>
        )}
        {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
        <Link href="/business-mandate/login" className="mt-6 inline-block text-sm text-white/70 underline underline-offset-4">Back to login</Link>
      </section>
    </main>
  );
}

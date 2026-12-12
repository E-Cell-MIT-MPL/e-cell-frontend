"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

export default function TeamSignup() {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function signUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setMessage("");

    try {
      const callback = new URL(
        "/business-mandate/auth/confirm",
        process.env.NEXT_PUBLIC_SITE_URL!,
      );

      const { error } = await createClient().auth.signUp({
        email: String(form.get("email")).trim(),
        password: String(form.get("password")),
        options: { emailRedirectTo: callback.toString() },
      });

      setMessage(
        error
          ? error.message
          : "Check your inbox for a link to confirm your email.",
      );
    } catch {
      setMessage("Could not start signup. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-3xl font-bold">Create your team lead account</h1>
      <form onSubmit={signUp} className="mt-6 grid gap-4">
        <label className="grid gap-2">
          College email
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            className="rounded-lg border border-white/30 bg-black px-3 py-2"
          />
        </label>
        <label className="grid gap-2">
          Create a Business Mandate password
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            className="rounded-lg border border-white/30 bg-black px-3 py-2"
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-white px-4 py-2 font-semibold text-black disabled:opacity-60"
        >
          {pending ? "Sending…" : "Send confirmation email"}
        </button>
        {message && <p role="status">{message}</p>}
      </form>
    </main>
  );
}
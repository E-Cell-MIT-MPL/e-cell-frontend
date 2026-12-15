"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import styles from "./mandate.module.css";
import { useRouter } from "next/navigation";
import type { RegistrationDraft } from "@/lib/business-mandate/registration-draft";
import { saveTeam, saveTeamDraft } from "@/app/business-mandate/register/action";

const input =
    "w-full rounded-xl border border-white/15 bg-white/[.05] px-4 py-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-white/60";

export default function TeamRegistration({ draft }: { draft?: RegistrationDraft }) {
  const [error, setError] = useState("");
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const form = new FormData(event.currentTarget);
    setError("");
    setSaving(true);

    try {
      const result = await saveTeamDraft(form);
      if (result.error) {
        setError(result.error);
      } else {
        router.replace("/business-mandate/dashboard");
      }
    } catch {
      setError("Could not save your team. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-[750px] max-w-7xl gap-16 px-6 pb-24 pt-20 md:grid-cols-[.85fr_1.15fr] md:px-12 xl:px-20">
      <div className="md:sticky md:top-36 md:h-fit">
        <Link
          href="/business-mandate"
          className="text-xs text-white/50 hover:text-white"
        >
          Business Mandate
        </Link>
        <p className="mt-16 text-xs font-semibold uppercase tracking-[.3em] text-white/40">
          TEAM REGISTRATION / MES 2027
        </p>
        <h1 className="mt-7 text-[clamp(3.6rem,7vw,7rem)] font-black leading-[.86] tracking-[-.08em]">
          Register your team
        </h1>
        <p className="mt-8 max-w-md text-base leading-8 text-white/55">
          Form a team of three or four college students. The first challenge is
          an online pitch deck; the final rounds take place at MIT Manipal.
        </p>
        <div className="mt-10 flex gap-7 border-t border-white/15 pt-6 text-xs font-semibold tracking-wider text-white/50">
          <span>₹45K PRIZE POOL</span>
          <span>03 ROUNDS</span>
        </div>
      </div>
      <div data-mandate-box className={`${styles.sectionBox} p-6 sm:p-10`}>
        <div className="flex items-center justify-between gap-4 border-b border-white/15 pb-7">
          <div>
            <p className="text-[10px] font-semibold tracking-[.25em] text-white/40">
              01 / REGISTER
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-[-.05em]">
              Team details
            </h2>
          </div>
        </div>
        <p className="my-7 text-sm leading-7 text-white/50">
          Save your details first. You’ll add the rest of your team from the dashboard.
        </p>
        <form
          onSubmit={submit}
          onInput={() => setError("")}
          className="space-y-5"
        >
          <label className="block text-xs font-semibold text-white/70">
            Team name
            <input
              required
              name="teamName"
              defaultValue={draft?.team_name}
              maxLength={100}
              pattern={String.raw`.*\p{L}.*`}
              title="Include at least one letter."
              className={`${input} mt-2`}
              placeholder="Your team name"
            />
          </label>
          <label className="block text-xs font-semibold text-white/70">
            College / institution
            <input
              required
              name="college"
              defaultValue={draft?.college}
              maxLength={100}
              pattern={String.raw`.*\p{L}.*`}
              title="Include at least one letter."
              className={`${input} mt-2`}
              placeholder="Your college"
            />
          </label>
          <label className="block text-xs font-semibold text-white/70">
            Team lead phone number
            <input
              className={`${input} mt-2`}
              required
              name="phone"
              defaultValue={draft?.phone}
              type="tel"
              autoComplete="tel"
              pattern={String.raw`\+?[0-9]{7,15}`}
              title="Enter 7 to 15 digits, with an optional leading + and no spaces."
              placeholder="e.g. +919876543210"
            />
          </label>
          <label className="block text-xs font-semibold text-white/70">
            Team lead name
            <input required name="leadName" maxLength={100} autoComplete="name"
              defaultValue={draft?.lead_name} className={input + " mt-2"} />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-black transition hover:bg-white/80"
          >
            {saving ? "Saving…" : "Continue to dashboard"}
          </button>
          {error && (
            <p role="alert" className="text-sm text-red-300">
              {error}
            </p>
          )}
        </form>
        <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-white/15 pt-6 text-xs text-white/45">
          <span>Registrations: 15–25 December 2026</span>
          <Link
            href="/business-mandate/login"
            className="text-white hover:underline"
          >
            Already registered? Log in
          </Link>
        </div>
      </div>
    </main>
  );
}


export function TeamRosterForm() {
  const [size, setSize] = useState(3);
  const [error, setError] = useState("");
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const form = new FormData(event.currentTarget);
    setError("");
    setSaving(true);

    try {
      const result = await saveTeam(form);
      if (result.error) {
        setError(result.error);
      } else {
        router.replace("/business-mandate/dashboard?registered=1");
      }
    } catch {
      setError("Could not save your team. Please try again.");
    } finally {
      setSaving(false);
    }
  }


  return (
    <form onSubmit={submit} onInput={() => setError("")} className="mt-6 space-y-5">
      <input type="hidden" name="teamSize" value={size} />
          <div>
            <p className="mb-2 text-xs font-semibold text-white/70">
              Team size
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[3, 4].map((n) => (
                <button
                  type="button"
                  key={n}
                  aria-pressed={size === n}
                  onClick={() => {
                    setSize(n);
                    setError("");
                  }}
                  className={`rounded-xl border px-4 py-3 text-sm ${size === n ? "border-white bg-white text-black" : "border-white/15 text-white/60 hover:border-white/40"}`}
                >
                  {n} members
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            {Array.from({ length: size - 1 }, (_, index) => index + 1).map((i) => (
              <div
                key={i}
                className="grid gap-2 border-t border-white/10 pt-4 sm:grid-cols-2"
              >
                <p className="text-[10px] font-semibold tracking-[.18em] text-white/40 sm:col-span-2">
                  {"Member " + (i + 1)}
                </p>
                <input
                  required
                  maxLength={100}
                  pattern={String.raw`[\p{L}\p{M} .’'\-]*\p{L}[\p{L}\p{M} .’'\-]*`}
                  title="Use letters, spaces, hyphens, apostrophes or periods."
                  name={`memberName${i}`}
                  aria-label={`Member ${i + 1} name`}
                  className={input}
                  placeholder="Full name"
                />
                <input
                  required
                  type="email"
                  maxLength={254}
                  name={`memberEmail${i}`}
                  autoComplete="off"
                  aria-label={`Member ${i + 1} college email`}
                  className={input}
                  placeholder="College email"
                />
              </div>
            ))}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-black transition hover:bg-white/80"
          >
            {saving ? "Saving…" : "Complete registration"}
          </button>
          {error && (
            <p role="alert" className="text-sm text-red-300">
              {error}
            </p>
          )}

    </form>
  );
}

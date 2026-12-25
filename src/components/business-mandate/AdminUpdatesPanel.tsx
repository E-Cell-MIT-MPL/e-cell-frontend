"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Check, Copy, Mail, Send, Trash2 } from "lucide-react";
import type { TeamUpdate, TeamUpdateCategory } from "@/data/businessMandateCases";
import {
  deleteTeamUpdate,
  sendTeamUpdate,
} from "@/app/business-mandate/admin/actions";
import styles from "./mandate.module.css";

const inputClass =
  "w-full rounded-xl border border-white/20 bg-black/45 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus-visible:border-white/70 focus-visible:outline-none";

const templates: Array<{
  label: string;
  category: TeamUpdateCategory;
  title: string;
  message: string;
}> = [
  {
    label: "Problem statements live",
    category: "problem_statements",
    title: "Official Round 1 Problem Statements Are Now Live",
    message:
      "The official Business Mandate Round 1 problem statements have been posted! Open your Team Dashboard to review the case briefs, select your statement in the Submission tab, and submit your pitch deck (and optional 2-minute video) before 15 January 2027.",
  },
  {
    label: "Submission deadline reminder",
    category: "deadline",
    title: "Reminder: Round 1 Pitch Deck Deadline",
    message:
      "A reminder to all registered teams to finalize and upload your PDF pitch deck (max 12 slides) and optional 2-minute video via your Team Dashboard before the 15 January 2027 deadline.",
  },
  {
    label: "Results published",
    category: "results",
    title: "Round 1 Qualification Results Published",
    message:
      "Round 1 results are now live on your Team Dashboard under the Results tab. Congratulations to all shortlisted teams—we look forward to hosting you at MIT Manipal on 3 February 2027.",
  },
];

function PublishUpdateButton({ smtpConfigured }: { smtpConfigured: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-white/85 disabled:opacity-50"
    >
      <Send className="h-4 w-4" aria-hidden="true" />
      {pending ? "Posting update…" : smtpConfigured ? "Post and email update" : "Post update"}
    </button>
  );
}

export default function AdminUpdatesPanel({
  updates,
  teamCount,
  recipientEmails,
  smtpConfigured,
}: {
  updates: TeamUpdate[];
  teamCount: number;
  recipientEmails: string[];
  smtpConfigured: boolean;
}) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<TeamUpdateCategory>("announcement");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const prevCountRef = useRef(updates.length);

  useEffect(() => {
    if (updates.length > prevCountRef.current) {
      setTitle("");
      setCategory("announcement");
      setMessage("");
    }
    prevCountRef.current = updates.length;
  }, [updates.length]);

  const mailtoHref = useMemo(() => {
    if (recipientEmails.length === 0) return null;
    const bcc = encodeURIComponent(recipientEmails.join(","));
    const subject = encodeURIComponent(
      title.trim()
        ? `[Business Mandate] ${title.trim()}`
        : "Business Mandate Update",
    );
    const body = encodeURIComponent(message.trim());
    return `mailto:?bcc=${bcc}&subject=${subject}&body=${body}`;
  }, [message, recipientEmails, title]);

  async function copyEmails() {
    if (recipientEmails.length === 0) return;
    try {
      await navigator.clipboard.writeText(recipientEmails.join(", "));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mt-6 space-y-6">
      <section data-mandate-box className={`${styles.sectionBox} p-5 sm:p-6`}>
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/15 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Send update to all registered teams
            </h2>
            <p className="mt-1 text-xs text-white/60">
              Posts immediately to every team’s dashboard ({teamCount}{" "}
              {teamCount === 1 ? "team" : "teams"} · {recipientEmails.length}{" "}
              team lead {recipientEmails.length === 1 ? "email" : "emails"}).{" "}
              {smtpConfigured
                ? "The announcement will also be emailed through Gmail."
                : "Automatic email is off. To email team leads manually, use the BCC option below."}
            </p>
          </div>
        </div>

        {/* Quick Templates */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-white/50">Quick fill:</span>
          {templates.map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              onClick={() => {
                setTitle(tpl.title);
                setCategory(tpl.category);
                setMessage(tpl.message);
              }}
              className="rounded-lg border border-white/20 bg-white/[.04] px-2.5 py-1 text-xs text-white/85 transition hover:border-white/50 hover:bg-white/10"
            >
              {tpl.label}
            </button>
          ))}
        </div>

        <form action={sendTeamUpdate} className="mt-5 grid gap-4">
          <div className="grid gap-4 sm:grid-cols-[1.5fr_1fr]">
            <label className="grid gap-1.5 text-xs font-medium text-white/70">
              Update title *
              <input
                required
                maxLength={140}
                name="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Official Round 1 Problem Statements Live"
                className={inputClass}
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-white/70">
              Category *
              <select
                name="category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as TeamUpdateCategory)
                }
                className="w-full rounded-xl border border-white/20 bg-[#141414] px-3.5 py-2.5 text-sm text-white"
              >
                <option value="announcement">General announcement</option>
                <option value="problem_statements">Problem statements</option>
                <option value="deadline">Schedule & deadline</option>
                <option value="results">Results</option>
              </select>
            </label>
          </div>

          <label className="grid gap-1.5 text-xs font-medium text-white/70">
            Message *
            <textarea
              required
              rows={4}
              maxLength={4000}
              name="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write the update all registered teams should see…"
              className={inputClass}
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              {mailtoHref && (
                <a
                  href={mailtoHref}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/10"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Open email client (BCC {recipientEmails.length})
                </a>
              )}
              {recipientEmails.length > 0 && (
                <button
                  type="button"
                  onClick={copyEmails}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/10"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {copied ? "Copied all emails" : "Copy all emails"}
                </button>
              )}
            </div>

            <PublishUpdateButton smtpConfigured={smtpConfigured} />
          </div>
        </form>
      </section>

      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-white">
          Sent updates ({updates.length})
        </h3>
        {updates.length === 0 ? (
          <p className="text-sm text-white/60">No updates sent yet.</p>
        ) : (
          <ul className="space-y-3">
            {updates.map((item) => (
              <li
                key={item.id}
                data-mandate-box
                className={`${styles.sectionBox} flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-start sm:p-5`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/85">
                      {item.category.replace("_", " ")}
                    </span>
                    <time
                      dateTime={item.createdAt}
                      className="text-xs text-white/50"
                    >
                      {new Intl.DateTimeFormat("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Asia/Kolkata",
                      }).format(new Date(item.createdAt))}{" "}
                      IST
                    </time>
                  </div>
                  <h4 className="mt-2 text-base font-semibold text-white">
                    {item.title}
                  </h4>
                  <p className="mt-1 whitespace-pre-line text-sm leading-6 text-white/70">
                    {item.message}
                  </p>
                </div>

                <form action={deleteTeamUpdate} className="shrink-0">
                  <input type="hidden" name="id" value={item.id} />
                  <button
                    type="submit"
                    aria-label={`Delete update ${item.title}`}
                    className="rounded-lg border border-red-400/30 px-2.5 py-2 text-xs text-red-200 transition hover:bg-red-400/15"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

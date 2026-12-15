"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Film, FileText, Search } from "lucide-react";
import type { ProblemStatement } from "@/data/businessMandateCases";
import {
  downloadDeck,
  downloadVideo,
  saveDecision,
} from "@/app/business-mandate/admin/actions";
import styles from "./mandate.module.css";

export type AdminReviewTeam = {
  team_id: string;
  team_name: string;
  college: string;
  has_deck: boolean;
  has_video: boolean;
  video_path: string | null;
  problem_statement_code: string | null;
  problem_statement_title: string | null;
  submitted_at: string | null;
  status: "qualified" | "not_qualified" | null;
  published_at: string | null;
};

const secondaryButton =
  "rounded-lg border border-white/25 px-3 py-2 text-xs sm:text-sm font-medium transition hover:bg-white/10";

export default function AdminReviewPanel({
  teams,
  problemStatements,
  adminPath,
}: {
  teams: AdminReviewTeam[];
  problemStatements: ProblemStatement[];
  adminPath: string;
}) {
  const [query, setQuery] = useState("");
  const [psFilter, setPsFilter] = useState("all");
  const [assetFilter, setAssetFilter] = useState("all");
  const [decisionFilter, setDecisionFilter] = useState("all");

  const statementOptions = useMemo(() => {
    const known = new Map<string, string>();
    for (const ps of problemStatements) {
      known.set(ps.code, `Case ${ps.number} · ${ps.title}`);
    }
    for (const team of teams) {
      if (team.problem_statement_code && !known.has(team.problem_statement_code)) {
        known.set(
          team.problem_statement_code,
          team.problem_statement_title
            ? `${team.problem_statement_code.toUpperCase()} · ${team.problem_statement_title}`
            : team.problem_statement_code.toUpperCase(),
        );
      }
    }
    return Array.from(known.entries());
  }, [problemStatements, teams]);

  const filteredTeams = useMemo(() => {
    const q = query.trim().toLowerCase();
    return teams.filter((team) => {
      if (q) {
        const matchesQuery =
          team.team_name.toLowerCase().includes(q) ||
          team.college.toLowerCase().includes(q) ||
          (team.problem_statement_title?.toLowerCase().includes(q) ?? false);
        if (!matchesQuery) return false;
      }

      if (psFilter === "unassigned") {
        if (team.problem_statement_code) return false;
      } else if (psFilter !== "all") {
        if (team.problem_statement_code !== psFilter) return false;
      }

      if (assetFilter === "submitted" && !team.has_deck) return false;
      if (assetFilter === "with_video" && !team.has_video) return false;
      if (assetFilter === "missing_deck" && team.has_deck) return false;

      if (decisionFilter === "pending" && team.status !== null) return false;
      if (decisionFilter === "qualified" && team.status !== "qualified")
        return false;
      if (decisionFilter === "not_qualified" && team.status !== "not_qualified")
        return false;
      if (decisionFilter === "published" && !team.published_at) return false;

      return true;
    });
  }, [assetFilter, decisionFilter, psFilter, query, teams]);

  const hasActiveFilter =
    query.trim() !== "" ||
    psFilter !== "all" ||
    assetFilter !== "all" ||
    decisionFilter !== "all";

  return (
    <section aria-labelledby="teams-title" className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="teams-title" className="text-xl font-semibold">
          Registered teams
        </h2>
        <p className="text-sm text-white/60">
          Showing {filteredTeams.length} of {teams.length} teams
        </p>
      </div>

      <search className="mt-4">
        <div
          data-mandate-box
          className={`${styles.sectionBox} grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_1fr_0.9fr_0.9fr]`}
        >
          <label className="grid gap-1.5 text-xs font-medium text-white/65">
            Search team or college
            <span className="relative flex items-center">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 h-4 w-4 text-white/45"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search teams, colleges, or cases…"
                className="w-full rounded-xl border border-white/20 bg-black/45 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-white/35 focus-visible:border-white/70 focus-visible:outline-none"
              />
            </span>
          </label>

          <label className="grid gap-1.5 text-xs font-medium text-white/65">
            Problem statement
            <select
              value={psFilter}
              onChange={(event) => setPsFilter(event.target.value)}
              className="w-full rounded-xl border border-white/20 bg-[#141414] px-3 py-2.5 text-sm text-white"
            >
              <option value="all">All problem statements</option>
              {statementOptions.map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
              <option value="unassigned">No statement recorded</option>
            </select>
          </label>

          <label className="grid gap-1.5 text-xs font-medium text-white/65">
            Submission files
            <select
              value={assetFilter}
              onChange={(event) => setAssetFilter(event.target.value)}
              className="w-full rounded-xl border border-white/20 bg-[#141414] px-3 py-2.5 text-sm text-white"
            >
              <option value="all">All submissions</option>
              <option value="submitted">Deck submitted</option>
              <option value="with_video">Includes pitch video</option>
              <option value="missing_deck">No deck yet</option>
            </select>
          </label>

          <label className="grid gap-1.5 text-xs font-medium text-white/65">
            Review decision
            <select
              value={decisionFilter}
              onChange={(event) => setDecisionFilter(event.target.value)}
              className="w-full rounded-xl border border-white/20 bg-[#141414] px-3 py-2.5 text-sm text-white"
            >
              <option value="all">All decisions</option>
              <option value="pending">Awaiting decision</option>
              <option value="qualified">Qualified</option>
              <option value="not_qualified">Did not qualify</option>
              <option value="published">Published</option>
            </select>
          </label>
        </div>
      </search>

      {hasActiveFilter && (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setPsFilter("all");
              setAssetFilter("all");
              setDecisionFilter("all");
            }}
            className="text-xs text-white/65 underline underline-offset-4 hover:text-white"
          >
            Reset filters
          </button>
        </div>
      )}

      {teams.length === 0 ? (
        <p className="mt-4 text-sm text-white/65">
          There are no registrations yet.
        </p>
      ) : filteredTeams.length === 0 ? (
        <p className="mt-4 text-sm text-white/65">
          No teams match your current filters.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {filteredTeams.map((team) => (
            <li
              key={team.team_id}
              data-mandate-box
              className={`${styles.sectionBox} grid gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(14rem,1.1fr)_18rem] lg:items-center`}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="break-words text-base font-semibold">
                    {team.team_name}
                  </h3>
                  {team.has_video && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white/90">
                      <Film className="h-3 w-3" aria-hidden="true" />
                      Video attached
                    </span>
                  )}
                </div>
                <p className="mt-1 break-words text-sm text-white/65">
                  {team.college}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                  {team.problem_statement_title ? (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[.05] px-2.5 py-1 text-white/85">
                      <span className="font-mono uppercase text-white/60">
                        {team.problem_statement_code}
                      </span>
                      <span className="truncate max-w-xs">
                        {team.problem_statement_title}
                      </span>
                    </span>
                  ) : (
                    <span className="text-white/45">
                      {team.has_deck
                        ? "Problem statement not recorded"
                        : "Awaiting submission"}
                    </span>
                  )}
                  {team.submitted_at && (
                    <time
                      dateTime={team.submitted_at}
                      className="text-white/45"
                    >
                      ·{" "}
                      {new Intl.DateTimeFormat("en-IN", {
                        dateStyle: "medium",
                        timeZone: "Asia/Kolkata",
                      }).format(new Date(team.submitted_at))}
                    </time>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {team.has_deck ? (
                  <>
                    <Link
                      href={`${adminPath}/decks/${team.team_id}`}
                      prefetch={false}
                      className={`${secondaryButton} inline-flex items-center gap-1.5`}
                      aria-label={`Preview submission for ${team.team_name}`}
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      Preview PDF
                    </Link>
                    <form action={downloadDeck}>
                      <input
                        type="hidden"
                        name="teamId"
                        value={team.team_id}
                      />
                      <button
                        type="submit"
                        className={secondaryButton}
                        aria-label={`Download deck for ${team.team_name}`}
                      >
                        Download PDF
                      </button>
                    </form>
                  </>
                ) : (
                  <p className="text-sm text-white/55">No deck submitted</p>
                )}

                {team.has_video && (
                  <>
                    <Link
                      href={`${adminPath}/videos/${team.team_id}`}
                      prefetch={false}
                      className={`${secondaryButton} inline-flex items-center gap-1.5`}
                      aria-label={`Watch pitch video for ${team.team_name}`}
                    >
                      <Film className="h-3.5 w-3.5" aria-hidden="true" />
                      Watch video
                    </Link>
                    <form action={downloadVideo}>
                      <input
                        type="hidden"
                        name="teamId"
                        value={team.team_id}
                      />
                      <button
                        type="submit"
                        className={secondaryButton}
                        aria-label={`Download pitch video for ${team.team_name}`}
                      >
                        Download video
                      </button>
                    </form>
                  </>
                )}
              </div>

              {team.published_at ? (
                <div className="text-sm">
                  <p className="font-medium">
                    {team.status === "qualified"
                      ? "Qualified"
                      : "Did not qualify"}
                  </p>
                  <p className="mt-1 text-white/65">
                    {Date.parse(team.published_at) > Date.now()
                      ? "Scheduled"
                      : "Published"}
                  </p>
                </div>
              ) : (
                <form
                  action={saveDecision}
                  className="flex flex-wrap items-center gap-2"
                >
                  <input type="hidden" name="teamId" value={team.team_id} />
                  <select
                    key={team.status ?? "pending"}
                    name="status"
                    defaultValue={team.status ?? ""}
                    aria-label={`Round 1 decision for ${team.team_name}`}
                    required
                    className="min-w-36 rounded-lg border border-white/25 bg-[#171717] px-3 py-2 text-sm text-white"
                  >
                    <option value="">Choose a decision</option>
                    <option value="qualified">Qualify</option>
                    <option value="not_qualified">Do not qualify</option>
                  </select>
                  <button
                    type="submit"
                    className={secondaryButton}
                    aria-label={`Save draft for ${team.team_name}`}
                  >
                    Save draft
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

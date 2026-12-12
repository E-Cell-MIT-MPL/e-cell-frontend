import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import styles from "@/components/business-mandate/mandate.module.css";
import { adminPath, getOrganizerSession } from "./access";
import {
  downloadDeck,
  publishResults,
  saveDecision,
  signOutOrganizer,
} from "./actions";

export const metadata: Metadata = {
  title: "Organizer dashboard | Business Mandate",
  robots: { index: false, follow: false },
};

const reviewList = z.array(
  z.object({
    team_id: z.string().uuid(),
    team_name: z.string(),
    college: z.string(),
    has_deck: z.boolean(),
    status: z.enum(["qualified", "not_qualified"]).nullable(),
    published_at: z.string().nullable(),
  }),
);

const notices = new Map<string, [string, "status" | "alert"]>([
  ["saved", ["Draft decision saved.", "status"]],
  ["published", ["All draft results were published.", "status"]],
  ["invalid", ["Choose a decision before saving.", "alert"]],
  ["locked", ["That result is already published or scheduled.", "alert"]],
  ["save-error", ["Could not save the decision. Try again.", "alert"]],
  ["confirm", ["Confirm publication before continuing.", "alert"]],
  [
    "incomplete",
    [
      "A registered team still needs a decision. Save it before publishing.",
      "alert",
    ],
  ],
  ["publish-error", ["Could not publish the results. Try again.", "alert"]],
  ["no-drafts", ["There are no draft results to publish.", "status"]],
  [
    "download-error",
    ["Could not download the deck. Refresh the page and try again.", "alert"],
  ],
  ["signout-error", ["Could not sign out. Try again.", "alert"]],
]);

const secondaryButton =
  "rounded-lg border border-white/25 px-3 py-2 text-sm font-medium hover:bg-white/10";
const primaryButton =
  "rounded-lg bg-white px-4 py-2 text-sm font-semibold text-black disabled:opacity-40";

export default async function OrganizerDashboard({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const supabase = await getOrganizerSession();
  const { data, error } = await supabase.rpc("business_mandate_review_teams");
  const parsed = reviewList.safeParse(data);
  const { notice } = await searchParams;
  const feedback = notice ? notices.get(notice) : undefined;
  const teams = parsed.success ? parsed.data : [];
  const submitted = teams.filter((team) => team.has_deck).length;
  const undecided = teams.filter((team) => !team.status).length;
  const drafts = teams.filter(
    (team) => team.status && !team.published_at,
  ).length;

  return (
    <main className="mx-auto min-h-[80vh] max-w-6xl px-6 py-12 sm:py-16">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-white/15 pb-6">
        <div>
          <p className="text-sm text-white/65">Business Mandate</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Organizer dashboard
          </h1>
        </div>
        <form action={signOutOrganizer}>
          <button type="submit" className={secondaryButton}>
            Sign out
          </button>
        </form>
      </header>

      {error || !parsed.success ? (
        <p role="alert" className="mt-6 text-sm text-white/75">
          {error?.code === "42501"
            ? "This account does not have organizer access."
            : "Could not load the team list. Refresh the page to try again."}
        </p>
      ) : (
        <>
          {feedback && (
            <p
              role={feedback[1]}
              className={`mt-5 rounded-lg border border-white/20 px-4 py-3 text-sm ${feedback[1] === "alert" ? "text-red-200" : "text-emerald-100"}`}
            >
              {feedback[0]}
            </p>
          )}
          <section
            aria-labelledby="publish-title"
            data-mandate-box
            className={`${styles.sectionBox} mt-6 p-5 sm:p-6`}
          >
            <h2 id="publish-title" className="text-lg font-semibold">
              Round 1 results
            </h2>
            <dl className="mt-3 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-white/65">Registered teams</dt>
                <dd className="mt-1 text-xl font-semibold">{teams.length}</dd>
              </div>
              <div>
                <dt className="text-white/65">Decks submitted</dt>
                <dd className="mt-1 text-xl font-semibold">{submitted}</dd>
              </div>
              <div>
                <dt className="text-white/65">Awaiting decision</dt>
                <dd className="mt-1 text-xl font-semibold">{undecided}</dd>
              </div>
              <div>
                <dt className="text-white/65">Draft decisions</dt>
                <dd className="mt-1 text-xl font-semibold">{drafts}</dd>
              </div>
            </dl>
            {undecided > 0 && (
              <p className="mt-4 text-sm text-white/70">
                Save a decision for every registered team before publishing.
              </p>
            )}
            {undecided === 0 && drafts > 0 && (
              <form
                action={publishResults}
                className="mt-5 flex flex-wrap items-center gap-4 border-t border-white/15 pt-4"
              >
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="confirm" value="yes" required />
                  I’m ready for teams to see their results.
                </label>
                <button type="submit" className={primaryButton}>
                  Publish all draft results
                </button>
              </form>
            )}
          </section>

          <section aria-labelledby="teams-title" className="mt-8">
            <h2 id="teams-title" className="text-xl font-semibold">
              Registered teams
            </h2>
            {teams.length === 0 ? (
              <p className="mt-3 text-sm text-white/65">
                There are no registrations yet.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {teams.map((team) => (
                  <li
                    key={team.team_id}
                    data-mandate-box
                    className={`${styles.sectionBox} grid gap-4 p-4 sm:p-5 md:grid-cols-[minmax(0,1fr)_minmax(9rem,14rem)_18rem] md:items-center`}
                  >
                    <div className="min-w-0">
                      <h3 className="break-words font-semibold">
                        {team.team_name}
                      </h3>
                      <p className="mt-1 break-words text-sm text-white/65">
                        {team.college}
                      </p>
                    </div>
                    {team.has_deck ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`${adminPath}/decks/${team.team_id}`}
                          prefetch={false}
                          className={secondaryButton}
                          aria-label={`Preview deck for ${team.team_name}`}
                        >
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
                      </div>
                    ) : (
                      <p className="text-sm text-white/65">No deck submitted</p>
                    )}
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
                        <input
                          type="hidden"
                          name="teamId"
                          value={team.team_id}
                        />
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
        </>
      )}
    </main>
  );
}

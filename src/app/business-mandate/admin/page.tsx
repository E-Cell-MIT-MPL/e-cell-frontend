import type { Metadata } from "next";
import { z } from "zod";
import AdminReviewPanel from "@/components/business-mandate/AdminReviewPanel";
import styles from "@/components/business-mandate/mandate.module.css";
import {
  defaultProblemStatements,
  type ProblemStatement,
} from "@/data/businessMandateCases";
import { adminPath, getOrganizerSession } from "./access";
import { publishResults, signOutOrganizer } from "./actions";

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
    has_video: z.boolean().optional().default(false),
    video_path: z.string().nullable().optional().default(null),
    problem_statement_code: z.string().nullable().optional().default(null),
    problem_statement_title: z.string().nullable().optional().default(null),
    submitted_at: z.string().nullable().optional().default(null),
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
  [
    "video-download-error",
    [
      "Could not download the pitch video. Refresh the page and try again.",
      "alert",
    ],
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
  const [{ data, error }, { data: dbStatements }] = await Promise.all([
    supabase.rpc("business_mandate_review_teams"),
    supabase
      .from("business_mandate_problem_statements")
      .select("code, number, track, metric, title, brief, deliverable")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
  ]);

  const parsed = reviewList.safeParse(data);
  const { notice } = await searchParams;
  const feedback = notice ? notices.get(notice) : undefined;
  const teams = parsed.success ? parsed.data : [];
  const problemStatements: ProblemStatement[] =
    dbStatements && dbStatements.length > 0
      ? dbStatements
      : defaultProblemStatements;

  const submitted = teams.filter((team) => team.has_deck).length;
  const videosCount = teams.filter((team) => team.has_video).length;
  const undecided = teams.filter((team) => !team.status).length;
  const drafts = teams.filter(
    (team) => team.status && !team.published_at,
  ).length;

  const statementCounts = problemStatements.map((ps) => ({
    code: ps.code,
    number: ps.number,
    title: ps.title,
    count: teams.filter((team) => team.problem_statement_code === ps.code)
      .length,
  }));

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
              Round 1 overview & results
            </h2>
            <dl className="mt-3 grid grid-cols-2 gap-4 text-sm sm:grid-cols-5">
              <div>
                <dt className="text-white/65">Registered teams</dt>
                <dd className="mt-1 text-xl font-semibold">{teams.length}</dd>
              </div>
              <div>
                <dt className="text-white/65">Decks submitted</dt>
                <dd className="mt-1 text-xl font-semibold">{submitted}</dd>
              </div>
              <div>
                <dt className="text-white/65">Pitch videos</dt>
                <dd className="mt-1 text-xl font-semibold">{videosCount}</dd>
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

            <div className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">
              {statementCounts.map((item) => (
                <span
                  key={item.code}
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[.04] px-3 py-1 text-xs text-white/80"
                >
                  <span className="font-mono text-white/55">
                    CASE {item.number}
                  </span>
                  <span className="font-semibold text-white">{item.count}</span>
                </span>
              ))}
            </div>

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

          <AdminReviewPanel
            teams={teams}
            problemStatements={problemStatements}
            adminPath={adminPath}
          />
        </>
      )}
    </main>
  );
}

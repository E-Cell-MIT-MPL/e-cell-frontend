import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { z } from "zod";
import TeamDashboard from "@/components/business-mandate/TeamDashboard";
import styles from "@/components/business-mandate/mandate.module.css";
import {
  defaultProblemStatements,
  type ProblemStatement,
} from "@/data/businessMandateCases";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Team Dashboard | Business Mandate",
  description: "See your registered team and Round 1 information.",
};

const roster = z.array(z.object({ name: z.string(), email: z.string() }));

async function signOut() {
  "use server";
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) redirect("/business-mandate/dashboard?signout=failed");
  redirect("/business-mandate/login");
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string; signout?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email_confirmed_at) redirect("/business-mandate/login");

  const { data: team, error } = await supabase
    .from("business_mandate_teams")
    .select("id, team_name, college, phone, members")
    .eq("lead_user_id", user.id)
    .maybeSingle();

  if (error) {
    return (
      <main className="mx-auto min-h-[60vh] max-w-4xl px-6 py-16">
        <h1 className="text-3xl font-bold">Team dashboard</h1>
        <p role="alert" className="mt-4 text-white/70">
          Could not load your team. Refresh the page to try again.
        </p>
      </main>
    );
  }
  if (!team) redirect("/business-mandate/register");

  const { registered, signout } = await searchParams;
  const members = roster.safeParse(team.members);
  const [
    { data: decks, error: deckError },
    { data: videos },
    { data: submissionRow },
    { data: dbStatements },
    { data: result, error: resultError },
  ] = await Promise.all([
    supabase.storage
      .from("business-mandate-decks")
      .list(team.id, { limit: 1, search: "pitch-deck.pdf" }),
    supabase.storage
      .from("business-mandate-videos")
      .list(team.id, { limit: 5 }),
    supabase
      .from("business_mandate_submissions")
      .select(
        "problem_statement_code, problem_statement_title, deck_path, video_path, video_size_bytes, submitted_at",
      )
      .eq("team_id", team.id)
      .maybeSingle(),
    supabase
      .from("business_mandate_problem_statements")
      .select("code, number, track, metric, title, brief, deliverable")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("business_mandate_round1_results")
      .select("status, published_at")
      .eq("team_id", team.id)
      .maybeSingle(),
  ]);

  const savedDeck = decks?.find((deck) => deck.name === "pitch-deck.pdf");
  const savedVideo = videos?.find((video) =>
    /^pitch-video\.(mp4|webm|mov)$/i.test(video.name),
  );
  const problemStatements: ProblemStatement[] =
    dbStatements && dbStatements.length > 0
      ? dbStatements
      : defaultProblemStatements;

  const submission = submissionRow
    ? {
        problemStatementCode: submissionRow.problem_statement_code,
        problemStatementTitle: submissionRow.problem_statement_title,
        deckPath: submissionRow.deck_path,
        videoPath:
          submissionRow.video_path ??
          (savedVideo ? `${team.id}/${savedVideo.name}` : null),
        videoSizeBytes: submissionRow.video_size_bytes ?? null,
        submittedAt: submissionRow.submitted_at,
      }
    : savedDeck
      ? {
          problemStatementCode: null,
          problemStatementTitle: null,
          deckPath: `${team.id}/pitch-deck.pdf`,
          videoPath: savedVideo ? `${team.id}/${savedVideo.name}` : null,
          videoSizeBytes: null,
          submittedAt: savedDeck.created_at ?? null,
        }
      : null;

  const resultStatus = z
  .enum(["qualified", "not_qualified"])
  .safeParse(result?.status);

const roundOneResult = resultError
  ? "unavailable"
  : !result?.published_at
    ? "pending"
    : resultStatus.success
      ? resultStatus.data
      : "unavailable";

  return (
    <TeamDashboard
      teamId={team.id}
      problemStatements={problemStatements}
      submission={submission}
      submissionUnavailable={Boolean(deckError)}
      roundOneResult={roundOneResult}
    >
      {registered === "1" && (
        <p
          role="status"
          className="mt-5 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100"
        >
          Team registered successfully. Your team details are saved below.
        </p>
      )}
      {signout === "failed" && (
        <p role="alert" className="mt-5 text-sm text-red-300">
          Could not sign out. Please try again.
        </p>
      )}
      <section
        aria-labelledby="saved-team-title"
        data-mandate-box
        className={`${styles.sectionBox} mt-5 p-5 sm:p-7`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-white/60">Registered team</p>
            <h2
              id="saved-team-title"
              className="mt-1 break-words text-2xl font-bold"
            >
              {team.team_name}
            </h2>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-lg border border-white/25 px-4 py-2 text-sm hover:bg-white/10"
            >
              Sign out
            </button>
          </form>
        </div>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-white/60">College</dt>
            <dd className="break-words">{team.college}</dd>
          </div>
          <div>
            <dt className="text-white/60">Lead phone</dt>
            <dd>{team.phone}</dd>
          </div>
        </dl>
        <h3 className="mt-5 border-t border-white/15 pt-4 text-sm font-semibold">
          Team members
        </h3>
        {members.success ? (
          <ul className="mt-2 grid gap-3 sm:grid-cols-2">
            {members.data.map((member, index) => (
              <li key={member.email} className="min-w-0 text-sm">
                <p className="break-words font-medium">
                  {member.name}
                  {index === 0 && (
                    <span className="ml-2 text-xs text-white/60">
                      (Team lead)
                    </span>
                  )}
                </p>
                <p className="break-all text-white/70">{member.email}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-white/70">
            The saved roster could not be displayed.
          </p>
        )}
      </section>
    </TeamDashboard>
  );
}

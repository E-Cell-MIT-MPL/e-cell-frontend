import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { z } from "zod";
import Link from "next/link";
import { TeamRosterForm } from "@/components/business-mandate/TeamRegistration";
import { teamRegistrationClosed } from "@/lib/business-mandate/registration";
import { registrationDraftKey, registrationDraftSchema } from "@/lib/business-mandate/registration-draft";
import TeamDashboard from "@/components/business-mandate/TeamDashboard";
import styles from "@/components/business-mandate/mandate.module.css";
import {
  getPsAttachmentUrl,
  type ProblemStatement,
  type TeamUpdate,
  type TeamUpdateCategory,
} from "@/data/businessMandateCases";
import { roundOneSubmissionClosed } from "@/lib/business-mandate/round-one";
import { createClient } from "@/lib/supabase/server";
import { createBusinessMandateServerClient } from "@/lib/business-mandate/server-client";

export const maxDuration = 60;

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
  const savedDraft = registrationDraftSchema.safeParse(user.user_metadata[registrationDraftKey]);
  const details = team ?? savedDraft.data;
  if (!details) redirect("/business-mandate/register");

  const { registered, signout } = await searchParams;
  const members = roster.safeParse(team?.members);
  const serverKey = process.env.BUSINESS_MANDATE_SUPABASE_SECRET_KEY?.trim();
  // The updates table's viewer policy requires a registered team. Verified
  // leads with a saved draft get the same limited announcement list here.
  const updatesClient = !team && serverKey?.startsWith("sb_secret_")
    ? createBusinessMandateServerClient(serverKey)
    : supabase;
  const [
    { data: submissionRow, error: submissionError },
    { data: dbStatements },
    { data: dbUpdates },
    { data: result, error: resultError },
  ] = await Promise.all([
    team ? supabase
      .from("business_mandate_submissions")
      .select(
        "problem_statement_code, problem_statement_title, deck_path, video_path, video_size_bytes, submitted_at",
      )
      .eq("team_id", team.id)
      .maybeSingle() : { data: null, error: null },
    supabase
      .from("business_mandate_problem_statements")
      .select(
        "code, number, track, metric, title, brief, deliverable, company_name, attachment_path, is_published, sort_order",
      )
      .eq("is_active", true)
      .eq("is_published", true)
      .order("sort_order", { ascending: true }),
    updatesClient
      .from("business_mandate_updates")
      .select("id, title, message, category, created_at")
      .order("created_at", { ascending: false })
      .limit(20),
    team ? supabase
      .from("business_mandate_round1_results")
      .select("status")
      .eq("team_id", team.id)
      .lte("published_at", new Date().toISOString())
      .maybeSingle() : { data: null, error: null },
  ]);

  const problemStatements: ProblemStatement[] = (dbStatements ?? []).map(
    (row) => ({
      code: row.code,
      number: row.number,
      track: row.track,
      metric: row.metric,
      title: row.title,
      brief: row.brief,
      deliverable: row.deliverable,
      companyName: row.company_name,
      attachmentPath: row.attachment_path,
      attachmentUrl: getPsAttachmentUrl(row.attachment_path),
      isPublished: row.is_published,
      sortOrder: row.sort_order,
    }),
  );

  const updates: TeamUpdate[] = (dbUpdates ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    message: row.message,
    category: (row.category as TeamUpdateCategory) ?? "announcement",
    createdAt: row.created_at,
  }));

  const submission = submissionRow
    ? {
        problemStatementCode: submissionRow.problem_statement_code,
        problemStatementTitle: submissionRow.problem_statement_title,
        deckPath: submissionRow.deck_path,
        videoPath: submissionRow.video_path,
        videoSizeBytes: submissionRow.video_size_bytes,
        submittedAt: submissionRow.submitted_at,
      }
    : null;

  const resultStatus = z
  .enum(["qualified", "not_qualified"])
  .safeParse(result?.status);

const roundOneResult = resultError
  ? "unavailable"
  : resultStatus.success
    ? resultStatus.data
    : "pending";

  const serverTime = Date.now();
  const registrationClosed = teamRegistrationClosed(serverTime);

  return (
    <TeamDashboard
      teamId={team?.id ?? null}
      registrationClosed={registrationClosed}
      problemStatements={problemStatements}
      updates={updates}
      submission={submission}
      submissionUnavailable={Boolean(submissionError)}
      serverTime={serverTime}
      submissionsClosed={roundOneSubmissionClosed(serverTime)}
      roundOneResult={roundOneResult}
    >
      {team && registered === "1" && (
        <div
          role="status"
          className="mt-5 space-y-1.5 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100"
        >
          <p className="font-semibold">Your team is registered.</p>
          <p className="text-white/75">
            Look out for competition updates from E-Cell, MIT Manipal. If one
            lands in Gmail’s Spam folder, open it and select{" "}
            <strong>Not spam</strong>.
          </p>
        </div>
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
            <p className="text-sm text-white/60">{team ? "Registered team" : "Registration incomplete"}</p>
            <h2
              id="saved-team-title"
              className="mt-1 break-words text-2xl font-bold"
            >
              {details.team_name}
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
            <dd className="break-words">{details.college}</dd>
          </div>
          <div>
            <dt className="text-white/60">Lead phone</dt>
            <dd>{details.phone}</dd>
          </div>
        </dl>
        {!team && savedDraft.success && (
          <div id="complete-registration" className="mt-5 scroll-mt-32 border-t border-white/15 pt-4">
            <p className="text-sm text-white/70">
              Team lead: {savedDraft.data.lead_name} · {user.email}
            </p>
            {registrationClosed ? (
              <p role="status" className="mt-4 text-sm text-white/75">
                Registration closed before your roster was completed. This team cannot submit a pitch deck.
              </p>
            ) : (
              <>
                <Link href="/business-mandate/register?edit=1" className="mt-3 inline-block text-sm underline">
                  Edit team details
                </Link>
                <h3 className="mt-6 text-xl font-semibold">Add team members</h3>
                <p className="mt-2 text-sm text-white/70">
                  Your team must have three or four members, including you. Save your roster to unlock submission.
                </p>
                <TeamRosterForm />
              </>
            )}
          </div>
        )}
        {team && (
          <>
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
          </>
        )}
      </section>
    </TeamDashboard>
  );
}

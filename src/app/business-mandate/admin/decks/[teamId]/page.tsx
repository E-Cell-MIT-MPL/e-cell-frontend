import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import styles from "@/components/business-mandate/mandate.module.css";
import { adminPath, getAuthorizedOrganizerSession } from "../../access";

export const metadata: Metadata = {
  title: "Submission preview | Business Mandate",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function DeckPreviewPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const supabase = await getAuthorizedOrganizerSession();
  const { teamId } = await params;
  const id = z.string().uuid().safeParse(teamId);
  if (!id.success) notFound();

  const [
    { data: deckData, error: deckError },
    { data: submission },
    { data: team },
    { data: videoObjects },
  ] = await Promise.all([
    supabase.storage
      .from("business-mandate-decks")
      .createSignedUrl(`${id.data}/pitch-deck.pdf`, 300),
    supabase
      .from("business_mandate_submissions")
      .select("problem_statement_code, problem_statement_title, video_path, submitted_at")
      .eq("team_id", id.data)
      .maybeSingle(),
    supabase
      .from("business_mandate_teams")
      .select("team_name, college")
      .eq("id", id.data)
      .maybeSingle(),
    supabase.storage
      .from("business-mandate-videos")
      .list(id.data, { limit: 5 }),
  ]);

  const fallbackVideo = videoObjects?.find((item) =>
    /^pitch-video\.(mp4|webm|mov)$/i.test(item.name),
  )?.name;
  const videoPath =
    submission?.video_path ??
    (fallbackVideo ? `${id.data}/${fallbackVideo}` : null);

  const videoSigned = videoPath
    ? await supabase.storage
        .from("business-mandate-videos")
        .createSignedUrl(videoPath, 300)
    : null;

  return (
    <main className="mx-auto min-h-[80vh] max-w-6xl px-6 py-10">
      <Link
        href={adminPath}
        className="text-sm text-white/70 underline underline-offset-4 hover:text-white"
      >
        Back to the organizer dashboard
      </Link>
      <header className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">
            {team?.team_name ? `${team.team_name} — Submission` : "Pitch deck preview"}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-white/65">
            {team?.college && <span>{team.college}</span>}
            {submission?.problem_statement_title && (
              <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-xs text-white/85">
                {submission.problem_statement_code?.toUpperCase()} ·{" "}
                {submission.problem_statement_title}
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {deckData && !deckError && (
            <a
              href={deckData.signedUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-white/25 px-3 py-2 text-sm hover:bg-white/10"
            >
              Open PDF in a new tab
            </a>
          )}
          {videoPath && (
            <Link
              href={`${adminPath}/videos/${id.data}`}
              className="rounded-lg border border-white/25 px-3 py-2 text-sm hover:bg-white/10"
            >
              Open video view
            </Link>
          )}
        </div>
      </header>

      {deckError || !deckData ? (
        <p role="alert" className="mt-5 text-sm text-red-200">
          Could not open the pitch deck. Return to the dashboard and try again.
        </p>
      ) : (
        <iframe
          title="Submitted pitch deck PDF"
          src={deckData.signedUrl}
          referrerPolicy="no-referrer"
          className={`${styles.sectionBox} mt-5 block h-[72vh] min-h-96 w-full`}
        />
      )}

      {videoSigned?.data && !videoSigned.error && (
        <section
          data-mandate-box
          className={`${styles.sectionBox} mt-6 p-5 sm:p-6`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Optional pitch video</h2>
            <a
              href={videoSigned.data.signedUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-white/25 px-3 py-1.5 text-xs font-medium hover:bg-white/10"
            >
              Open video in new tab
            </a>
          </div>
          <video
            controls
            preload="metadata"
            src={videoSigned.data.signedUrl}
            className="mt-4 max-h-[60vh] w-full rounded-xl bg-black"
          />
        </section>
      )}
    </main>
  );
}

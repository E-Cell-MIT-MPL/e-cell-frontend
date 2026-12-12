import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import styles from "@/components/business-mandate/mandate.module.css";
import { adminPath, getAuthorizedOrganizerSession } from "../../access";

export const metadata: Metadata = {
  title: "Pitch deck preview | Business Mandate",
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

  const { data, error } = await supabase.storage
    .from("business-mandate-decks")
    .createSignedUrl(`${id.data}/pitch-deck.pdf`, 300);

  return (
    <main className="mx-auto min-h-[80vh] max-w-6xl px-6 py-10">
      <Link
        href={adminPath}
        className="text-sm text-white/70 underline underline-offset-4 hover:text-white"
      >
        Back to the organizer dashboard
      </Link>
      <header className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold sm:text-3xl">Pitch deck preview</h1>
        {data && !error && (
          <a
            href={data.signedUrl}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-white/25 px-3 py-2 text-sm hover:bg-white/10"
          >
            Open PDF in a new tab
          </a>
        )}
      </header>
      {error || !data ? (
        <p role="alert" className="mt-5 text-sm text-red-200">
          Could not open the pitch deck. Return to the dashboard and try again.
        </p>
      ) : (
        <iframe
          title="Submitted pitch deck PDF"
          src={data.signedUrl}
          referrerPolicy="no-referrer"
          className={`${styles.sectionBox} mt-5 block h-[75vh] min-h-96 w-full`}
        />
      )}
    </main>
  );
}

"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import PracticeCases from "./PracticeCases";
import styles from "./mandate.module.css";

const sections = [
  ["rules", "Rules & guidelines"],
  ["problems", "Problem statements"],
  ["submission", "Submission"],
  ["results", "Results"],
] as const;

const checklist = [
  "Problem and its root cause",
  "Target customer and customer persona",
  "Proposed solution",
  "Business model and revenue streams",
  "Market size (TAM, SAM and SOM), with sources",
  "Competitors and what sets your solution apart",
  "Go-to-market plan",
  "Unit economics or rough financial projections",
  "Key risks and how you would reduce them",
  "Team",
];

export default function TeamDashboard({
  children,
  teamId,
  submittedAt,
  submissionUnavailable,
  roundOneResult,
}: {
  children: ReactNode;
  teamId: string;
  submittedAt: string | null;
  submissionUnavailable: boolean;
  roundOneResult: "qualified" | "not_qualified" | "pending" | "unavailable";
}) {
  const router = useRouter();
  const [uploaded, setUploaded] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [opening, setOpening] = useState(false);
  const deckPath = `${teamId}/pitch-deck.pdf`;
  const hasSubmission = uploaded || Boolean(submittedAt);
  const [section, setSection] = useState<(typeof sections)[number][0]>("rules");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const latestFile = useRef(0);
  function selectSection(next: (typeof sections)[number][0]) {
    if (next === section) return;
    latestFile.current += 1;
    setFile(null);
    setFileError("");
    setSection(next);
  }
  async function submitDeck() {
    if (!file || uploading || hasSubmission || submissionUnavailable) return;
    setUploading(true);
    setFileError("");
    try {
      const { error } = await createClient()
        .storage.from("business-mandate-decks")
        .upload(deckPath, file, {
          contentType: "application/pdf",
          upsert: false,
        });

      if (error) {
        setFileError(
          "Could not submit your deck. Check the file size or refresh to see whether a deck is already saved.",
        );
        return;
      }

      setFile(null);
      setUploaded(true);
      router.refresh();
    } catch {
      setFileError(
        "Could not reach the upload service. Refresh to check the submission before trying again.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function downloadDeck() {
    if (opening) return;
    setOpening(true);
    setFileError("");
    try {
      const { data, error } = await createClient()
        .storage.from("business-mandate-decks")
        .createSignedUrl(deckPath, 60, { download: "pitch-deck.pdf" });
      if (error || !data) {
        setFileError("Could not download your deck. Please try again.");
        return;
      }
      window.location.assign(data.signedUrl);
    } catch {
      setFileError("Could not download your deck. Please try again.");
    } finally {
      setOpening(false);
    }
  }

  const button =
    "rounded-lg border border-white/25 px-4 py-2 text-sm font-medium hover:bg-white/10";
  return (
    <main className="mx-auto min-h-svh max-w-6xl px-5 pb-16 pt-8 sm:px-8">
      <Link
        href="/business-mandate"
        className="text-sm text-white/65 hover:text-white"
      >
        Business Mandate
      </Link>
      <header className="mt-4 flex flex-wrap items-end justify-between gap-3 border-b border-white/15 pb-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Team dashboard
          </h1>
          <p className="mt-2 text-sm text-white/65">
            Round 1 is online. Pitch decks are due 10 January 2027.
          </p>
        </div>
      </header>
      {children}
      <nav
        aria-label="Team dashboard sections"
        className="my-5 flex flex-wrap gap-2"
      >
        {sections.map(([id, title]) => (
          <button
            type="button"
            key={id}
            onClick={() => selectSection(id)}
            aria-pressed={section === id}
            className={`rounded-lg border px-3 py-2 text-sm ${section === id ? "border-white/35 bg-white/15 text-white" : "border-white/10 text-white/65 hover:border-white/35 hover:text-white"}`}
          >
            {title}
          </button>
        ))}
      </nav>
      <section
        data-mandate-box
        aria-labelledby="dashboard-panel"
        className={`${styles.sectionBox} p-5 sm:p-7`}
      >
        {section === "rules" && (
          <>
            <h2 id="dashboard-panel" className="text-2xl font-semibold">
              Round 1 rules and guidelines
            </h2>
            <div className="mt-5 grid gap-6 md:grid-cols-[.85fr_1.15fr]">
              <div>
                <h3 className="mb-3 font-semibold">How it works</h3>
                <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-white/75">
                  <li>
                    Enter as a team of 3–4 college students and choose one
                    problem statement.
                  </li>
                  <li>
                    Submit a PDF deck of up to 12 slides in the Submission tab.
                  </li>
                  <li>
                    You may include a two-minute video pitch to help judges
                    distinguish otherwise similar decks.
                  </li>
                  <li>Round 1 takes place entirely online.</li>
                </ul>
                <button
                  type="button"
                  className={`mt-5 ${button}`}
                  onClick={() => setSection("problems")}
                >
                  Browse problem statements
                </button>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[.03] p-4">
                <h3 className="mb-3 font-semibold">
                  What every deck must cover
                </h3>
                <ul className="list-disc space-y-1.5 pl-5 text-sm leading-6 text-white/75">
                  {checklist.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        )}
        {section === "problems" && (
          <>
            <h2 id="dashboard-panel" className="text-2xl font-semibold">
              Problem statements
            </h2>
            <p className="mt-2 text-sm text-white/65">
              Practice cases for preview. The organizers will publish the
              official problem statements separately.
            </p>
            <PracticeCases />
          </>
        )}
        {section === "submission" && (
          <>
            <h2 id="dashboard-panel" className="text-2xl font-semibold">
              Pitch deck submission
            </h2>
            <p className="mt-2 text-sm leading-6 text-white/75">
              Submit a PDF with up to 12 slides. A two-minute video pitch is
              optional.
            </p>
            {hasSubmission ? (
              <div className="mt-5 rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-4">
                <p
                  role="status"
                  className="text-sm font-semibold text-emerald-100"
                >
                  Pitch deck submitted successfully.
                </p>
                {submittedAt && (
                  <p className="mt-2 text-sm text-white/70">
                    Submitted{" "}
                    <time dateTime={submittedAt}>
                      {new Intl.DateTimeFormat("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Asia/Kolkata",
                      }).format(new Date(submittedAt))}{" "}
                      IST
                    </time>
                  </p>
                )}
                <button
                  type="button"
                  onClick={downloadDeck}
                  disabled={opening}
                  className={`mt-3 ${button}`}
                >
                  {opening ? "Preparing download…" : "Download submitted PDF"}
                </button>
              </div>
            ) : submissionUnavailable ? (
              <p role="alert" className="mt-5 text-sm text-red-300">
                Could not check your submission. Refresh the page and try again.
              </p>
            ) : (
              <>
                <label className="mt-5 block max-w-lg rounded-xl border border-dashed border-white/25 p-4 text-sm">
                  Choose your pitch deck PDF
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    disabled={uploading}
                    className="mt-3 block max-w-full text-sm text-white/70 file:mr-3 file:rounded-md file:border-0 file:bg-white/15 file:px-3 file:py-2 file:text-white"
                    aria-invalid={Boolean(fileError)}
                    onChange={async (event) => {
                      const input = event.currentTarget;
                      const selected = input.files?.[0];
                      const request = ++latestFile.current;
                      setFile(null);
                      setFileError("");
                      if (!selected) return;
                      const header = await selected
                        .slice(0, 5)
                        .text()
                        .catch(() => "");
                      if (request !== latestFile.current) return;
                      if (
                        !/\.pdf$/i.test(selected.name) ||
                        header !== "%PDF-"
                      ) {
                        input.value = "";
                        setFileError("Choose a PDF file.");
                        return;
                      }
                      setFile(selected);
                    }}
                  />
                </label>
                <p className="mt-3 text-sm text-white/65">
                  Check your PDF before submitting. Each team can submit one
                  final deck.
                </p>
                <button
                  type="button"
                  onClick={submitDeck}
                  disabled={!file || uploading}
                  className="mt-4 rounded-lg bg-white px-4 py-2 font-semibold text-black disabled:opacity-50"
                >
                  {uploading ? "Submitting…" : "Submit pitch deck"}
                </button>
              </>
            )}
            {fileError && (
              <p role="alert" className="mt-3 text-sm text-red-300">
                {fileError}
              </p>
            )}
          </>
        )}
        {section === "results" && (
          <>
            <h2 id="dashboard-panel" className="text-2xl font-semibold">
              Round 1 results
            </h2>
            {roundOneResult === "unavailable" && (
              <p role="alert" className="mt-4 text-sm text-red-300">
                Could not load your result. Refresh the page to try again.
              </p>
            )}
            {roundOneResult === "pending" && (
              <p className="mt-4 text-sm text-white/70">
                Your result will appear here once published. Round 1 results are
                scheduled for 15 January 2027.
              </p>
            )}
            {roundOneResult === "qualified" && (
              <div className="mt-4 rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-4">
                <h3 className="font-semibold text-emerald-100">
                  Qualified for Round 2
                </h3>
                <p className="mt-2 text-sm text-white/75">
                  The offline rounds take place at MIT Manipal on 3 February
                  2027.
                </p>
              </div>
            )}
            {roundOneResult === "not_qualified" && (
              <div className="mt-4 rounded-xl border border-white/15 bg-white/5 p-4">
                <h3 className="font-semibold">Did not qualify for Round 2</h3>
                <p className="mt-2 text-sm text-white/75">
                  Thank you for taking part in Business Mandate.
                </p>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}

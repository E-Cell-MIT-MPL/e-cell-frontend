"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronDown,
  FileText,
  Film,
  Trash2,
  Upload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  DECK_MAX_BYTES,
  VIDEO_MAX_BYTES,
  formatBytes,
  resolveVideoExtension,
  type ProblemStatement,
} from "@/data/businessMandateCases";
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

export type TeamSubmissionSummary = {
  problemStatementCode: string | null;
  problemStatementTitle: string | null;
  deckPath: string;
  videoPath: string | null;
  videoSizeBytes: number | null;
  submittedAt: string | null;
};

export default function TeamDashboard({
  children,
  teamId,
  problemStatements,
  submission,
  submissionUnavailable,
  roundOneResult,
}: {
  children: ReactNode;
  teamId: string;
  problemStatements: ProblemStatement[];
  submission: TeamSubmissionSummary | null;
  submissionUnavailable: boolean;
  roundOneResult: "qualified" | "not_qualified" | "pending" | "unavailable";
}) {
  const router = useRouter();
  const selectId = useId();
  const selectHintId = useId();
  const deckInputId = useId();
  const videoInputId = useId();

  const [savedSubmission, setSavedSubmission] =
    useState<TeamSubmissionSummary | null>(submission);
  const [section, setSection] = useState<(typeof sections)[number][0]>("rules");
  const [selectedCode, setSelectedCode] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoDurationSec, setVideoDurationSec] = useState<number | null>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState<
    "" | "deck" | "video" | "saving"
  >("");
  const [openingDeck, setOpeningDeck] = useState(false);
  const [openingVideo, setOpeningVideo] = useState(false);
  const [signedVideoUrl, setSignedVideoUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState("");
  const [videoError, setVideoError] = useState("");
  const [formError, setFormError] = useState("");

  const selectRef = useRef<HTMLSelectElement>(null);
  const deckInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const latestFile = useRef(0);

  const activeSubmission = savedSubmission ?? submission;
  const hasSubmission = Boolean(activeSubmission);
  const deckPath = activeSubmission?.deckPath ?? `${teamId}/pitch-deck.pdf`;
  const selectedStatement = problemStatements.find(
    (item) => item.code === selectedCode,
  );

  useEffect(() => {
    if (!videoFile) {
      setVideoPreviewUrl(null);
      setVideoDurationSec(null);
      return;
    }
    const url = URL.createObjectURL(videoFile);
    setVideoPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [videoFile]);

  function selectSection(next: (typeof sections)[number][0]) {
    if (next === section) return;
    setFileError("");
    setVideoError("");
    setFormError("");
    setSection(next);
  }

  function selectCaseForSubmission(code: string) {
    setSelectedCode(code);
    setFormError("");
    setSection("submission");
  }

  function clearDeck() {
    latestFile.current += 1;
    setFile(null);
    setFileError("");
    if (deckInputRef.current) deckInputRef.current.value = "";
  }

  function clearVideo() {
    setVideoFile(null);
    setVideoError("");
    if (videoInputRef.current) videoInputRef.current.value = "";
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (uploading || hasSubmission || submissionUnavailable) return;

    setFormError("");

    if (!selectedStatement) {
      setFormError("Select your problem statement before submitting.");
      selectRef.current?.focus();
      return;
    }

    if (!file) {
      setFileError("Choose a pitch deck PDF to submit.");
      deckInputRef.current?.focus();
      return;
    }

    if (videoFile) {
      const ext = resolveVideoExtension(videoFile);
      if (!ext) {
        setVideoError("Choose an MP4, WebM, or MOV video file.");
        videoInputRef.current?.focus();
        return;
      }
      if (videoFile.size > VIDEO_MAX_BYTES) {
        setVideoError("Pitch video must be 50 MB or smaller.");
        videoInputRef.current?.focus();
        return;
      }
    }

    setUploading(true);
    const supabase = createClient();

    try {
      setUploadStage("deck");
      const { error: deckUploadError } = await supabase.storage
        .from("business-mandate-decks")
        .upload(deckPath, file, {
          contentType: "application/pdf",
          upsert: true,
        });

      if (deckUploadError) {
        setFormError(
          "Could not upload your pitch deck PDF. Check your connection and try again.",
        );
        return;
      }

      let uploadedVideoPath: string | null = null;
      let uploadedVideoMime: string | null = null;
      let uploadedVideoSize: number | null = null;

      if (videoFile) {
        const ext = resolveVideoExtension(videoFile) ?? "mp4";
        const targetVideoPath = `${teamId}/pitch-video.${ext}`;
        const mimeType =
          videoFile.type ||
          (ext === "webm"
            ? "video/webm"
            : ext === "mov"
              ? "video/quicktime"
              : "video/mp4");

        setUploadStage("video");
        const { error: videoUploadError } = await supabase.storage
          .from("business-mandate-videos")
          .upload(targetVideoPath, videoFile, {
            contentType: mimeType,
            upsert: true,
          });

        if (videoUploadError) {
          setFormError(
            "Your PDF uploaded, but the pitch video failed to upload. Check the video size (50 MB max) and submit again.",
          );
          return;
        }

        uploadedVideoPath = targetVideoPath;
        uploadedVideoMime = mimeType;
        uploadedVideoSize = videoFile.size;
      }

      setUploadStage("saving");
      const submittedAt = new Date().toISOString();
      const { error: insertError } = await supabase
        .from("business_mandate_submissions")
        .insert({
          team_id: teamId,
          problem_statement_code: selectedStatement.code,
          problem_statement_title: selectedStatement.title,
          deck_path: deckPath,
          video_path: uploadedVideoPath,
          video_mime: uploadedVideoMime,
          video_size_bytes: uploadedVideoSize,
          submitted_at: submittedAt,
        });

      if (insertError) {
        setFormError(
          insertError.code === "23505"
            ? "Your team has already recorded a submission. Refresh to view it."
            : "Files uploaded, but we could not save your submission record. Refresh and try again.",
        );
        return;
      }

      setSavedSubmission({
        problemStatementCode: selectedStatement.code,
        problemStatementTitle: selectedStatement.title,
        deckPath,
        videoPath: uploadedVideoPath,
        videoSizeBytes: uploadedVideoSize,
        submittedAt,
      });
      setFile(null);
      setVideoFile(null);
      router.refresh();
    } catch {
      setFormError(
        "Could not reach the submission service. Refresh to check your submission before trying again.",
      );
    } finally {
      setUploading(false);
      setUploadStage("");
    }
  }

  async function downloadDeck() {
    if (openingDeck) return;
    setOpeningDeck(true);
    setFormError("");
    try {
      const { data, error } = await createClient()
        .storage.from("business-mandate-decks")
        .createSignedUrl(deckPath, 60, { download: "pitch-deck.pdf" });
      if (error || !data) {
        setFormError("Could not download your deck. Please try again.");
        return;
      }
      window.location.assign(data.signedUrl);
    } catch {
      setFormError("Could not download your deck. Please try again.");
    } finally {
      setOpeningDeck(false);
    }
  }

  async function openSubmittedVideo(mode: "preview" | "download") {
    const videoPath = activeSubmission?.videoPath;
    if (!videoPath || openingVideo) return;
    setOpeningVideo(true);
    setFormError("");
    try {
      const fileName = videoPath.split("/").pop() ?? "pitch-video.mp4";
      const { data, error } = await createClient()
        .storage.from("business-mandate-videos")
        .createSignedUrl(
          videoPath,
          300,
          mode === "download" ? { download: fileName } : undefined,
        );
      if (error || !data) {
        setFormError("Could not load your pitch video. Please try again.");
        return;
      }
      if (mode === "preview") {
        setSignedVideoUrl(data.signedUrl);
      } else {
        window.location.assign(data.signedUrl);
      }
    } catch {
      setFormError("Could not load your pitch video. Please try again.");
    } finally {
      setOpeningVideo(false);
    }
  }

  const button =
    "rounded-lg border border-white/25 px-4 py-2 text-sm font-medium transition hover:bg-white/10";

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
            className={`rounded-lg border px-3 py-2 text-sm transition ${section === id ? "border-white/35 bg-white/15 text-white" : "border-white/10 text-white/65 hover:border-white/35 hover:text-white"}`}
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
                    You may include an optional two-minute video pitch to help
                    judges distinguish otherwise similar decks.
                  </li>
                  <li>Round 1 takes place entirely online.</li>
                </ul>
                <button
                  type="button"
                  className={`mt-5 ${button}`}
                  onClick={() => selectSection("problems")}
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
              Select one problem statement for your Round 1 pitch deck.
            </p>
            <PracticeCases
              cases={problemStatements}
              selectedCode={
                activeSubmission?.problemStatementCode ?? selectedCode
              }
              onSelectCase={
                hasSubmission ? undefined : selectCaseForSubmission
              }
            />
          </>
        )}
        {section === "submission" && (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="dashboard-panel" className="text-2xl font-semibold">
                  Round 1 submission
                </h2>
                <p className="mt-2 text-sm leading-6 text-white/70">
                  Choose your problem statement, upload your PDF pitch deck (up
                  to 12 slides), and optionally attach a two-minute pitch video.
                </p>
              </div>
              {hasSubmission && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-400/15 px-3 py-1 text-xs font-semibold text-emerald-100">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Submitted
                </span>
              )}
            </div>

            {hasSubmission && activeSubmission ? (
              <div className="mt-6 space-y-4">
                <div className="rounded-2xl border border-emerald-400/25 bg-emerald-400/[.07] p-5">
                  <p
                    role="status"
                    className="text-sm font-semibold text-emerald-100"
                  >
                    Your Round 1 entry has been recorded.
                  </p>
                  {activeSubmission.submittedAt && (
                    <p className="mt-1.5 text-sm text-white/70">
                      Submitted{" "}
                      <time dateTime={activeSubmission.submittedAt}>
                        {new Intl.DateTimeFormat("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: "Asia/Kolkata",
                        }).format(new Date(activeSubmission.submittedAt))}{" "}
                        IST
                      </time>
                    </p>
                  )}

                  <dl className="mt-5 grid gap-4 border-t border-white/15 pt-4 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wider text-white/50">
                        Problem statement selected
                      </dt>
                      <dd className="mt-1.5 text-sm font-semibold text-white">
                        {activeSubmission.problemStatementTitle ? (
                          <>
                            <span className="mr-2 rounded border border-white/20 bg-white/10 px-1.5 py-0.5 font-mono text-xs uppercase text-white/85">
                              {activeSubmission.problemStatementCode}
                            </span>
                            {activeSubmission.problemStatementTitle}
                          </>
                        ) : (
                          <span className="text-white/65">
                            Submitted prior to problem statement tracking
                          </span>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wider text-white/50">
                        Optional pitch video
                      </dt>
                      <dd className="mt-1.5 text-sm text-white/85">
                        {activeSubmission.videoPath ? (
                          <span>
                            Attached
                            {activeSubmission.videoSizeBytes
                              ? ` (${formatBytes(activeSubmission.videoSizeBytes)})`
                              : ""}
                          </span>
                        ) : (
                          <span className="text-white/55">Not included</span>
                        )}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={downloadDeck}
                      disabled={openingDeck}
                      className={button}
                    >
                      {openingDeck
                        ? "Preparing PDF…"
                        : "Download submitted PDF"}
                    </button>
                    {activeSubmission.videoPath && (
                      <>
                        <button
                          type="button"
                          onClick={() => openSubmittedVideo("preview")}
                          disabled={openingVideo}
                          className={button}
                        >
                          {openingVideo
                            ? "Loading video…"
                            : signedVideoUrl
                              ? "Reload video preview"
                              : "Preview submitted video"}
                        </button>
                        <button
                          type="button"
                          onClick={() => openSubmittedVideo("download")}
                          disabled={openingVideo}
                          className={button}
                        >
                          Download pitch video
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {signedVideoUrl && (
                  <div className="rounded-2xl border border-white/15 bg-black/40 p-4">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-white/55">
                      Submitted pitch video preview
                    </p>
                    <video
                      controls
                      preload="metadata"
                      src={signedVideoUrl}
                      className="max-h-96 w-full rounded-xl bg-black"
                    />
                  </div>
                )}
              </div>
            ) : submissionUnavailable ? (
              <p role="alert" className="mt-5 text-sm text-red-300">
                Could not check your submission. Refresh the page and try again.
              </p>
            ) : (
              <form
                onSubmit={handleSubmit}
                aria-busy={uploading}
                noValidate
                className="mt-6 space-y-6"
              >
                {/* Step 01: Automatic problem statement dropdown */}
                <div className="rounded-2xl border border-white/15 bg-white/[.025] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor={selectId}
                      className="text-sm font-semibold text-white"
                    >
                      1. Problem statement selected{" "}
                      <span className="text-white/55" aria-hidden="true">
                        *
                      </span>
                    </label>
                    <span className="rounded-full border border-white/15 bg-white/[.04] px-2.5 py-0.5 text-[11px] text-white/65">
                      {problemStatements.length} active cases
                    </span>
                  </div>

                  <div className="relative mt-3">
                    <select
                      ref={selectRef}
                      id={selectId}
                      name="problemStatement"
                      value={selectedCode}
                      disabled={uploading}
                      aria-describedby={selectHintId}
                      aria-invalid={Boolean(formError && !selectedStatement)}
                      required
                      onChange={(event) => {
                        setSelectedCode(event.target.value);
                        setFormError("");
                      }}
                      className={`${styles.mandateSelect} pr-10`}
                    >
                      <option value="">
                        Choose a problem statement…
                      </option>
                      {problemStatements.map((ps) => (
                        <option key={ps.code} value={ps.code}>
                          Case {ps.number} · {ps.track} — {ps.title}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      aria-hidden="true"
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/55"
                    />
                  </div>

                  <p id={selectHintId} className="mt-2 text-xs text-white/55">
                    Populated automatically from the active Round 1 problem
                    statements.
                  </p>

                  {selectedStatement && (
                    <div className="mt-4 rounded-xl border border-white/15 bg-black/30 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-[.2em] text-white/50">
                          Case {selectedStatement.number} ·{" "}
                          {selectedStatement.track}
                        </span>
                        <span className="text-xs text-white/55">
                          {selectedStatement.metric}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-white/75">
                        {selectedStatement.brief}
                      </p>
                      <p className="mt-2 text-xs leading-5 text-white/60">
                        <strong className="text-white/85">In your deck:</strong>{" "}
                        {selectedStatement.deliverable}
                      </p>
                    </div>
                  )}
                </div>

                {/* Step 02 & 03: Pitch deck PDF + Optional Video */}
                <div className="grid gap-5 lg:grid-cols-2">
                  {/* Pitch Deck PDF */}
                  <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/[.025] p-4 sm:p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white">
                          2. Pitch deck PDF{" "}
                          <span className="text-white/55" aria-hidden="true">
                            *
                          </span>
                        </span>
                        <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/85">
                          Required
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-white/60">
                        PDF format · up to 12 slides · max{" "}
                        {formatBytes(DECK_MAX_BYTES)}
                      </p>

                      <label
                        htmlFor={deckInputId}
                        className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/25 bg-black/25 px-4 py-6 text-center transition hover:border-white/50 hover:bg-white/[.04]"
                      >
                        <Upload
                          className="h-5 w-5 text-white/65"
                          aria-hidden="true"
                        />
                        <span className="mt-2.5 text-sm font-medium text-white">
                          {file
                            ? "Replace selected PDF"
                            : "Choose pitch deck PDF"}
                        </span>
                        <span className="mt-1 text-xs text-white/50">
                          Click to browse your `.pdf` file
                        </span>
                        <input
                          ref={deckInputRef}
                          id={deckInputId}
                          name="pitchDeck"
                          type="file"
                          accept=".pdf,application/pdf"
                          disabled={uploading}
                          aria-invalid={Boolean(fileError)}
                          className="sr-only"
                          onChange={async (event) => {
                            const input = event.currentTarget;
                            const selected = input.files?.[0];
                            const request = ++latestFile.current;
                            setFile(null);
                            setFileError("");
                            setFormError("");
                            if (!selected) return;
                            if (selected.size > DECK_MAX_BYTES) {
                              input.value = "";
                              setFileError(
                                `Pitch deck must be ${formatBytes(DECK_MAX_BYTES)} or smaller.`,
                              );
                              return;
                            }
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
                              setFileError("Choose a valid PDF file.");
                              return;
                            }
                            setFile(selected);
                          }}
                        />
                      </label>
                    </div>

                    {file && (
                      <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/[.05] px-3.5 py-2.5 text-sm">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <FileText
                            className="h-4 w-4 shrink-0 text-white/75"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-white">
                              {file.name}
                            </p>
                            <p className="text-xs text-white/55">
                              {formatBytes(file.size)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={clearDeck}
                          disabled={uploading}
                          aria-label="Remove selected PDF"
                          className="rounded-lg p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}

                    {fileError && (
                      <p role="alert" className="mt-3 text-xs text-red-300">
                        {fileError}
                      </p>
                    )}
                  </div>

                  {/* Optional Pitch Video */}
                  <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/[.025] p-4 sm:p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white">
                          3. Two-minute pitch video
                        </span>
                        <span className="rounded-full border border-white/15 bg-white/[.04] px-2.5 py-0.5 text-[11px] text-white/65">
                          Optional
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-white/60">
                        MP4, WebM, or MOV · recommended ≤ 2 min · max{" "}
                        {formatBytes(VIDEO_MAX_BYTES)}
                      </p>

                      <label
                        htmlFor={videoInputId}
                        className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/25 bg-black/25 px-4 py-6 text-center transition hover:border-white/50 hover:bg-white/[.04]"
                      >
                        <Film
                          className="h-5 w-5 text-white/65"
                          aria-hidden="true"
                        />
                        <span className="mt-2.5 text-sm font-medium text-white">
                          {videoFile
                            ? "Replace selected video"
                            : "Attach optional pitch video"}
                        </span>
                        <span className="mt-1 text-xs text-white/50">
                          Click to upload `.mp4`, `.webm`, or `.mov`
                        </span>
                        <input
                          ref={videoInputRef}
                          id={videoInputId}
                          name="pitchVideo"
                          type="file"
                          accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                          disabled={uploading}
                          aria-invalid={Boolean(videoError)}
                          className="sr-only"
                          onChange={(event) => {
                            const input = event.currentTarget;
                            const selected = input.files?.[0];
                            setVideoFile(null);
                            setVideoError("");
                            setFormError("");
                            if (!selected) return;
                            const ext = resolveVideoExtension(selected);
                            if (!ext) {
                              input.value = "";
                              setVideoError(
                                "Choose an MP4, WebM, or MOV video file.",
                              );
                              return;
                            }
                            if (selected.size > VIDEO_MAX_BYTES) {
                              input.value = "";
                              setVideoError(
                                `Pitch video must be ${formatBytes(VIDEO_MAX_BYTES)} or smaller.`,
                              );
                              return;
                            }
                            setVideoFile(selected);
                          }}
                        />
                      </label>
                    </div>

                    {videoFile && (
                      <div className="mt-4 space-y-3">
                        <div className="flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/[.05] px-3.5 py-2.5 text-sm">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <Film
                              className="h-4 w-4 shrink-0 text-white/75"
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-medium text-white">
                                {videoFile.name}
                              </p>
                              <p className="text-xs text-white/55">
                                {formatBytes(videoFile.size)}
                                {videoDurationSec !== null &&
                                  ` · ${Math.floor(videoDurationSec / 60)}:${String(Math.round(videoDurationSec % 60)).padStart(2, "0")}`}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={clearVideo}
                            disabled={uploading}
                            aria-label="Remove selected video"
                            className="rounded-lg p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>

                        {videoPreviewUrl && (
                          <video
                            controls
                            preload="metadata"
                            src={videoPreviewUrl}
                            onLoadedMetadata={(event) => {
                              const dur = event.currentTarget.duration;
                              if (Number.isFinite(dur)) {
                                setVideoDurationSec(dur);
                              }
                            }}
                            className="max-h-44 w-full rounded-xl border border-white/10 bg-black"
                          />
                        )}
                        {videoDurationSec !== null && videoDurationSec > 130 && (
                          <p className="text-xs text-amber-200/90">
                            Note: this clip is longer than 2 minutes; judges
                            review up to 2 minutes per video.
                          </p>
                        )}
                      </div>
                    )}

                    {videoError && (
                      <p role="alert" className="mt-3 text-xs text-red-300">
                        {videoError}
                      </p>
                    )}
                  </div>
                </div>

                {/* Submission Footer Bar */}
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/15 bg-white/[.03] p-4 sm:flex-row sm:items-center">
                  <div className="text-sm text-white/70">
                    <p className="font-medium text-white">
                      {selectedStatement && file
                        ? "Ready to submit"
                        : "Each team can submit one final Round 1 entry."}
                    </p>
                    <p className="mt-0.5 text-xs text-white/55">
                      {selectedStatement
                        ? `Case ${selectedStatement.number}`
                        : "No statement selected"}{" "}
                      · {file ? `PDF (${formatBytes(file.size)})` : "No PDF"}{" "}
                      ·{" "}
                      {videoFile
                        ? `Video (${formatBytes(videoFile.size)})`
                        : "No video (optional)"}
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={uploading}
                    className="shrink-0 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-white/85 disabled:opacity-55"
                  >
                    {uploading
                      ? uploadStage === "video"
                        ? "Uploading video…"
                        : uploadStage === "saving"
                          ? "Finalizing…"
                          : "Uploading PDF…"
                      : "Submit Round 1 entry"}
                  </button>
                </div>
              </form>
            )}

            {formError && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-sm text-red-200"
              >
                {formError}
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

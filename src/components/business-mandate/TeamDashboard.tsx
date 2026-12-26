"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileText,
  Film,
  Lock,
  Trash2,
  Upload,
} from "lucide-react";
import { finalizeRoundOneSubmission } from "@/app/business-mandate/dashboard/action";
import {
  ROUND_ONE_DEADLINE_LABEL,
  ROUND_ONE_RESULTS_DATE_LABEL,
  roundOneSubmissionClosed,
} from "@/lib/business-mandate/round-one";
import { createClient } from "@/lib/supabase/client";
import {
  DECK_MAX_BYTES,
  VIDEO_MAX_BYTES,
  formatBytes,
  resolveVideoExtension,
  type ProblemStatement,
  type TeamUpdate,
} from "@/data/businessMandateCases";
import RoundOneRules from "./RoundOneRules";
import ProblemStatementsShowcase from "./ProblemStatementsShowcase";
import styles from "./mandate.module.css";

const sections = [
  ["rules", "Rules & guidelines"],
  ["problems", "Problem statements"],
  ["submission", "Submission"],
  ["updates", "Updates"],
  ["results", "Results"],
] as const;

const updateCategoryLabel = new Map<TeamUpdate["category"], string>([
  ["announcement", "Announcement"],
  ["problem_statements", "Problem Statements"],
  ["deadline", "Schedule & Deadline"],
  ["results", "Results"],
]);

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
  registrationClosed,
  problemStatements,
  updates = [],
  submission,
  submissionUnavailable,
  submissionsClosed,
  serverTime,
  roundOneResult,
}: {
  children: ReactNode;
  teamId: string | null;
  registrationClosed: boolean;
  problemStatements: ProblemStatement[];
  updates?: TeamUpdate[];
  submission: TeamSubmissionSummary | null;
  submissionUnavailable: boolean;
  submissionsClosed: boolean;
  serverTime: number;
  roundOneResult: "qualified" | "not_qualified" | "pending" | "unavailable";
}) {
  const router = useRouter();
  const selectId = useId();
  const selectHintId = useId();
  const deckInputId = useId();
  const videoInputId = useId();

  const [deadlineClosed, setDeadlineClosed] = useState(submissionsClosed);
  const clockOffset = useRef(0);
  const [awaitingReceipt, setAwaitingReceipt] = useState(false);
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

  const uploadInFlight = useRef(false);
  const uploadedAttempt = useRef<{ id: string; deck: File; video: File | null } | null>(null);

  const activeSubmission = submission;
  const hasSubmission = Boolean(activeSubmission);
  const statementsOpen = problemStatements.length > 0;
  const selectedStatement = problemStatements.find(
    (item) => item.code === selectedCode,
  );
  const latestUpdate = updates[0] ?? null;

  useEffect(() => {
    clockOffset.current = serverTime - Date.now();
    if (submissionsClosed || deadlineClosed) return;
    const timer = setInterval(() => {
      if (roundOneSubmissionClosed(Date.now() + clockOffset.current)) setDeadlineClosed(true);
    }, 1000);
    return () => clearInterval(timer);
  }, [deadlineClosed, serverTime, submissionsClosed]);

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
    if (!teamId || uploadInFlight.current || awaitingReceipt || hasSubmission || submissionUnavailable || !statementsOpen)
      return;
    if (submissionsClosed || deadlineClosed || roundOneSubmissionClosed(Date.now() + clockOffset.current)) {
      setDeadlineClosed(true);
      return;
    }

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

    const videoExtension = videoFile ? resolveVideoExtension(videoFile) : null;
    if (videoFile && !videoExtension) {
      setVideoError("Choose an MP4, WebM, or MOV video file.");
      videoInputRef.current?.focus();
      return;
    }
    if (videoFile && videoFile.size > VIDEO_MAX_BYTES) {
      setVideoError("Pitch video must be 50 MB or smaller.");
      videoInputRef.current?.focus();
      return;
    }

    if (videoFile && videoDurationSec !== null && videoDurationSec > 121) {
      setVideoError("Trim your pitch video to two minutes or remove it to submit the deck alone.");
      videoInputRef.current?.focus();
      return;
    }

    uploadInFlight.current = true;
    setUploading(true);

    try {
      let attempt = uploadedAttempt.current;
      if (attempt?.deck !== file || attempt.video !== videoFile) {
        attempt = { id: crypto.randomUUID(), deck: file, video: videoFile };
        const supabase = createClient();
        const folder = `${teamId}/${attempt.id}`;

        setUploadStage("deck");
        const { error: deckError } = await supabase.storage
          .from("business-mandate-decks")
          .upload(`${folder}/pitch-deck.pdf`, file.slice(0, file.size, "application/pdf"), {
            contentType: "application/pdf",
            upsert: false,
          });
        if (deckError) {
          setFormError("Could not upload your pitch deck. Check your connection and try again.");
          return;
        }

        if (videoFile && videoExtension) {
          setUploadStage("video");
          const contentType = videoExtension === "mov" ? "video/quicktime" : `video/${videoExtension}`;
          const { error: videoError } = await supabase.storage
            .from("business-mandate-videos")
            .upload(`${folder}/pitch-video.${videoExtension}`, videoFile.slice(0, videoFile.size, contentType), {
              contentType,
              upsert: false,
            });
          if (videoError) {
            setFormError("Could not upload your pitch video. Check your connection and try again.");
            return;
          }
        }

        uploadedAttempt.current = attempt;
      }

      setUploadStage("saving");
      const result = await finalizeRoundOneSubmission({
        attemptId: attempt.id,
        problemCode: selectedStatement.code,
        videoExtension,
      });
      if (!result.saved) {
        setFormError(result.error);
        return;
      }

      setAwaitingReceipt(true);
      router.refresh();
    } catch {
      setFormError("Could not reach the submission service. Try again.");
    } finally {
      uploadInFlight.current = false;
      setUploading(false);
      setUploadStage("");
    }
  }

  async function downloadDeck() {
    if (!activeSubmission || openingDeck) return;
    setOpeningDeck(true);
    setFormError("");
    try {
      const { data, error } = await createClient()
        .storage.from("business-mandate-decks")
        .createSignedUrl(activeSubmission.deckPath, 60, { download: "pitch-deck.pdf" });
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
            Round 1 is online. Pitch decks are due by {ROUND_ONE_DEADLINE_LABEL}.
          </p>
        </div>
      </header>
      {children}

      {latestUpdate && (
        <div
          data-mandate-box
          className={`${styles.sectionBox} mt-5 flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6`}
        >
          <div className="flex min-w-0 items-start gap-3">
            <Bell
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0 text-white/80"
            />
            <div className="min-w-0 text-sm">
              <p className="font-semibold text-white">
                {latestUpdate.title}
                <span className="ml-2 rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white/80">
                  {updateCategoryLabel.get(latestUpdate.category) ??
                    "Announcement"}
                </span>
              </p>
              <p className="mt-1 line-clamp-2 text-xs leading-5 text-white/70">
                {latestUpdate.message}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => selectSection("updates")}
            className="shrink-0 rounded-lg border border-white/25 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
          >
            All updates ({updates.length})
          </button>
        </div>
      )}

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
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm transition ${section === id ? "border-white/35 bg-white/15 text-white" : "border-white/10 text-white/65 hover:border-white/35 hover:text-white"}`}
          >
            {title}
            {id === "updates" && updates.length > 0 && (
              <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {updates.length}
              </span>
            )}
          </button>
        ))}
      </nav>
      <section
        data-mandate-box
        aria-labelledby="dashboard-panel"
        className={`${styles.sectionBox} p-5 sm:p-7`}
      >
        {section === "rules" && <RoundOneRules onBrowse={() => selectSection("problems")} buttonClassName={button} />}
        {section === "problems" && (
          <>
            <h2 id="dashboard-panel" className="text-2xl font-semibold">
              Problem statements
            </h2>
            <p className="mt-2 text-sm text-white/65">
              {statementsOpen
                ? "Select one official problem statement for your Round 1 pitch deck."
                : "Official problem statements will be uploaded shortly. Explore sample practice cases below in the meantime."}
            </p>
            <ProblemStatementsShowcase
              officialStatements={problemStatements}
              selectedCode={
                activeSubmission?.problemStatementCode ?? selectedCode
              }
              onSelectCase={
                hasSubmission || !statementsOpen || deadlineClosed
                  ? undefined
                  : selectCaseForSubmission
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
            ) : !teamId ? (
              <div className="mt-5 space-y-2 text-sm text-white/75">
                <p role="status">
                  {registrationClosed
                    ? "Registration closed before your roster was completed. Your team cannot submit a pitch deck."
                    : "Complete your team roster to unlock pitch deck submission."}
                </p>
                {!registrationClosed && (
                  <a href="#complete-registration" className="inline-block underline">
                    Add team members
                  </a>
                )}
              </div>
            ) : submissionUnavailable ? (
              <p role="alert" className="mt-5 text-sm text-red-300">
                Could not check your submission. Refresh the page and try again.
              </p>
            ) : awaitingReceipt ? (
              <p role="status" className="mt-5 text-sm text-emerald-200">
                Submission saved. Loading your receipt…
              </p>
            ) : deadlineClosed ? (
              <p role="status" className="mt-5 text-sm text-white/75">
                Round 1 submissions closed at {ROUND_ONE_DEADLINE_LABEL}.
              </p>
            ) : !statementsOpen ? (
              <div className="mt-6 rounded-2xl border border-dashed border-white/25 bg-black/30 p-6">
                <div className="flex items-center gap-3">
                  <Lock className="h-5 w-5 text-white/75" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-white">
                    Submissions open once official problem statements are posted
                  </h3>
                </div>
                <p className="mt-2.5 max-w-2xl text-sm leading-6 text-white/65">
                  You can choose a problem statement and upload your pitch deck here once the organizers publish the Round 1 briefs.
                </p>
                <button
                  type="button"
                  onClick={() => selectSection("problems")}
                  className={`mt-4 ${button}`}
                >
                  View problem statements
                </button>
              </div>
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
                      {problemStatements.length} active{" "}
                      {problemStatements.length === 1 ? "case" : "cases"}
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
                      <option value="">Choose a problem statement…</option>
                      {problemStatements.map((ps) => {
                        const meta = [ps.companyName?.trim(), ps.track?.trim()]
                          .filter(Boolean)
                          .join(" · ");
                        return (
                          <option key={ps.code} value={ps.code}>
                            {meta
                              ? `Case ${ps.number} · ${meta} — ${ps.title}`
                              : `Case ${ps.number} — ${ps.title}`}
                          </option>
                        );
                      })}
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
                          {[
                            `Case ${selectedStatement.number}`,
                            selectedStatement.companyName?.trim(),
                            selectedStatement.track?.trim(),
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                        {selectedStatement.metric?.trim() && (
                          <span className="text-xs text-white/55">
                            {selectedStatement.metric}
                          </span>
                        )}
                      </div>
                      {selectedStatement.brief?.trim() && (
                        <p className="mt-2 text-sm leading-6 text-white/75">
                          {selectedStatement.brief}
                        </p>
                      )}
                      {selectedStatement.deliverable?.trim() && (
                        <p className="mt-2 text-xs leading-5 text-white/60">
                          <strong className="text-white/85">
                            In your deck:
                          </strong>{" "}
                          {selectedStatement.deliverable}
                        </p>
                      )}
                      {selectedStatement.attachmentUrl && (
                        <a
                          href={selectedStatement.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
                        >
                          <FileText
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Open attached case PDF
                          <ExternalLink
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                        </a>
                      )}
                    </div>
                  )}
                </div>

                {/* Step 02 & 03: Pitch deck PDF + Optional Video */}
                <div className="grid gap-5 lg:grid-cols-2">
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
                        {videoDurationSec !== null && videoDurationSec > 121 && (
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
        {section === "updates" && (
          <>
            <h2 id="dashboard-panel" className="text-2xl font-semibold">
              Organizer updates
            </h2>
            <p className="mt-2 text-sm text-white/65">
              Official announcements sent to all registered teams.
            </p>
            {updates.length === 0 ? (
              <p className="mt-5 text-sm text-white/60">
                No announcements have been posted yet.
              </p>
            ) : (
              <ul className="mt-5 space-y-3">
                {updates.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-white/15 bg-white/[.03] p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/85">
                        {updateCategoryLabel.get(item.category) ??
                          "Announcement"}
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
                    <h3 className="mt-2.5 text-base font-semibold text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-white/75">
                      {item.message}
                    </p>
                  </li>
                ))}
              </ul>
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
            {!teamId && (
              <p className="mt-4 text-sm text-white/70">
                There is no Round 1 result for this team. Results are posted for teams that submit a pitch deck.
              </p>
            )}
            {teamId && roundOneResult === "pending" && (
              <p className="mt-4 text-sm text-white/70">
                Your result will appear here once published. Round 1 results are
                scheduled for {ROUND_ONE_RESULTS_DATE_LABEL}.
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

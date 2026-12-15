
"use client";

import { useEffect, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  FileText,
  LockKeyhole,
  Play,
  RotateCcw,
  Timer,
} from "lucide-react";

import {
  defaultProblemStatements,
  type ProblemStatement,
} from "@/data/businessMandateCases";

export default function ProblemStatementsShowcase({
  officialStatements,
  selectedCode,
  onSelectCase,
  practiceByDefault = false,
}: {
  officialStatements: ProblemStatement[];
  selectedCode?: string;
  onSelectCase?: (code: string) => void;
  practiceByDefault?: boolean;
}) {
  const reduce = useReducedMotion();

  const cases =
    officialStatements.length > 0
      ? officialStatements
      : defaultProblemStatements;

  const officialLive = officialStatements.length > 0;

  const [folderOpen, setFolderOpen] = useState(practiceByDefault);
  const [releaseIntroComplete, setReleaseIntroComplete] = useState(false);
  const [activeCase, setActiveCase] =
    useState<ProblemStatement | null>(null);

  // Independent timer for every problem statement.
  const [timerByCase, setTimerByCase] = useState<
    Record<string, number>
  >({});

  const [runningCode, setRunningCode] = useState<string | null>(null);

  // Show the release notice before the practice cases.
  useEffect(() => {
    if (officialLive || releaseIntroComplete) return;

    const timeout = window.setTimeout(
      () => setReleaseIntroComplete(true),
      2600,
    );

    return () => window.clearTimeout(timeout);
  }, [officialLive, releaseIntroComplete]);

  const secondsLeft = activeCase
    ? (timerByCase[activeCase.code] ?? 60)
    : 60;

  const isRunning = activeCase?.code === runningCode;

  // Countdown.
  useEffect(() => {
    if (!runningCode) return;

    const interval = window.setInterval(() => {
      setTimerByCase((previous) => {
        const remaining = previous[runningCode] ?? 60;

        return {
          ...previous,
          [runningCode]: Math.max(0, remaining - 1),
        };
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [runningCode]);

  // Stop automatically when the timer reaches zero.
  useEffect(() => {
    if (!activeCase) return;

    if (
      (timerByCase[activeCase.code] ?? 60) === 0 &&
      runningCode === activeCase.code
    ) {
      setRunningCode(null);
    }
  }, [timerByCase, activeCase, runningCode]);

  // Escape closes spotlight.
  useEffect(() => {
    if (!activeCase) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setRunningCode(null);
        setActiveCase(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeCase]);

  function openCase(problem: ProblemStatement) {
    setTimerByCase((previous) => ({
      ...previous,
      [problem.code]: previous[problem.code] ?? 60,
    }));

    setRunningCode(null);
    setActiveCase(problem);
    setFolderOpen(false);
  }

  function closeCase() {
    setRunningCode(null);
    setActiveCase(null);
  }

  function resetTimer() {
    if (!activeCase) return;

    setRunningCode(null);

    setTimerByCase((previous) => ({
      ...previous,
      [activeCase.code]: 60,
    }));
  }

  const formattedTime = [
    Math.floor(secondsLeft / 60),
    secondsLeft % 60,
  ]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");

  return (
    <>
      <div className="mt-8">

        {/* STATUS BANNER */}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-black/35 px-4 py-4 sm:px-5">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className={`h-2.5 w-2.5 rounded-full ${
                officialLive ? "bg-white" : "bg-[#bd7654]"
              }`}
            />

            <p className="text-xs font-semibold uppercase tracking-[.2em] text-white/80">
              {officialLive
                ? `Official briefs · ${cases.length} live`
                : "Official statements · Not released yet"}
            </p>
          </div>

          <span className="rounded-full border border-white/15 bg-white/[.05] px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-white/65">
            {officialLive ? "Official statements live" : "Practice cases only"}
          </span>
        </div>

        {/* FOLDER INTERACTION */}

        <div
          className="relative mt-7 rounded-3xl border border-white/15 bg-white/[.025] px-4 py-10 sm:px-8 sm:py-12"
          onMouseEnter={() => setFolderOpen(true)}
          onMouseLeave={() => setFolderOpen(false)}
        >
          <AnimatePresence mode="wait">
            {!officialLive && !releaseIntroComplete ? (
              <motion.div
                key="official-release-lock"
                initial={reduce ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -12 }}
                transition={{ duration: reduce ? 0 : 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="mx-auto my-8 flex max-w-3xl flex-col items-center gap-5 rounded-2xl border border-white/15 bg-[#111316] p-6 text-center sm:flex-row sm:text-left"
              >
                {/* Compact safe / tijori visual */}
                <div className="relative h-[104px] w-[104px] shrink-0 rounded-2xl border border-[#555b63] bg-[#252a30] p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                  <div className="relative h-full w-full rounded-xl border border-white/10 bg-[#171a1e]">
                    <span className="absolute left-2 top-2 h-1.5 w-1.5 rounded-full bg-[#707780]" />
                    <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#707780]" />
                    <span className="absolute bottom-2 left-2 h-1.5 w-1.5 rounded-full bg-[#707780]" />
                    <span className="absolute bottom-2 right-2 h-1.5 w-1.5 rounded-full bg-[#707780]" />

                    <motion.div
                      initial={reduce ? false : { rotate: -35 }}
                      animate={{ rotate: 0 }}
                      transition={{ duration: reduce ? 0 : 0.8, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute left-1/2 top-1/2 flex h-[58px] w-[58px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3px] border-[#626a73] bg-[#20252b] shadow-[inset_0_0_0_3px_#111519]"
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#121519]">
                        <LockKeyhole className="h-5 w-5 text-[#bd7654]" strokeWidth={1.8} />
                      </div>
                    </motion.div>

                    <span className="absolute right-[7px] top-1/2 h-7 w-1.5 -translate-y-1/2 rounded-full bg-[#bd7654]" />
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-center gap-2 sm:justify-start">
                    <LockKeyhole className="h-3.5 w-3.5 text-[#bd7654]" aria-hidden="true" />
                    <p className="text-[10px] font-semibold uppercase tracking-[.22em] text-[#bd987f]">
                      Official release status
                    </p>
                  </div>

                  <h3 className="mt-2 text-xl font-bold tracking-tight text-white sm:text-2xl">
                    Official problem statements are coming soon
                  </h3>

                  <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-white/55 sm:mx-0">
                    You can work through the sample cases while you wait for the competition briefs.
                  </p>

                  <button
                    type="button"
                    onClick={() => setReleaseIntroComplete(true)}
                    className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/[.06] px-4 py-2 text-xs font-semibold text-white transition-colors hover:border-white/40 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                  >
                    Browse practice cases
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="practice-vault"
                initial={reduce ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: reduce ? 0 : 0.32, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-[.3em] text-white/40">
                    {officialLive ? "Round 1 competition briefs" : "Round 1 preparation"}
                  </p>

                  <h3 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    {officialLive ? "Choose a problem statement" : "Practice cases"}
                  </h3>

                  <p className="mt-2 text-sm text-white/45">
                    {officialLive
                      ? "Open a brief to read the full problem statement."
                      : "Open a sample case to practise preparing a pitch deck."}
                  </p>
                </div>

                {!officialLive && (
                  <div className="mx-auto mt-6 flex max-w-4xl items-start gap-3 rounded-xl border border-[#bd7654]/35 bg-[#bd7654]/[.07] px-4 py-3 text-left">
                    <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-[#bd987f]" aria-hidden="true" />
                    <p className="text-xs leading-5 text-white/65">
                      <span className="font-semibold text-[#e0b69c]">Official briefs are not released yet.</span>{" "}
                      Use these sample cases to prepare for Round 1.
                    </p>
                  </div>
                )}

                {/* FLOATING PROBLEM CARDS */}

          <AnimatePresence>
            {folderOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{
                  duration: reduce ? 0 : 0.35,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="overflow-hidden"
              >
                <div className="mx-auto mt-10 grid max-w-5xl gap-4 md:grid-cols-3">
                  {cases.map((problem, index) => (
                    <motion.button
                      key={problem.code}
                      type="button"
                      initial={{
                        opacity: 0,
                        y: 45,
                        scale: 0.88,
                        rotate: index % 2 === 0 ? -5 : 5,
                      }}
                      animate={{
                        opacity: 1,
                        y: 0,
                        scale: 1,
                        rotate: 0,
                      }}
                      exit={{
                        opacity: 0,
                        y: 35,
                        scale: 0.9,
                      }}
                      transition={{
                        duration: reduce ? 0 : 0.45,
                        delay: reduce ? 0 : index * 0.09,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      whileHover={
                        reduce ? undefined : { y: -7, scale: 1.025 }
                      }
                      whileTap={{ scale: 0.98 }}
                      onClick={() => openCase(problem)}
                      className="group flex min-h-[205px] flex-col rounded-2xl border border-white/20 bg-[#171717] p-5 text-left shadow-xl transition-colors hover:border-white/60 hover:bg-[#222222] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-semibold tracking-[.2em] text-white/40">
                          CASE {problem.number}
                        </span>

                        <span className="text-[10px] text-white/35">
                          ↗
                        </span>
                      </div>

                      <p className="mt-5 text-[10px] font-semibold uppercase tracking-wider text-white/45">
                        {problem.track}
                      </p>

                      <h4 className="mt-2 text-lg font-bold leading-snug text-white">
                        {problem.title}
                      </h4>

                      <p className="mt-3 line-clamp-2 text-xs leading-5 text-white/50">
                        {problem.brief}
                      </p>

                      <div className="mt-auto flex items-center justify-between border-t border-white/10 pt-4">
                        <span className="text-[10px] uppercase tracking-wider text-white/40">
                          Open challenge
                        </span>

                        <span className="text-sm text-white/70 transition-transform group-hover:translate-x-1">
                          →
                        </span>
                      </div>
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* FOLDER GRAPHIC */}

          <div className="mt-8 flex flex-col items-center">
            <button
              type="button"
              onClick={() => setFolderOpen(true)}
              aria-expanded={folderOpen}
              aria-label={officialLive ? "Open official problem statements" : "Open practice problem statement folder"}
              className="group relative flex flex-col items-center rounded-xl p-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <div className="relative h-[118px] w-[210px]">
                {/* Folder back */}
                <div className="absolute bottom-0 h-[94px] w-full rounded-xl border border-[#45494d] bg-[#25282d] shadow-2xl" />

                {/* Folder tab */}
                <div className="absolute left-0 top-[12px] h-[25px] w-[83px] rounded-t-xl border border-b-0 border-[#555a61] bg-[#34383e]" />

                {/* Strategy dossier cover */}
                <div className="absolute bottom-0 z-10 h-[81px] w-full overflow-hidden rounded-xl border border-[#45494d] bg-[#17191d] shadow-xl">
                  <div className="absolute inset-x-3 top-2 flex items-center justify-between">
                    <span className="font-mono text-[5px] font-semibold tracking-[.13em] text-white/55">
                      E-CELL / MIT MANIPAL
                    </span>
                    <span className="font-mono text-[5px] tracking-wider text-white/45">
                      MES 2027
                    </span>
                  </div>

                  <div className="absolute left-3 top-[28px]">
                    <p className="text-[27px] font-black leading-none tracking-[-.08em] text-[#f1f1ef]">
                      CASE
                    </p>
                    <p className="mt-1 font-mono text-[6px] tracking-[.17em] text-white/50">
                      STUDY SERIES
                    </p>
                  </div>

                  {/* Overlapping case documents */}
                  <div aria-hidden="true" className="absolute right-3 top-[25px] h-[47px] w-[59px]">
                    <div className="absolute left-[14px] top-[3px] h-[42px] w-[35px] rotate-[12deg] rounded-sm border border-[#62666c] bg-[#3a3d42]" />
                    <div className="absolute left-[7px] top-[1px] h-[42px] w-[35px] -rotate-[10deg] rounded-sm border border-[#62666c] bg-[#292c31]" />

                    <div className="absolute right-[2px] top-[2px] h-[42px] w-[36px] overflow-hidden rounded-[3px] bg-[#e2e0da] shadow-md">
                      <div className="h-[4px] bg-[#bd7654]" />
                      <div className="px-1 pt-1">
                        <span className="block text-[4px] font-bold tracking-wider text-[#55565a]">
                          STRATEGY FILE
                        </span>
                        <span className="mt-0.5 block text-[20px] font-black leading-none tracking-[-.08em] text-[#202226]">
                          01
                        </span>
                        <span className="mt-0.5 block text-[4px] font-semibold tracking-wider text-[#77787a]">
                          CONFIDENTIAL
                        </span>
                      </div>
                      <span className="absolute bottom-[3px] right-[3px] h-[6px] w-[6px] rounded-full bg-[#bd7654]" />
                    </div>
                  </div>

                  <div className="absolute bottom-[7px] left-3 right-3 h-px bg-white/10" />
                </div>

                {/* Existing folder flap interaction preserved */}
                <motion.div
                  className="absolute left-0 top-[12px] z-20 h-[18px] w-full origin-top rounded-t-lg border border-[#555a61] bg-[#30343a]/95"
                  animate={{
                    rotateX: folderOpen ? 38 : 0,
                    y: folderOpen ? -5 : 0,
                  }}
                  transition={{
                    duration: reduce ? 0 : 0.45,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  style={{ transformPerspective: 700 }}
                />
              </div>

              <span className="mt-4 text-xs font-semibold uppercase tracking-[.2em] text-white/70 transition-colors group-hover:text-white">
                {folderOpen
                  ? "Folder opened"
                  : officialLive
                    ? "Official problem statements"
                    : "Practice problem statements"}
              </span>

              <span className="mt-1 text-[10px] text-white/40">
                {cases.length} {cases.length === 1 ? "case" : "cases"} available
              </span>
            </button>

            <p className="mt-3 text-center text-[10px] text-white/30">
              {folderOpen
                ? "Select any floating card to inspect the challenge."
                : officialLive
                  ? "Hover or tap to explore official briefs."
                  : "Hover or tap the folder to explore sample cases."}
            </p>
          </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* INDIVIDUAL PROBLEM SPOTLIGHT
          Kept outside the folder container so it cannot be clipped. */}

      <AnimatePresence>
        {activeCase && (
          <motion.div
            key={activeCase.code}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.2 }}
            onClick={closeCase}
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/85 p-4 backdrop-blur-md sm:p-8"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="problem-spotlight-title"
              initial={reduce ? false : { opacity: 0, y: 35, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.97 }}
              transition={{
                duration: reduce ? 0 : 0.35,
                ease: [0.16, 1, 0.3, 1],
              }}
              onClick={(event) => event.stopPropagation()}
              className="my-auto w-full max-w-4xl overflow-hidden rounded-3xl border border-white/20 bg-[#101010] shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-5 sm:px-8">
                <button
                  type="button"
                  onClick={closeCase}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-white/60 transition hover:text-white"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to challenges
                </button>

                <span className="font-mono text-[10px] tracking-[.2em] text-white/40">
                  CASE {activeCase.number}
                </span>
              </div>

              <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[1fr_240px]">

                {/* PROBLEM DETAILS */}

                <div>
                  <div className="flex flex-wrap gap-2">
                    {activeCase.track && (
                      <span className="rounded-full border border-white/20 px-3 py-1.5 text-[10px] font-medium text-white/70">
                        {activeCase.track}
                      </span>
                    )}

                    {activeCase.companyName?.trim() && (
                      <span className="rounded-full border border-white/20 px-3 py-1.5 text-[10px] font-medium text-white/70">
                        {activeCase.companyName}
                      </span>
                    )}
                  </div>

                  <h2
                    id="problem-spotlight-title"
                    className="mt-7 max-w-2xl text-3xl font-black leading-tight tracking-[-.055em] text-white sm:text-5xl"
                  >
                    {activeCase.title}
                  </h2>

                  <div className="mt-8">
                    <p className="text-[10px] font-semibold uppercase tracking-[.22em] text-white/40">
                      The challenge
                    </p>

                    <p className="mt-3 text-sm leading-7 text-white/70">
                      {activeCase.brief || "No additional brief provided."}
                    </p>
                  </div>

                  {activeCase.deliverable?.trim() && (
                    <div className="mt-8 border-t border-white/10 pt-6">
                      <p className="text-[10px] font-semibold uppercase tracking-[.22em] text-white/40">
                        Expected deliverables
                      </p>

                      <p className="mt-3 text-sm leading-7 text-white/70">
                        {activeCase.deliverable}
                      </p>
                    </div>
                  )}

                  {activeCase.metric?.trim() && (
                    <div className="mt-6">
                      <span className="inline-flex rounded-lg bg-white/[.07] px-3 py-2 text-xs text-white/70">
                        {activeCase.metric}
                      </span>
                    </div>
                  )}

                  {activeCase.attachmentUrl && (
                    <a
                      href={activeCase.attachmentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-6 inline-flex items-center gap-2 rounded-lg border border-white/25 px-4 py-2.5 text-xs font-semibold text-white/80 transition hover:bg-white/10"
                    >
                      <FileText className="h-4 w-4" />
                      View case PDF
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  {onSelectCase && (
                    <div className="mt-6">
                      <button
                        type="button"
                        onClick={() => onSelectCase(activeCase.code)}
                        className="rounded-full border border-white/30 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-white hover:text-black"
                      >
                        {selectedCode === activeCase.code
                          ? "Selected for submission"
                          : "Select for submission"}
                      </button>
                    </div>
                  )}
                </div>

                {/* 60-SECOND MOCK PITCH */}

                <div className="flex flex-col items-center justify-center rounded-2xl border border-white/15 bg-white/[.035] p-6">
                  <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.2em] text-white/45">
                    <Timer className="h-4 w-4" />
                    Mock pitch
                  </div>

                  <div
                    className="mt-7 flex h-40 w-40 items-center justify-center rounded-full p-[5px]"
                    style={{
                      background: `conic-gradient(#ffffff ${(secondsLeft / 60) * 360}deg, #353535 0deg)`,
                    }}
                  >
                    <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-[#101010]">
                      <span className="font-mono text-4xl font-bold tracking-tight tabular-nums text-white">
                        {formattedTime}
                      </span>

                      <span className="mt-1 text-[9px] uppercase tracking-[.2em] text-white/40">
                        {secondsLeft === 0
                          ? "Time up"
                          : isRunning
                            ? "Pitch running"
                            : "Ready"}
                      </span>
                    </div>
                  </div>

                  <p className="mt-6 text-center text-xs leading-5 text-white/45">
                    Deliver your solution in 60 seconds. Make every second count.
                  </p>

                  <button
                    type="button"
                    disabled={secondsLeft === 0}
                    onClick={() =>
                      setRunningCode(
                        isRunning ? null : activeCase.code,
                      )
                    }
                    className="mt-7 flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-xs font-bold text-black transition hover:bg-white/85 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    {isRunning ? "Pause pitch" : "Start pitch"}
                  </button>

                  <button
                    type="button"
                    onClick={resetTimer}
                    className="mt-3 flex items-center justify-center gap-2 py-2 text-xs font-medium text-white/55 transition hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset timer
                  </button>
                </div>
              </div>

              <div className="border-t border-white/10 px-5 py-4 text-center sm:px-8">
                <p className="text-[10px] uppercase tracking-[.18em] text-white/30">
                  Business Mandate · MES 2027 · E-Cell MIT Manipal
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

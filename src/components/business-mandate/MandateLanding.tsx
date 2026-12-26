"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { REGISTRATION_DEADLINE, REGISTRATION_DEADLINE_LABEL } from "@/lib/business-mandate/registration";
import {
  ROUND_ONE_DEADLINE,
  ROUND_ONE_DEADLINE_LABEL,
  ROUND_ONE_RESULTS_DATE,
  ROUND_ONE_RESULTS_DATE_LABEL,
} from "@/lib/business-mandate/round-one";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import MesCountUp from "@/components/mes/MesCountUp";
import MesLetterReel from "@/components/mes/MesLetterReel";
import { mesReelFrames } from "@/data/mesEvents";
import type { ProblemStatement } from "@/data/businessMandateCases";
import styles from "./mandate.module.css";
import ProblemStatementsShowcase from "./ProblemStatementsShowcase";

const reelFrames = [0, 3, 6, 9].map((index) => mesReelFrames[index]);

const EASE = [0.16, 1, 0.3, 1] as const;
const rounds = [
  {
    number: "01",
    title: "PITCH DECK",
    mode: "ONLINE / BEFORE EVENT DAY",
    description:
      "Choose a problem statement and submit a pitch deck explaining the problem and your proposed solution.",
    date: "15 JANUARY 2027",
    venue: "Submit online",
  },
  {
    number: "02",
    title: "MOTION ROUND",
    mode: "OFFLINE / 3 FEBRUARY 2027",
    description:
      "Shortlisted teams take part in a MUN-style debate. Present your views, respond to other participants and defend your position.",
    date: "3 FEBRUARY 2027",
    venue: "MIT Manipal · approximately two hours",
  },
  {
    number: "03",
    title: "FINAL PRESENTATION",
    mode: "OFFLINE / 3 FEBRUARY 2027",
    description:
      "Top teams present their solutions to the judges and answer how their ideas would work in practice.",
    date: "3 FEBRUARY 2027",
    venue: "MIT Manipal · approximately two hours",
  },
] as const;

const milestones = [
  {
    date: "15 DEC 2026",
    title: "Registrations open",
    iso: "2026-12-15T00:00:00+05:30",
    detail: "The window opens for college student teams of three or four.",
  },
  {
    date: "30 DEC 2026",
    title: "Registrations close",
    iso: REGISTRATION_DEADLINE,
    detail: `Register your team by ${REGISTRATION_DEADLINE_LABEL}.`,
  },
  {
    date: "15 JAN 2027",
    title: "Pitch deck submissions close",
    iso: ROUND_ONE_DEADLINE,
    detail:
      `Round 1 is online. Submit your pitch deck by ${ROUND_ONE_DEADLINE_LABEL}.`,
  },
  {
    date: ROUND_ONE_RESULTS_DATE_LABEL.toUpperCase(),
    title: "Round 1 results",
    iso: ROUND_ONE_RESULTS_DATE,
    detail:
      "Teams can check whether they have qualified for the offline rounds on their dashboard.",
  },
  {
    date: "03 FEB 2027",
    title: "Offline rounds 2 & 3",
    iso: "2027-02-03T00:00:00+05:30",
    detail:
      "The Motion Round and Final Presentation take place at Manipal Institute of Technology, Manipal.",
  },
] as const;

function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 34 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: reduce ? 0 : 0.8,
        delay: reduce ? 0 : delay,
        ease: EASE,
      }}
    >
      {children}
    </motion.div>
  );
}

function Countdown() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const next =
    now === null ? 0 : milestones.findIndex(({ iso }) => Date.parse(iso) > now);
  const target = milestones[next];
  const targetTime = target ? Date.parse(target.iso) : 0;
  const lastDate = Date.parse(milestones[milestones.length - 1].iso);
  const eventDay =
    now !== null && now >= lastDate && now < lastDate + 86_400_000;
  const remaining =
    now === null ? 0 : Math.max(0, Math.ceil((targetTime - now) / 1000));
  const start =
    next > 0
      ? Date.parse(milestones[next - 1].iso)
      : targetTime - 7 * 86_400_000;
  const progress =
    now === null || !target
      ? 0
      : Math.min(
          100,
          Math.max(0, ((now - start) / (targetTime - start)) * 100),
        );

  return (
    <section
      data-mandate-box
      aria-label="Competition countdown"
      className={`${styles.sectionBox} w-full p-5 shadow-2xl sm:p-7`}
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-5">
          <div>
            <p className="text-xs font-medium text-white/55">
              {target ? "Next on the calendar" : "Business Mandate 2027"}
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight">
              {target?.title ??
                (eventDay
                  ? "Offline rounds today"
                  : "The competition has ended")}
            </h2>
            <p className="mt-1 text-sm text-white/65">
              {target?.date ?? (eventDay ? "MIT Manipal" : "")}
            </p>
          </div>
          {target && (
            <div className="grid w-full grid-cols-4 gap-2">
              {[
                ["Days", Math.floor(remaining / 86400)],
                ["Hours", Math.floor(remaining / 3600) % 24],
                ["Minutes", Math.floor(remaining / 60) % 60],
                ["Seconds", remaining % 60],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="min-w-0 rounded-lg bg-white/[.06] px-1 py-3 text-center"
                >
                  <span className="block text-2xl font-bold tabular-nums">
                    {now === null ? "–" : String(value).padStart(2, "0")}
                  </span>
                  <span className="text-xs text-white/65">{label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        {target && (
          <>
            <div
              role="progressbar"
              aria-label="Time elapsed toward the next milestone"
              aria-valuenow={Math.round(progress)}
              className="mt-6 h-2 overflow-hidden rounded-full bg-white/15"
            >
              <div
                className="h-full rounded-full bg-white motion-safe:transition-[width] motion-safe:duration-700"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-white/60">
              <p>Time until the next milestone (IST).</p>
              <a
                className="text-white underline underline-offset-4"
                href="#timeline"
              >
                Full schedule
              </a>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function Rounds() {
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  const round = rounds[active];
  return (
    <section
      id="rounds"
      data-mandate-box
      className="scroll-mt-24 mx-auto max-w-7xl px-6 py-16 md:px-12 xl:px-20"
    >
      <Reveal>
        <p className="text-xs font-semibold uppercase tracking-[.3em] text-white/40">
          Competition format
        </p>
        <div className="mt-8 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <h2 className="text-[clamp(3.1rem,7vw,7rem)] font-black leading-[.9] tracking-[-.08em]">
            The three rounds
          </h2>
          <p className="max-w-xs text-sm leading-7 text-white/55">
            Round 1 is online. Shortlisted teams compete in person in Rounds 2
            and 3.
          </p>
        </div>
      </Reveal>
      <div className="mt-14 grid gap-5 lg:grid-cols-[.88fr_1.12fr]">
        <div
          role="tablist"
          aria-label="Competition rounds"
          className="grid gap-3"
        >
          {rounds.map((item, index) => (
            <motion.button
              type="button"
              role="tab"
              aria-selected={active === index}
              aria-controls="round-panel"
              id={`round-tab-${index}`}
              key={item.number}
              onClick={() => setActive(index)}
              whileHover={reduce ? undefined : { x: 5 }}
              whileTap={reduce ? undefined : { scale: 0.99 }}
              className={`group flex w-full items-center gap-5 rounded-2xl border px-5 py-6 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${active === index ? "border-white bg-white text-black" : "border-white/15 bg-white/[.035] text-white hover:border-white/45"}`}
            >
              <span
                className={`text-3xl font-black tracking-[-.08em] ${active === index ? "text-black/30" : "text-white/25"}`}
              >
                {item.number}
              </span>
              <span className="flex-1">
                <span
                  className={`block text-[10px] font-semibold tracking-[.16em] ${active === index ? "text-black/45" : "text-white/35"}`}
                >
                  {item.mode}
                </span>
                <strong className="mt-1 block text-lg tracking-[-.04em] sm:text-xl">
                  {item.title}
                </strong>
              </span>
            </motion.button>
          ))}
        </div>
        <div
          id="round-panel"
          role="tabpanel"
          aria-labelledby={`round-tab-${active}`}
          className="relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-2xl border border-white/20 bg-white/[.045] p-7 sm:p-10"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-5 -top-16 text-[16rem] font-black leading-none tracking-[-.1em] text-white/[.025]"
          >
            {round.number}
          </span>
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={reduce ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -12 }}
              transition={{ duration: reduce ? 0 : 0.35, ease: EASE }}
              className="relative"
            >
              <p className="text-xs font-semibold tracking-[.2em] text-white/40">
                ROUND {round.number} / 03
              </p>
              <h3 className="mt-7 text-4xl font-black leading-[.95] tracking-[-.06em] sm:text-5xl">
                {round.title}
              </h3>
              <p className="mt-6 max-w-xl text-sm leading-7 text-white/60">
                {round.description}
              </p>
            </motion.div>
          </AnimatePresence>
          <div className="relative mt-12 grid gap-5 border-t border-white/20 pt-6 sm:grid-cols-2">
            <div>
              <p className="text-[10px] tracking-[.18em] text-white/35">WHEN</p>
              <p className="mt-2 text-sm font-semibold">{round.date}</p>
            </div>
            <div>
              <p className="text-[10px] tracking-[.18em] text-white/35">
                WHERE
              </p>
              <p className="mt-2 text-sm font-semibold">{round.venue}</p>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-6 text-sm text-white/45">
        Rounds 2 and 3 take place on campus with an approximately one-hour break
        between them.
      </p>
    </section>
  );
}

function Timeline() {
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  return (
    <section
      id="timeline"
      data-mandate-box
      className="scroll-mt-24 px-6 py-16 md:px-12 xl:px-20"
    >
      <div className="mx-auto max-w-7xl">
        <Reveal>
          <p className="text-xs font-semibold uppercase tracking-[.3em] text-white/40">
            December 2026 to February 2027
          </p>
          <div className="mt-8 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <h2 className="text-[clamp(3rem,6vw,6rem)] font-black leading-[.92] tracking-[-.07em]">
              Competition dates
            </h2>
            <p className="max-w-sm text-sm leading-7 text-white/55">
              Select a date for details.
            </p>
          </div>
        </Reveal>
        <div className="mt-14 grid gap-8 lg:grid-cols-[1.15fr_.85fr]">
          <div className="border-t border-white/20">
            {milestones.map((m, i) => (
              <button
                type="button"
                key={m.date}
                onClick={() => setActive(i)}
                aria-pressed={active === i}
                className={`grid w-full grid-cols-[28px_100px_1fr] items-center gap-3 border-b border-white/20 py-5 text-left text-xs transition-colors hover:bg-white/[.04] sm:grid-cols-[35px_155px_1fr] sm:text-sm ${active === i ? "text-white" : "text-white/45"}`}
              >
                <span className="text-white/25">0{i + 1}</span>
                <strong className="font-semibold">{m.date}</strong>
                <span>{m.title}</span>
              </button>
            ))}
          </div>
          <div className="relative min-h-[270px] overflow-hidden rounded-2xl border border-white/15 bg-white/[.04] p-7 sm:p-9">
            <div
              className="absolute right-8 top-4 text-8xl font-black text-white/[.035]"
              aria-hidden="true"
            >
              0{active + 1}
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={reduce ? false : { opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: reduce ? 0 : 0.32, ease: EASE }}
                className="relative"
              >
                <p className="text-[10px] font-semibold tracking-[.2em] text-white/40">
                  MILESTONE 0{active + 1} / 05
                </p>
                <h3 className="mt-8 text-3xl font-bold tracking-[-.05em]">
                  {milestones[active].title}
                </h3>
                <p className="mt-2 text-sm font-semibold text-white/70">
                  {milestones[active].date}
                </p>
                <p className="mt-5 max-w-sm text-sm leading-7 text-white/50">
                  {milestones[active].detail}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

function LandingProblemStatements() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    attempt: number;
    statements: ProblemStatement[] | null;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/business-mandate/problem-statements", { signal: controller.signal });
        if (!response.ok) throw new Error("Could not load problem statements.");
        const statements: ProblemStatement[] = await response.json();
        if (!controller.signal.aborted) setResult({ attempt, statements });
      } catch {
        if (!controller.signal.aborted) setResult({ attempt, statements: null });
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt]);

  const loadState = result?.attempt !== attempt ? "loading" : result.statements ? "ready" : "error";
  const statements = result?.statements ?? [];
  return (
      <section
        id="problem-statements"
        data-mandate-box
        className="mx-auto max-w-7xl scroll-mt-24 px-6 py-16 md:px-12 xl:px-20"
      >
        <Reveal>
          <p className="text-xs font-semibold uppercase tracking-[.3em] text-white/40">
            {loadState !== "ready"
              ? "Round 1 briefs"
              : statements.length > 0
                ? `Round 1 official briefs · ${statements.length} ${statements.length === 1 ? "case" : "cases"} live`
              : "Round 1 briefs coming soon"}
          </p>
          <div className="mt-8 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <h2 className="text-[clamp(2.5rem,5.5vw,5.2rem)] font-black leading-[.92] tracking-[-.07em]">
              Problem statements
            </h2>
            <p className="max-w-sm text-sm leading-7 text-white/55">
              {statements.length > 0
                ? "Review the official Round 1 problem statements and submit your pitch deck from the team dashboard."
                : loadState === "ready"
                  ? "Official partner problem statements will be uploaded shortly. Preview the sample warm-up cases below in the meantime."
                  : null}
            </p>
          </div>
        </Reveal>
        {loadState === "loading" && (
          <p role="status" className="mt-6 text-sm text-white/65">Loading problem statements…</p>
        )}
        {loadState === "error" && (
          <div className="mt-6 text-sm text-white/75">
            <p role="status">Could not load the official problem statements.</p>
            <button type="button" className="mt-2 underline" onClick={() => setAttempt((current) => current + 1)}>
              Try again
            </button>
          </div>
        )}
        {loadState === "ready" && <ProblemStatementsShowcase officialStatements={statements} />}
      </section>
  );
}

export default function MandateLanding() {
  const heroRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.9], [1, 0.25]);
  const enter = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: reduce ? 0 : 0.9,
      delay: reduce ? 0 : delay,
      ease: EASE,
    },
  });
  return (
    <main className={styles.landing}>
      <section
        ref={heroRef}
        className={`${styles.heroSection} relative isolate flex min-h-[calc(100svh-5rem)] items-center overflow-hidden px-6 py-10 sm:min-h-[calc(100svh-6rem)] md:px-12 xl:px-20`}
      >
        <div className="mx-auto grid w-full max-w-7xl items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(305px,360px)] xl:gap-16">
          <motion.div
            style={reduce ? undefined : { y: heroY, opacity: heroOpacity }}
            className="min-w-0"
          >
            <motion.p
              {...enter(0.12)}
              className="mb-9 text-xs font-semibold uppercase tracking-[.28em] text-white/55"
            >
              MIT MANIPAL · MES 2027 · INTER-COLLEGE COMPETITION
            </motion.p>
            <h1 className="sr-only">Business Mandate</h1>
            <div
              aria-hidden="true"
              className="max-w-6xl text-[clamp(3.4rem,10vw,9rem)] lg:text-[clamp(5rem,8vw,8.5rem)] font-black leading-[.81] tracking-[-.095em]"
            >
              <motion.span {...enter(0.25)} className="block">
                BUSINESS
              </motion.span>
              <motion.div {...enter(0.39)} className="block">
                <span className={styles.reelFallback}>MANDATE</span>
                <div className={styles.reelMotion}>
                  <MesLetterReel
                    className={styles.reel}
                    frames={reelFrames}
                    text="MANDATE"
                  />
                </div>
              </motion.div>
            </div>
            <motion.div
              {...enter(0.55)}
              className="mt-10 grid gap-8 border-t border-white/25 pt-7 "
            >
              <div>
                <p className="max-w-xl text-base leading-7 text-white/75">
                  Solve a business case, defend your reasoning and pitch your
                  solution to a panel of judges at MES 2027.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/business-mandate/register"
                  className="rounded-full bg-white px-7 py-3 text-sm font-semibold text-black transition hover:-translate-y-1 hover:bg-white/85"
                >
                  Register your team
                </Link>
                <a
                  href="#about"
                  className="rounded-full border border-white/35 px-7 py-3 text-sm font-medium transition hover:-translate-y-1 hover:bg-white/10"
                >
                  Explore event
                </a>
              </div>
            </motion.div>
          </motion.div>
          <motion.div
            {...enter(0.45)}
            className="w-full max-w-md lg:justify-self-end"
          >
            <Countdown />
          </motion.div>
        </div>
      </section>
      <section
        id="about"
        data-mandate-box
        className="scroll-mt-24 mx-auto grid max-w-7xl items-start gap-10 px-6 py-16 md:grid-cols-[.75fr_1.25fr] md:px-12 xl:px-20"
      >
        <Reveal className="rounded-2xl border border-white/10 bg-white/[.045] p-6 md:p-8">
          <p className="text-sm text-white/65">Prize pool</p>
          <p className="mt-2 text-5xl font-bold tracking-tight lg:text-6xl">
            ₹<MesCountUp to={45000} duration={1.8} />
          </p>
          <dl className="mt-7 grid gap-4 border-t border-white/10 pt-5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-white/60">Team size</dt>
              <dd>3–4 students</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-white/60">First round</dt>
              <dd>Online pitch deck</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-white/60">Final rounds</dt>
              <dd>MIT Manipal</dd>
            </div>
          </dl>
        </Reveal>
        <Reveal delay={0.1}>
          <h2 className="text-[clamp(2.3rem,4.2vw,4.6rem)] font-black leading-[.94] tracking-[-.07em]">
            About the competition
          </h2>
          <p className="mt-8 max-w-2xl text-base leading-8 text-white/60">
            Business Mandate is an inter-college competition built around
            business problems set by partner companies. Teams submit a pitch
            deck in Round 1. Shortlisted teams debate their proposals and
            pitch to a panel of judges at MIT Manipal.
          </p>
          <div className="mt-9 grid gap-6 border-t border-white/15 pt-6 sm:grid-cols-3">
            {[
              [
                "01",
                "CRITICAL THINKING",
                "Identify the cause of a business problem.",
              ],
              ["02", "TEAMWORK", "Research the case and build a proposal together."],
              ["03", "COMMUNICATION", "Present and defend your solutions."],
            ].map(([number, title, copy]) => (
              <motion.div
                key={number}
                whileHover={reduce ? undefined : { y: -6 }}
                className="rounded-xl p-3 -m-3 transition-colors hover:bg-white/[.04]"
              >
                <span className="text-xs text-white/35">{number}</span>
                <h3 className="mt-3 text-sm font-bold tracking-wide">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-white/50">{copy}</p>
              </motion.div>
            ))}
          </div>
        </Reveal>
      </section>
      <Rounds />
      <LandingProblemStatements />
      <Timeline />
      <section
        data-mandate-box
        className="mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-2 md:px-12 xl:px-20"
      >
        <Reveal>
          <p className="text-xs font-semibold uppercase tracking-[.3em] text-white/40">
            Eligibility
          </p>
          <h2 className="mt-8 text-[clamp(3rem,6vw,6rem)] font-black leading-[.92] tracking-[-.07em]">
            Who can enter?
          </h2>
        </Reveal>
        <Reveal delay={0.12} className="self-end">
          <p className="max-w-lg text-lg leading-8 text-white/65">
            Open to college student teams of{" "}
            <strong className="text-white">3–4 members</strong>. Round 1 is
            online; rounds 2 and 3 take place at MIT Manipal on 3 February 2027.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/business-mandate/register"
              className="rounded-full bg-white px-7 py-3 text-sm font-semibold text-black transition hover:-translate-y-1 hover:bg-white/85"
            >
              Register team
            </Link>
            <Link
              href="/business-mandate/login"
              className="rounded-full border border-white/30 px-7 py-3 text-sm transition hover:-translate-y-1 hover:bg-white/10"
            >
              Team login
            </Link>
          </div>
          <p className="mt-4 text-xs text-white/40">
            Registrations: 15–30 December 2026 · Organized by E-Cell MIT Manipal
          </p>
        </Reveal>
      </section>
    </main>
  );
}

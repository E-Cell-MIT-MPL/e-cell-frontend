"use client";

import { useSyncExternalStore } from "react";
import { useCountdown } from "@/hooks/use-countdown";
import { MES_DATES, MES_COUNTDOWN_TARGET } from "@/data/mesSchedule";

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

function Timer() {
  const time = useCountdown(MES_COUNTDOWN_TARGET);

  if (time.total <= 0) {
    return <p className="text-white/60">MES 2027 has started.</p>;
  }

  const units = [
    { label: "Days", value: time.days },
    { label: "Hours", value: time.hr },
    { label: "Minutes", value: time.min },
    { label: "Seconds", value: time.sec },
  ];

  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-4">
      {units.map(({ label, value }) => (
        <div
          key={label}
          className="rounded-2xl border border-white/15 bg-white/5 px-2 py-4 text-center sm:px-5"
        >
          <div className="font-mono text-2xl font-semibold tabular-nums text-white sm:text-5xl">
            {String(value).padStart(2, "0")}
          </div>
          <div className="mt-2 text-xs text-white/50">
            {label}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function MesCountdown() {
  const mounted = useSyncExternalStore(
    subscribe,
    clientSnapshot,
    serverSnapshot,
  );

  return (
    <section className="mx-auto max-w-3xl px-4 py-16 text-center text-white sm:px-8">
      <p className="text-xs uppercase tracking-[0.35em] text-white/45">
        Save the date
      </p>

      <h2 className="mt-4 text-3xl font-bold sm:text-5xl">
        MES 2027
      </h2>

      <p className="mt-3 text-lg text-white/70">
        {MES_DATES}
      </p>

      <div className="mt-8">
        <p className="mb-4 text-sm text-white/50">
          Countdown to MES
        </p>

        {mounted ? (
          <Timer />
        ) : (
          <p className="text-white/50">Loading countdown…</p>
        )}
      </div>
    </section>
  );
}
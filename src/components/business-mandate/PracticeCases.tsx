import type { ReactNode } from "react";

type PracticeCase = {
  number: string;
  track: string;
  metric: string;
  title: string;
  brief: string;
  deliverable: string;
  graphic: ReactNode;
};

const samples: PracticeCase[] = [
  {
    number: "01",
    track: "D2C & Quick Commerce",
    metric: "Focus: Contribution margin",
    title: "Fix dark-store economics in Tier-2 towns",
    brief:
      "A 15-minute delivery platform sees strong order volume in metros, but new university-town dark stores lose money on small basket sizes, high rider idle time, and perishable spoilage.",
    deliverable:
      "Design a localized SKU mix, dispatch batching rule, and pricing model that turns store-level contribution margin positive within two quarters.",
    graphic: (
      <svg
        viewBox="0 0 220 76"
        fill="none"
        aria-hidden="true"
        className="h-16 w-full text-white/60 transition-colors duration-300 group-hover:text-white/90"
      >
        <path
          d="M12 58 H208"
          stroke="currentColor"
          strokeOpacity="0.2"
          strokeDasharray="3 4"
        />
        <path
          d="M18 52 C52 54, 72 62, 104 44 C132 28, 162 20, 202 14"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <circle cx="104" cy="44" r="3.5" fill="currentColor" fillOpacity="0.35" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="154" cy="24" r="3.5" fill="currentColor" fillOpacity="0.35" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="202" cy="14" r="4" fill="currentColor" />
        <rect x="18" y="16" width="38" height="16" rx="4" stroke="currentColor" strokeOpacity="0.28" />
        <path d="M26 24 H48" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    number: "02",
    track: "Consumer FinTech",
    metric: "Focus: 12-month ARPU",
    title: "Convert zero-fee student accounts to revenue",
    brief:
      "A digital banking app acquires thousands of college users with UPI rewards, yet 78% go dormant after graduation before adopting higher-margin credit, savings, or wealth products.",
    deliverable:
      "Propose an activation funnel, starter credit-underwriting hook, and campus partner loop that lifts graduate retention without adding friction.",
    graphic: (
      <svg
        viewBox="0 0 220 76"
        fill="none"
        aria-hidden="true"
        className="h-16 w-full text-white/60 transition-colors duration-300 group-hover:text-white/90"
      >
        <rect x="16" y="14" width="44" height="48" rx="6" stroke="currentColor" strokeOpacity="0.32" />
        <rect x="88" y="22" width="44" height="40" rx="6" stroke="currentColor" strokeOpacity="0.52" />
        <rect x="160" y="10" width="44" height="52" rx="6" stroke="currentColor" strokeOpacity="0.88" fill="currentColor" fillOpacity="0.06" />
        <path
          d="M60 38 H88 M132 42 H160"
          stroke="currentColor"
          strokeOpacity="0.4"
          strokeDasharray="3 3"
        />
        <path
          d="M28 46 V32 M38 46 V26 M48 46 V36"
          stroke="currentColor"
          strokeOpacity="0.4"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M172 48 L180 38 L188 42 L196 24"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    number: "03",
    track: "Clean Mobility & B2B",
    metric: "Focus: Utilization & payback",
    title: "Scale EV charging across commercial parks",
    brief:
      "An EV infrastructure startup wants to install fast chargers in multi-tenant office hubs, but landlords resist upfront grid upgrades, uneven daytime load, and rigid lease splits.",
    deliverable:
      "Structure a capital-light B2B revenue-share model, time-of-day load pricing, and rollout playbook for the first 25 commercial sites.",
    graphic: (
      <svg
        viewBox="0 0 220 76"
        fill="none"
        aria-hidden="true"
        className="h-16 w-full text-white/60 transition-colors duration-300 group-hover:text-white/90"
      >
        <circle cx="42" cy="38" r="20" stroke="currentColor" strokeOpacity="0.28" />
        <circle cx="42" cy="38" r="11" stroke="currentColor" strokeOpacity="0.65" />
        <circle cx="42" cy="38" r="3" fill="currentColor" />
        <path
          d="M62 38 H108 M108 38 L130 22 H194 M108 38 L130 54 H194"
          stroke="currentColor"
          strokeOpacity="0.45"
          strokeWidth="1.4"
        />
        <rect x="150" y="15" width="48" height="14" rx="7" stroke="currentColor" strokeOpacity="0.85" fill="currentColor" fillOpacity="0.08" />
        <rect x="150" y="47" width="48" height="14" rx="7" stroke="currentColor" strokeOpacity="0.45" />
      </svg>
    ),
  },
];

export default function PracticeCases() {
  return (
    <div className="mt-10 grid gap-5 lg:grid-cols-3">
      {samples.map(
        ({ number, track, metric, title, brief, deliverable, graphic }) => (
          <article
            key={number}
            className="group flex flex-col justify-between rounded-2xl border border-white/15 bg-white/[.035] p-6 transition-colors duration-300 hover:border-white/35 hover:bg-white/[.06]"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] font-semibold tracking-[.22em] text-white/45">
                  CASE {number}
                </span>
                <span className="rounded-full border border-white/15 bg-white/[.04] px-2.5 py-1 text-[10px] font-medium tracking-wide text-white/70">
                  {track}
                </span>
              </div>

              <div className="mt-5 rounded-xl border border-white/10 bg-black/25 px-3 py-2.5">
                {graphic}
              </div>

              <h3 className="mt-5 text-xl font-bold leading-snug tracking-tight text-white">
                {title}
              </h3>

              <p className="mt-3 text-sm leading-6 text-white/65">{brief}</p>
            </div>

            <div className="mt-6 border-t border-white/10 pt-4">
              <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-white/45">
                In your deck
              </p>
              <p className="mt-2 text-sm leading-6 text-white/80">
                {deliverable}
              </p>
              <p className="mt-4 text-xs font-medium text-white/50">{metric}</p>
            </div>
          </article>
        ),
      )}
    </div>
  );
}

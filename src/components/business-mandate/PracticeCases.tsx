import type { ReactNode } from "react";
import { ExternalLink, FileText } from "lucide-react";
import {
  defaultProblemStatements,
  type ProblemStatement,
} from "@/data/businessMandateCases";

const graphicsByNumber = new Map<string, ReactNode>([
  [
    "01",
    <svg
      key="01"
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
      <circle
        cx="104"
        cy="44"
        r="3.5"
        fill="currentColor"
        fillOpacity="0.35"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle
        cx="154"
        cy="24"
        r="3.5"
        fill="currentColor"
        fillOpacity="0.35"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle cx="202" cy="14" r="4" fill="currentColor" />
      <rect
        x="18"
        y="16"
        width="38"
        height="16"
        rx="4"
        stroke="currentColor"
        strokeOpacity="0.28"
      />
      <path
        d="M26 24 H48"
        stroke="currentColor"
        strokeOpacity="0.55"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>,
  ],
  [
    "02",
    <svg
      key="02"
      viewBox="0 0 220 76"
      fill="none"
      aria-hidden="true"
      className="h-16 w-full text-white/60 transition-colors duration-300 group-hover:text-white/90"
    >
      <rect
        x="16"
        y="14"
        width="44"
        height="48"
        rx="6"
        stroke="currentColor"
        strokeOpacity="0.32"
      />
      <rect
        x="88"
        y="22"
        width="44"
        height="40"
        rx="6"
        stroke="currentColor"
        strokeOpacity="0.52"
      />
      <rect
        x="160"
        y="10"
        width="44"
        height="52"
        rx="6"
        stroke="currentColor"
        strokeOpacity="0.88"
        fill="currentColor"
        fillOpacity="0.06"
      />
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
    </svg>,
  ],
  [
    "03",
    <svg
      key="03"
      viewBox="0 0 220 76"
      fill="none"
      aria-hidden="true"
      className="h-16 w-full text-white/60 transition-colors duration-300 group-hover:text-white/90"
    >
      <circle
        cx="42"
        cy="38"
        r="20"
        stroke="currentColor"
        strokeOpacity="0.28"
      />
      <circle
        cx="42"
        cy="38"
        r="11"
        stroke="currentColor"
        strokeOpacity="0.65"
      />
      <circle cx="42" cy="38" r="3" fill="currentColor" />
      <path
        d="M62 38 H108 M108 38 L130 22 H194 M108 38 L130 54 H194"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1.4"
      />
      <rect
        x="150"
        y="15"
        width="48"
        height="14"
        rx="7"
        stroke="currentColor"
        strokeOpacity="0.85"
        fill="currentColor"
        fillOpacity="0.08"
      />
      <rect
        x="150"
        y="47"
        width="48"
        height="14"
        rx="7"
        stroke="currentColor"
        strokeOpacity="0.45"
      />
    </svg>,
  ],
]);

const fallbackGraphic = (
  <svg
    viewBox="0 0 220 76"
    fill="none"
    aria-hidden="true"
    className="h-16 w-full text-white/60 transition-colors duration-300 group-hover:text-white/90"
  >
    <rect
      x="18"
      y="16"
      width="184"
      height="44"
      rx="10"
      stroke="currentColor"
      strokeOpacity="0.28"
    />
    <path
      d="M36 46 L76 34 L118 42 L156 26 L186 30"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="156" cy="26" r="3.5" fill="currentColor" />
  </svg>
);

export default function PracticeCases({
  cases = defaultProblemStatements,
  selectedCode,
  onSelectCase,
}: {
  cases?: ProblemStatement[];
  selectedCode?: string;
  onSelectCase?: (code: string) => void;
}) {
  const gridColsClass =
    cases.length === 1
      ? "max-w-2xl"
      : cases.length === 2 || cases.length === 4
        ? "md:grid-cols-2"
        : "lg:grid-cols-3";

  return (
    <div className={`mt-10 grid gap-5 ${gridColsClass}`}>
      {cases.map(
        ({
          code,
          number,
          track,
          metric,
          title,
          brief,
          deliverable,
          companyName,
          attachmentUrl,
        }) => {
          const isSelected = selectedCode === code;
          const hasBrief = Boolean(brief?.trim());
          const hasDeliverable = Boolean(deliverable?.trim());
          const hasMetric = Boolean(metric?.trim());
          const hasFooter =
            hasDeliverable ||
            hasMetric ||
            Boolean(attachmentUrl) ||
            Boolean(onSelectCase);

          return (
            <article
              key={code}
              className={`group flex flex-col justify-between rounded-2xl border p-6 transition-colors duration-300 ${
                isSelected
                  ? "border-white/50 bg-white/[.08]"
                  : "border-white/15 bg-white/[.035] hover:border-white/35 hover:bg-white/[.06]"
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold tracking-[.22em] text-white/45">
                    CASE {number}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {companyName?.trim() && (
                      <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white">
                        {companyName}
                      </span>
                    )}
                    {track?.trim() && (
                      <span className="rounded-full border border-white/15 bg-white/[.04] px-2.5 py-1 text-[10px] font-medium tracking-wide text-white/70">
                        {track}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 rounded-xl border border-white/10 bg-black/25 px-3 py-2.5">
                  {graphicsByNumber.get(number) ?? fallbackGraphic}
                </div>

                <h3 className="mt-5 text-xl font-bold leading-snug tracking-tight text-white">
                  {title}
                </h3>

                {hasBrief && (
                  <p className="mt-3 text-sm leading-6 text-white/65">{brief}</p>
                )}
              </div>

              {hasFooter && (
                <div className="mt-6 border-t border-white/10 pt-4">
                  {hasDeliverable && (
                    <>
                      <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-white/45">
                        In your deck
                      </p>
                      <p className="mt-2 text-sm leading-6 text-white/80">
                        {deliverable}
                      </p>
                    </>
                  )}
                  <div
                    className={`${hasDeliverable ? "mt-4" : ""} flex flex-wrap items-center justify-between gap-3`}
                  >
                    {hasMetric ? (
                      <p className="text-xs font-medium text-white/50">
                        {metric}
                      </p>
                    ) : (
                      <span />
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      {attachmentUrl && (
                        <a
                          href={attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3 py-1.5 text-xs font-medium text-white/85 transition hover:border-white/60 hover:bg-white/10"
                        >
                          <FileText
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Case PDF
                          <ExternalLink
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                        </a>
                      )}
                      {onSelectCase && (
                        <button
                          type="button"
                          onClick={() => onSelectCase(code)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                            isSelected
                              ? "border-white bg-white text-black"
                              : "border-white/25 text-white/85 hover:border-white/60 hover:bg-white/10"
                          }`}
                        >
                          {isSelected
                            ? "Selected for submission"
                            : "Select for submission"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </article>
          );
        },
      )}
    </div>
  );
}

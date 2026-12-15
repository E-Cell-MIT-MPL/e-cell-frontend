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

export default function RoundOneRules({ onBrowse, buttonClassName }: { onBrowse: () => void; buttonClassName: string }) {
  return (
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
                  className={`mt-5 ${buttonClassName}`}
                  onClick={onBrowse}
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
  );
}

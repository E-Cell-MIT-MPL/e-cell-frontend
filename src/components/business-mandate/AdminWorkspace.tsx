"use client";

import { useEffect, useState, type ReactNode } from "react";

const tabs = [
  ["reviews", "Reviews & Results"],
  ["statements", "Problem Statements"],
  ["updates", "Team Updates"],
] as const;

export type AdminTabId = (typeof tabs)[number][0];

export default function AdminWorkspace({
  initialTab = "reviews",
  reviewsContent,
  statementsContent,
  updatesContent,
  statementsCount,
  publishedCount,
  updatesCount,
}: {
  initialTab?: AdminTabId;
  reviewsContent: ReactNode;
  statementsContent: ReactNode;
  updatesContent: ReactNode;
  statementsCount: number;
  publishedCount: number;
  updatesCount: number;
}) {
  const [activeTab, setActiveTab] = useState<AdminTabId>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  return (
    <div className="mt-6">
      <nav
        aria-label="Organizer workspace sections"
        className="flex flex-wrap gap-2"
      >
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={activeTab === id}
            onClick={() => setActiveTab(id)}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition ${
              activeTab === id
                ? "border-white/40 bg-white/15 text-white"
                : "border-white/15 text-white/65 hover:border-white/35 hover:text-white"
            }`}
          >
            <span>{label}</span>
            {id === "statements" && (
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] text-white/90">
                {publishedCount}/{statementsCount}
              </span>
            )}
            {id === "updates" && updatesCount > 0 && (
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] text-white/90">
                {updatesCount}
              </span>
            )}
          </button>
        ))}
      </nav>

      {activeTab === "reviews" && reviewsContent}
      {activeTab === "statements" && statementsContent}
      {activeTab === "updates" && updatesContent}
    </div>
  );
}

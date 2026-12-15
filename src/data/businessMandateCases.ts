export type ProblemStatement = {
  code: string;
  number: string;
  track: string;
  metric: string;
  title: string;
  brief: string;
  deliverable: string;
  companyName?: string | null;
  attachmentPath?: string | null;
  attachmentUrl?: string | null;
  isPublished?: boolean;
  sortOrder?: number;
};

export type TeamUpdateCategory =
  | "announcement"
  | "problem_statements"
  | "deadline"
  | "results";

export type TeamUpdate = {
  id: string;
  title: string;
  message: string;
  category: TeamUpdateCategory;
  createdAt: string;
};

export const DECK_MAX_BYTES = 20 * 1024 * 1024;
export const VIDEO_MAX_BYTES = 50 * 1024 * 1024;

export const ACCEPTED_VIDEO_MIME_TO_EXT = new Map<string, "mp4" | "webm" | "mov">([
  ["video/mp4", "mp4"],
  ["video/webm", "webm"],
  ["video/quicktime", "mov"],
]);

export function resolveVideoExtension(
  file: Pick<File, "name" | "type">,
): "mp4" | "webm" | "mov" | null {
  const fromMime = ACCEPTED_VIDEO_MIME_TO_EXT.get(file.type.toLowerCase());
  if (fromMime) return fromMime;
  const match = file.name.toLowerCase().match(/\.(mp4|webm|mov)$/);
  return (match?.[1] as "mp4" | "webm" | "mov" | undefined) ?? null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getPsAttachmentUrl(attachmentPath?: string | null): string | null {
  if (!attachmentPath) return null;
  const parts = attachmentPath.split("/");
  if (parts.length !== 2) return null;
  return "/business-mandate/briefs/" + parts.map(encodeURIComponent).join("/");
}

export const defaultProblemStatements: ProblemStatement[] = [
  {
    code: "ps-01",
    number: "01",
    track: "D2C & Quick Commerce",
    metric: "Focus: Contribution margin",
    title: "Fix dark-store economics in Tier-2 towns",
    brief:
      "A 15-minute delivery platform sees strong order volume in metros, but new university-town dark stores lose money on small basket sizes, high rider idle time, and perishable spoilage.",
    deliverable:
      "Design a localized SKU mix, dispatch batching rule, and pricing model that turns store-level contribution margin positive within two quarters.",
  },
  {
    code: "ps-02",
    number: "02",
    track: "Consumer FinTech",
    metric: "Focus: 12-month ARPU",
    title: "Convert zero-fee student accounts to revenue",
    brief:
      "A digital banking app acquires thousands of college users with UPI rewards, yet 78% go dormant after graduation before adopting higher-margin credit, savings, or wealth products.",
    deliverable:
      "Propose an activation funnel, starter credit-underwriting hook, and campus partner loop that lifts graduate retention without adding friction.",
  },
  {
    code: "ps-03",
    number: "03",
    track: "Clean Mobility & B2B",
    metric: "Focus: Utilization & payback",
    title: "Scale EV charging across commercial parks",
    brief:
      "An EV infrastructure startup wants to install fast chargers in multi-tenant office hubs, but landlords resist upfront grid upgrades, uneven daytime load, and rigid lease splits.",
    deliverable:
      "Structure a capital-light B2B revenue-share model, time-of-day load pricing, and rollout playbook for the first 25 commercial sites.",
  },
];

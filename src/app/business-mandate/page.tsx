import type { Metadata } from "next";
import MandateLanding from "@/components/business-mandate/MandateLanding";
import {
  getPsAttachmentUrl,
  type ProblemStatement,
} from "@/data/businessMandateCases";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Business Mandate | E-Cell MIT Manipal",
  description:
    "Business Mandate is an inter-college business competition at MES 2027. Explore the rounds, timeline, prize pool and team registration.",
};

export default async function BusinessMandatePage() {
  let officialStatements: ProblemStatement[] = [];
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("business_mandate_problem_statements")
      .select(
        "code, number, track, metric, title, brief, deliverable, company_name, attachment_path, is_published, sort_order",
      )
      .eq("is_active", true)
      .eq("is_published", true)
      .order("sort_order", { ascending: true });

    if (data) {
      officialStatements = data.map((row) => ({
        code: row.code,
        number: row.number,
        track: row.track,
        metric: row.metric,
        title: row.title,
        brief: row.brief,
        deliverable: row.deliverable,
        companyName: row.company_name,
        attachmentPath: row.attachment_path,
        attachmentUrl: getPsAttachmentUrl(row.attachment_path),
        isPublished: row.is_published,
        sortOrder: row.sort_order,
      }));
    }
  } catch {
    officialStatements = [];
  }

  return <MandateLanding officialStatements={officialStatements} />;
}

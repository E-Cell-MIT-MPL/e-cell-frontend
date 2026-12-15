import {
  getPsAttachmentUrl,
  type ProblemStatement,
} from "@/data/businessMandateCases";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("business_mandate_problem_statements")
      .select(
        "code, number, track, metric, title, brief, deliverable, company_name, attachment_path, is_published, sort_order",
      )
      .eq("is_active", true)
      .eq("is_published", true)
      .order("sort_order", { ascending: true })
      .abortSignal(AbortSignal.timeout(12_000));

    if (error) throw error;

    const statements: ProblemStatement[] = (data ?? []).map((row) => ({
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
    return Response.json(statements, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Could not load problem statements." }, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}

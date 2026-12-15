import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ folder: string; file: string }> },
) {
  const { folder, file } = await params;
  if (!/^[a-z0-9-]+$/.test(folder) || !/^[a-z0-9][a-z0-9._-]*\.pdf$/.test(file)) {
    return new Response(null, { status: 404 });
  }

  const path = `${folder}/${file}`;
  const supabase = await createClient();
  const { data: published } = await supabase.from("business_mandate_problem_statements")
    .select("code").eq("attachment_path", path).eq("is_active", true).eq("is_published", true).limit(1);
  if (!published?.length) {
    const { data: admin } = await supabase.rpc("is_business_mandate_admin");
    if (admin !== true) return new Response(null, { status: 404 });
  }

  const { data, error } = await supabase.storage.from("business-mandate-ps-files").createSignedUrl(path, 60);
  if (error || !data) return new Response(null, { status: 404 });
  return NextResponse.redirect(data.signedUrl, {
    headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
  });
}

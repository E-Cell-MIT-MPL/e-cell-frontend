"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getTeamUpdateMailConfig, sendTeamUpdateEmail } from "@/lib/business-mandate/team-update-email";
import { getTeamUpdateRecipients } from "@/lib/business-mandate/team-update-recipients";
import {
  adminLoginPath,
  adminPath,
  getAuthorizedOrganizerSession,
  getOrganizerSession,
} from "./access";

const decision = z.object({
  teamId: z.string().uuid(),
  status: z.enum(["qualified", "not_qualified"]),
});

const problemCode = z.string().trim().max(60).regex(/^[a-z0-9-]+$/);
const briefPath = /^[a-z0-9-]+\/[a-z0-9._-]+\.pdf$/;

const problemStatementSchema = z.object({
  originalCode: problemCode.optional().or(z.literal("")),
  code: z.string().trim().max(60).optional().or(z.literal("")),
  number: z.string().trim().max(10).optional().or(z.literal("")),
  track: z.string().trim().max(80).optional().or(z.literal("")),
  companyName: z.string().trim().max(80).optional().or(z.literal("")),
  metric: z.string().trim().max(80).optional().or(z.literal("")),
  title: z.string().trim().min(1, "Enter a problem statement title.").max(160),
  brief: z.string().trim().max(2000).optional().or(z.literal("")),
  deliverable: z.string().trim().max(1000).optional().or(z.literal("")),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
  attachmentPath: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+\/[a-z0-9._-]+\.pdf$/)
    .optional()
    .or(z.literal("")),
  isPublished: z.boolean(),
});

const updateSchema = z.object({
  title: z.string().trim().min(1).max(140),
  category: z.enum([
    "announcement",
    "problem_statements",
    "deadline",
    "results",
  ]),
  message: z.string().trim().min(1).max(4000),
});

export async function saveDecision(form: FormData) {
  const supabase = await getAuthorizedOrganizerSession();
  const parsed = decision.safeParse({
    teamId: form.get("teamId"),
    status: form.get("status"),
  });
  if (!parsed.success) redirect(`${adminPath}?notice=invalid`);

  const { teamId, status } = parsed.data;
  const { error } = await supabase.rpc("business_mandate_save_decision", {
    p_team_id: teamId,
    p_status: status,
  });
  if (error) {
    redirect(
      `${adminPath}?notice=${error.code === "P0001" ? "locked" : "save-error"}`,
    );
  }

  revalidatePath(adminPath);
  redirect(`${adminPath}?notice=saved`);
}

export async function publishResults(form: FormData) {
  const supabase = await getAuthorizedOrganizerSession();
  if (form.get("confirm") !== "yes") redirect(`${adminPath}?notice=confirm`);

  const { data: count, error } = await supabase.rpc(
    "business_mandate_publish_results",
  );
  if (error) {
    redirect(
      `${adminPath}?notice=${error.code === "P0001" ? "incomplete" : "publish-error"}`,
    );
  }

  revalidatePath(adminPath);
  revalidatePath("/business-mandate/dashboard");
  redirect(`${adminPath}?notice=${count ? "published" : "no-drafts"}`);
}

export async function downloadDeck(form: FormData) {
  const supabase = await getAuthorizedOrganizerSession();
  const teamId = z.string().uuid().safeParse(form.get("teamId"));
  if (!teamId.success) redirect(`${adminPath}?notice=download-error`);

  const { data: submission } = await supabase
    .from("business_mandate_submissions")
    .select("deck_path")
    .eq("team_id", teamId.data)
    .maybeSingle();
  if (!submission?.deck_path) redirect(`${adminPath}?notice=download-error`);

  const { data, error } = await supabase.storage
    .from("business-mandate-decks")
    .createSignedUrl(submission.deck_path, 60, {
      download: "pitch-deck.pdf",
    });

  if (error || !data) redirect(`${adminPath}?notice=download-error`);
  redirect(data.signedUrl);
}

export async function downloadVideo(form: FormData) {
  const supabase = await getAuthorizedOrganizerSession();
  const teamId = z.string().uuid().safeParse(form.get("teamId"));
  if (!teamId.success) redirect(`${adminPath}?notice=video-download-error`);

  const { data: submission } = await supabase
    .from("business_mandate_submissions")
    .select("video_path")
    .eq("team_id", teamId.data)
    .maybeSingle();
  const videoPath = submission?.video_path;

  if (!videoPath) redirect(`${adminPath}?notice=video-download-error`);

  const fileName = videoPath.split("/").pop() ?? "pitch-video.mp4";
  const { data, error } = await supabase.storage
    .from("business-mandate-videos")
    .createSignedUrl(videoPath, 60, { download: fileName });

  if (error || !data) redirect(`${adminPath}?notice=video-download-error`);
  redirect(data.signedUrl);
}

export async function saveProblemStatement(form: FormData): Promise<{
  error: string | null;
  savedCode?: string;
}> {
  const supabase = await getAuthorizedOrganizerSession();
  const parsed = problemStatementSchema.safeParse({
    originalCode: form.get("originalCode") ?? "",
    code: form.get("code") ?? "",
    number: form.get("number") ?? "",
    track: form.get("track") ?? "",
    companyName: form.get("companyName") ?? "",
    metric: form.get("metric") ?? "",
    title: form.get("title"),
    brief: form.get("brief") ?? "",
    deliverable: form.get("deliverable") ?? "",
    sortOrder: form.get("sortOrder") || undefined,
    attachmentPath: form.get("attachmentPath") ?? "",
    isPublished: form.get("isPublished") === "yes",
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Check the problem statement fields and try again.",
    };
  }

  const {
    originalCode,
    code: rawCode,
    number: rawNumber,
    track,
    companyName,
    metric,
    title,
    brief,
    deliverable,
    sortOrder: rawSortOrder,
    attachmentPath,
    isPublished,
  } = parsed.data;

  const slugFromTitle = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);

  const normalizedCode =
    (rawCode ?? "")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) ||
    slugFromTitle ||
    `ps-${Date.now().toString(36)}`;

  let resolvedOrder = rawSortOrder;
  if (resolvedOrder === undefined) {
    const { count } = await supabase
      .from("business_mandate_problem_statements")
      .select("code", { count: "exact", head: true });
    resolvedOrder = (count ?? 0) + 1;
  }

  const resolvedNumber =
    (rawNumber ?? "").trim() || String(resolvedOrder).padStart(2, "0");

  const now = new Date().toISOString();
  const { data: previous, error: lookupError } = originalCode
    ? await supabase.from("business_mandate_problem_statements")
        .select("published_at, updated_at").eq("code", originalCode).maybeSingle()
    : { data: null, error: null };
  if (lookupError || (originalCode && !previous)) {
    return { error: "Could not load the original problem statement. Refresh and try again." };
  }
  const payload = {
    code: normalizedCode,
    number: resolvedNumber,
    track: track ?? "",
    company_name: companyName || null,
    metric: metric ?? "",
    title,
    brief: brief ?? "",
    deliverable: deliverable ?? "",
    sort_order: resolvedOrder,
    attachment_path: attachmentPath || null,
    is_active: true,
    is_published: isPublished,
    published_at: isPublished ? previous?.published_at ?? now : null,
    updated_at: now,
  };

  const request = supabase.from("business_mandate_problem_statements");
  const { data: saved, error } = await (originalCode && previous
    ? request.update(payload).eq("code", originalCode).eq("updated_at", previous.updated_at)
    : request.insert(payload))
    .select("code").maybeSingle();
  if (error?.code === "23505") return { error: "A problem statement already uses that code." };
  if (error && ["23001", "23503"].includes(error.code)) return { error: "Keep the existing code for a problem statement used by a submitted deck." };
  if (error || !saved) return { error: "Could not save the problem statement. Refresh and try again." };

  revalidatePath(adminPath);
  revalidatePath("/business-mandate");
  revalidatePath("/business-mandate/dashboard");
  return { error: null, savedCode: normalizedCode };
}

export async function toggleProblemStatementPublish(form: FormData) {
  const supabase = await getAuthorizedOrganizerSession();
  const mode = String(form.get("mode") ?? "");
  const code = String(form.get("code") ?? "").trim();
  const now = new Date().toISOString();

  if (mode === "publish_all") {
    const { error } = await supabase
      .from("business_mandate_problem_statements")
      .update({
        is_published: true,
        published_at: now,
        updated_at: now,
      })
      .eq("is_active", true)
      .eq("is_published", false);
    if (error) redirect(`${adminPath}?tab=statements&notice=ps-publish-error`);

    revalidatePath(adminPath);
    revalidatePath("/business-mandate");
    revalidatePath("/business-mandate/dashboard");
    redirect(`${adminPath}?tab=statements&notice=ps-posted-all`);
  }

  if (mode === "unpublish_all") {
    const { error } = await supabase
      .from("business_mandate_problem_statements")
      .update({
        is_published: false,
        published_at: null,
        updated_at: now,
      })
      .eq("is_active", true);
    if (error) redirect(`${adminPath}?tab=statements&notice=ps-publish-error`);

    revalidatePath(adminPath);
    revalidatePath("/business-mandate");
    revalidatePath("/business-mandate/dashboard");
    redirect(`${adminPath}?tab=statements&notice=ps-unposted-all`);
  }

  if ((mode === "publish_one" || mode === "unpublish_one") && code) {
    const publish = mode === "publish_one";
    const { error } = await supabase
      .from("business_mandate_problem_statements")
      .update({
        is_published: publish,
        published_at: publish ? now : null,
        updated_at: now,
      })
      .eq("code", code)
      .eq("is_published", !publish);
    if (error) redirect(`${adminPath}?tab=statements&notice=ps-publish-error`);

    revalidatePath(adminPath);
    revalidatePath("/business-mandate");
    revalidatePath("/business-mandate/dashboard");
    redirect(
      `${adminPath}?tab=statements&notice=${publish ? "ps-posted-one" : "ps-unposted-one"}`,
    );
  }

  redirect(`${adminPath}?tab=statements&notice=ps-invalid`);
}

export async function deleteProblemStatement(form: FormData) {
  const supabase = await getAuthorizedOrganizerSession();
  const code = problemCode.safeParse(form.get("code"));
  if (!code.success) redirect(`${adminPath}?tab=statements&notice=ps-invalid`);

  const { data: deleted, error } = await supabase
    .from("business_mandate_problem_statements")
    .delete()
    .eq("code", code.data)
    .select("attachment_path")
    .maybeSingle();
  if (error && ["23001", "23503"].includes(error.code)) redirect(`${adminPath}?tab=statements&notice=ps-in-use`);
  if (error || !deleted) redirect(`${adminPath}?tab=statements&notice=ps-delete-error`);

  let cleanupFailed = false;
  const attachmentPath = deleted.attachment_path;
  if (attachmentPath && briefPath.test(attachmentPath)) {
    const { data: remaining, error: lookupError } = await supabase
      .from("business_mandate_problem_statements")
      .select("code").eq("attachment_path", attachmentPath).limit(1);
    if (lookupError) cleanupFailed = true;
    else if (!remaining?.length) {
      const { error: storageError } = await supabase.storage
        .from("business-mandate-ps-files").remove([attachmentPath]);
      cleanupFailed = Boolean(storageError);
    }
  }

  revalidatePath(adminPath);
  revalidatePath("/business-mandate");
  revalidatePath("/business-mandate/dashboard");
  redirect(`${adminPath}?tab=statements&notice=${cleanupFailed ? "ps-attachment-cleanup" : "ps-deleted"}`);
}

export async function sendTeamUpdate(form: FormData) {
  const supabase = await getAuthorizedOrganizerSession();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const parsed = updateSchema.safeParse({
    title: form.get("title"),
    category: form.get("category"),
    message: form.get("message"),
  });

  if (!parsed.success) {
    redirect(`${adminPath}?tab=updates&notice=update-invalid`);
  }

  const { data: posted, error } = await supabase.from("business_mandate_updates").insert({
    title: parsed.data.title,
    category: parsed.data.category,
    message: parsed.data.message,
    created_by: user?.id ?? null,
  }).select("id").single();

  if (error || !posted) redirect(`${adminPath}?tab=updates&notice=update-error`);

  let notice = "update-sent";
  const smtp = getTeamUpdateMailConfig();
  if (smtp) {
    const { data: leadEmails, error: recipientError } = await supabase.rpc("business_mandate_update_recipients");
    if (recipientError || !Array.isArray(leadEmails)) {
      notice = "update-email-failed";
      console.error("Could not load Business Mandate email recipients", { code: recipientError?.code });
    } else {
      const recipients = getTeamUpdateRecipients(leadEmails);
      notice = recipients.length ? "update-email-queued" : "update-email-empty";
      if (recipients.length) {
        after(async () => {
          try {
            const delivery = await sendTeamUpdateEmail(smtp, recipients, parsed.data);
            console.info("Business Mandate update email delivery", { updateId: posted.id, ...delivery });
          } catch {
            console.error("Business Mandate update email failed", { updateId: posted.id });
          }
        });
      }
    }
  }

  revalidatePath(adminPath);
  revalidatePath("/business-mandate/dashboard");
  redirect(`${adminPath}?tab=updates&notice=${notice}`);
}

export async function deleteTeamUpdate(form: FormData) {
  const supabase = await getAuthorizedOrganizerSession();
  const id = z.string().uuid().safeParse(form.get("id"));
  if (!id.success) redirect(`${adminPath}?tab=updates&notice=update-invalid`);

  const { error } = await supabase
    .from("business_mandate_updates")
    .delete()
    .eq("id", id.data);

  if (error) redirect(`${adminPath}?tab=updates&notice=update-delete-error`);

  revalidatePath(adminPath);
  revalidatePath("/business-mandate/dashboard");
  redirect(`${adminPath}?tab=updates&notice=update-deleted`);
}

export async function signOutOrganizer() {
  const supabase = await getOrganizerSession();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) redirect(`${adminPath}?notice=signout-error`);
  redirect(adminLoginPath);
}

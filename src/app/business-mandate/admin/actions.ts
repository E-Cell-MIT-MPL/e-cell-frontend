"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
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

export async function saveDecision(form: FormData) {
  const supabase = await getOrganizerSession();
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
  const supabase = await getOrganizerSession();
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

  const { data, error } = await supabase.storage
    .from("business-mandate-decks")
    .createSignedUrl(`${teamId.data}/pitch-deck.pdf`, 60, {
      download: "pitch-deck.pdf",
    });

  if (error || !data) redirect(`${adminPath}?notice=download-error`);
  redirect(data.signedUrl);
}

export async function downloadVideo(form: FormData) {
  const supabase = await getAuthorizedOrganizerSession();
  const teamId = z.string().uuid().safeParse(form.get("teamId"));
  if (!teamId.success) redirect(`${adminPath}?notice=video-download-error`);

  const [{ data: submission }, { data: objects }] = await Promise.all([
    supabase
      .from("business_mandate_submissions")
      .select("video_path")
      .eq("team_id", teamId.data)
      .maybeSingle(),
    supabase.storage
      .from("business-mandate-videos")
      .list(teamId.data, { limit: 5 }),
  ]);

  const fallbackName = objects?.find((item) =>
    /^pitch-video\.(mp4|webm|mov)$/i.test(item.name),
  )?.name;
  const videoPath =
    submission?.video_path ??
    (fallbackName ? `${teamId.data}/${fallbackName}` : null);

  if (!videoPath) redirect(`${adminPath}?notice=video-download-error`);

  const fileName = videoPath.split("/").pop() ?? "pitch-video.mp4";
  const { data, error } = await supabase.storage
    .from("business-mandate-videos")
    .createSignedUrl(videoPath, 60, { download: fileName });

  if (error || !data) redirect(`${adminPath}?notice=video-download-error`);
  redirect(data.signedUrl);
}

export async function signOutOrganizer() {
  const supabase = await getOrganizerSession();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) redirect(`${adminPath}?notice=signout-error`);
  redirect(adminLoginPath);
}

"use server";

import { createClient as createPrivilegedClient } from "@supabase/supabase-js";
import { PDFDocument } from "pdf-lib";
import { z } from "zod";
import { DECK_MAX_BYTES, VIDEO_MAX_BYTES, ACCEPTED_VIDEO_MIME_TO_EXT } from "@/data/businessMandateCases";
import {
  ROUND_ONE_DEADLINE_LABEL,
  ROUND_ONE_MAX_SLIDES,
  roundOneSubmissionClosed,
} from "@/lib/business-mandate/round-one";
import { createClient } from "@/lib/supabase/server";
import { matchesVideoContainer } from "@/lib/business-mandate/video-container";

const inputSchema = z.object({
  attemptId: z.string().uuid(),
  problemCode: z.string().trim().min(1).max(60),
  videoExtension: z.enum(["mp4", "webm", "mov"]).nullable(),
});
const closedMessage = `Round 1 submissions closed at ${ROUND_ONE_DEADLINE_LABEL}.`;

export async function finalizeRoundOneSubmission(input: z.input<typeof inputSchema>) {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { error: "Check your submission and try again." };
  const { attemptId, problemCode, videoExtension } = parsed.data;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email_confirmed_at) return { error: "Sign in as your confirmed team lead to submit." };

  const { data: team, error: teamError } = await supabase
    .from("business_mandate_teams")
    .select("id")
    .eq("lead_user_id", user.id)
    .maybeSingle();
  if (teamError || !team) return { error: "Could not verify the registered team. Try again." };

  const checkExisting = () => supabase
    .from("business_mandate_submissions")
    .select("team_id")
    .eq("team_id", team.id)
    .maybeSingle();
  const { data: existing, error: lookupError } = await checkExisting();
  if (lookupError) return { error: "Could not check your submission. Try again." };
  if (existing) return { saved: true as const };

  if (roundOneSubmissionClosed()) return { error: closedMessage };
  const serverKey = process.env.BUSINESS_MANDATE_SUPABASE_SECRET_KEY?.trim();
  if (!serverKey?.startsWith("sb_secret_")) {
    const keyType = !serverKey
      ? "missing"
      : serverKey.startsWith("sb_publishable_") ? "publishable" : "unexpected format";
    console.error("Business Mandate submission credential misconfigured", { keyType });
    return { error: "The submission server is not configured to save entries. Contact the organizers." };
  }

  const path = `${team.id}/${attemptId}`;
  const deckPath = `${path}/pitch-deck.pdf`;
  const videoPath = videoExtension ? `${path}/pitch-video.${videoExtension}` : null;
  const [statement, deck, video] = await Promise.all([
    supabase.from("business_mandate_problem_statements")
      .select("code, title")
      .eq("code", problemCode)
      .eq("is_published", true)
      .eq("is_active", true)
      .maybeSingle(),
    supabase.storage.from("business-mandate-decks").info(deckPath),
    videoPath ? supabase.storage.from("business-mandate-videos").info(videoPath) : null,
  ]);

  if (statement.error) return { error: "Could not verify the problem statement. Try again." };
  if (!statement.data) return { error: "Choose a currently published problem statement." };
  if (deck.error || !deck.data) return { error: "Could not verify your uploaded PDF. Try submitting again." };
  const pdfSize = deck.data.size;
  if (!pdfSize || pdfSize > DECK_MAX_BYTES) return { error: "Choose a PDF of 20 MB or less." };

  const { data: pdfFile, error: pdfError } = await supabase.storage
    .from("business-mandate-decks").download(deckPath);
  if (pdfError || !pdfFile) return { error: "Could not read the uploaded deck. Try again." };
  if (pdfFile.size !== pdfSize) return { error: "Could not verify the uploaded PDF size. Choose the file again." };

  let slideCount: number;
  try {
    const pdf = await PDFDocument.load(await pdfFile.arrayBuffer(), {
      updateMetadata: false,
      throwOnInvalidObject: true,
    });
    slideCount = pdf.getPageCount();
  } catch {
    return { error: "Could not read your PDF. Upload a valid, unencrypted pitch deck." };
  }
  if (!slideCount || slideCount > ROUND_ONE_MAX_SLIDES) {
    return { error: `Your pitch deck has ${slideCount} pages. Upload a PDF with 1–${ROUND_ONE_MAX_SLIDES} slides.` };
  }

  const videoSize = video?.data?.size;
  const videoMime = video?.data?.contentType?.split(";")[0].trim().toLowerCase();
  if (
    videoPath &&
    (video?.error || !videoSize || videoSize > VIDEO_MAX_BYTES ||
      !videoMime || ACCEPTED_VIDEO_MIME_TO_EXT.get(videoMime) !== videoExtension)
  ) {
    return { error: "Could not verify the pitch video. Choose an MP4, WebM, or MOV file of 50 MB or less." };
  }

  if (videoPath && videoExtension) {
    const store = supabase.storage.from("business-mandate-videos");
    const { data: signed } = await store.createSignedUrl(videoPath, 60);
    if (!signed) return { error: "Could not verify the uploaded video. Try again." };
    try {
      const response = await fetch(signed.signedUrl, {
        headers: { Range: "bytes=0-4095" },
        cache: "no-store",
        signal: AbortSignal.timeout(8_000),
      });
      const length = Number(response.headers.get("content-length"));
      if (response.status !== 206 || !length || length > 4096) {
        await response.body?.cancel();
        return { error: "Could not verify the uploaded video. Try again." };
      }
      if (!matchesVideoContainer(new Uint8Array(await response.arrayBuffer()), videoExtension)) {
        return { error: "The pitch video does not match its format. Choose an MP4, WebM, or MOV file." };
      }
    } catch {
      return { error: "Could not verify the uploaded video. Try again." };
    }
  }

  const service = createPrivilegedClient(process.env.NEXT_PUBLIC_BUSINESS_MANDATE_SUPABASE_URL!, serverKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: {
      // Supabase secret API keys are opaque and belong in apikey, without a bearer token.
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        headers.delete("authorization");
        headers.set("apikey", serverKey);
        return fetch(input, { ...init, headers });
      },
    },
  });
  const { error, status } = await service.from("business_mandate_submissions").insert({
    team_id: team.id,
    problem_statement_code: statement.data.code,
    problem_statement_title: statement.data.title,
    deck_path: deckPath,
    slide_count: slideCount,
    video_path: videoPath,
    video_mime: videoMime ?? null,
    video_size_bytes: videoSize ?? null,
  });

  if (error?.code === "23505" && (await checkExisting()).data) return { saved: true as const };
  if (error?.code === "BM001") return { error: closedMessage };
  if (error) {
    const code = /^[0-9A-Z]{5}$/.test(error.code) ? error.code : undefined;
    console.error("Business Mandate submission save rejected", { status, code });
    if (code === "42501") {
      return { error: "The submission server is missing database permissions. Contact the organizers." };
    }
    if (status === 401 || status === 403) {
      return { error: "Supabase refused the submission server’s credentials. Contact the organizers." };
    }
    return { error: "Your files uploaded, but the submission could not be saved. Try again." };
  }
  return { saved: true as const };
}

import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSiteOrigin } from "@/lib/site-origin";

export async function GET(request: NextRequest) {
  const origin = getSiteOrigin(request.nextUrl.origin);
  if (!origin) return new Response("Recovery URL unavailable", { status: 400 });
  const failure = new URL("/business-mandate/recover?error=link", origin);
  const code = request.nextUrl.searchParams.get("code");
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const supabase = await createClient();

  const result = tokenHash && request.nextUrl.searchParams.get("type") === "recovery"
    ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" })
    : code ? await supabase.auth.exchangeCodeForSession(code) : null;
  const user = result?.data.user;
  if (result?.error || !user) return NextResponse.redirect(failure);

  (await cookies()).set("bm-password-recovery", user.id, {
    httpOnly: true,
    secure: origin.startsWith("https:"),
    sameSite: "lax",
    path: "/business-mandate/recover",
    maxAge: 600,
  });
  return NextResponse.redirect(new URL("/business-mandate/recover/password", origin));
}

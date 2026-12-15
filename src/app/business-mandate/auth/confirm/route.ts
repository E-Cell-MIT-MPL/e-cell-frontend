import { NextRequest, NextResponse } from "next/server";
import { getSiteOrigin } from "@/lib/site-origin";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const siteUrl = getSiteOrigin(request.nextUrl.origin);
  const tokenHash = request.nextUrl.searchParams.get("token_hash");

  if (tokenHash && request.nextUrl.searchParams.get("type") === "email") {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: "email",
    });

    if (!error) {
      return NextResponse.redirect(
        new URL("/business-mandate/register", siteUrl),
      );
    }
  }

  return NextResponse.redirect(
    new URL("/business-mandate/login?error=confirmation", siteUrl),
  );
}
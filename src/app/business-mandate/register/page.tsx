import type { Metadata } from "next";
import { redirect } from "next/navigation";
import TeamRegistration from "@/components/business-mandate/TeamRegistration";
import TeamSignup from "@/components/business-mandate/TeamSignup";
import Link from "next/link";
import { registrationDraftKey, registrationDraftSchema } from "@/lib/business-mandate/registration-draft";
import { teamRegistrationClosed } from "@/lib/business-mandate/registration";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Register Team | Business Mandate",
  description: "Register a college team for Business Mandate at MES 2027.",
};

export default async function RegisterPage({ searchParams }: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const draft = registrationDraftSchema.safeParse(user?.user_metadata[registrationDraftKey]);
  if (user?.email_confirmed_at) {
    const { data: team } = await supabase.from("business_mandate_teams")
      .select("id").eq("lead_user_id", user.id).maybeSingle();
    if (team || (draft.success && (await searchParams).edit !== "1")) redirect("/business-mandate/dashboard");
  }

  if (teamRegistrationClosed()) {
    return (
      <main className="mx-auto min-h-[65vh] max-w-2xl px-6 py-24">
        <h1 className="text-3xl font-bold">Team registration is closed</h1>
        <p className="mt-4 text-white/75">Registered team leads can still sign in to their dashboard.</p>
        <Link href="/business-mandate/login" className="mt-6 inline-block underline">Team login</Link>
      </main>
    );
  }

  return user?.email_confirmed_at ? <TeamRegistration draft={draft.data} /> : <TeamSignup />;
}

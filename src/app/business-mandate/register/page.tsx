import type { Metadata } from "next";
import { redirect } from "next/navigation";
import TeamRegistration from "@/components/business-mandate/TeamRegistration";
import TeamSignup from "@/components/business-mandate/TeamSignup";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Register Team | Business Mandate",
  description: "Register a college team for Business Mandate at MES 2027.",
};

export default async function RegisterPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email_confirmed_at) return <TeamSignup />;

  const { data: team } = await supabase
    .from("business_mandate_teams")
    .select("id")
    .eq("lead_user_id", user.id)
    .maybeSingle();
  if (team) redirect("/business-mandate/dashboard");

  return <TeamRegistration />;
}

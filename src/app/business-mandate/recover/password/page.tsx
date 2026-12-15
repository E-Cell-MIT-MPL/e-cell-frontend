import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import RecoveryForm from "@/components/business-mandate/RecoveryForm";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Set a new password | Business Mandate", robots: { index: false } };

export default async function RecoveryPasswordPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || (await cookies()).get("bm-password-recovery")?.value !== user.id) {
    redirect("/business-mandate/recover?error=link");
  }
  return <RecoveryForm changePassword />;
}

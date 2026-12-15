import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const adminPath = "/business-mandate/admin";
export const adminLoginPath = "/business-mandate/login?portal=admin";

export async function getOrganizerSession() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email_confirmed_at) redirect(adminLoginPath);
  return supabase;
}

export async function getAuthorizedOrganizerSession() {
  const supabase = await getOrganizerSession();
  const { data, error } = await supabase.rpc("is_business_mandate_admin");
  if (error || data !== true) redirect(`${adminLoginPath}&error=organizer-access`);
  return supabase;
}

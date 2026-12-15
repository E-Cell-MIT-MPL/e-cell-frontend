"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function setRecoveredPassword(form: FormData) {
  const password = String(form.get("password") ?? "");
  if (password.length < 8 || password.length > 72 || password !== form.get("repeat")) {
    return { error: "Use 8–72 characters and enter the same password twice." };
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const cookieStore = await cookies();
  if (!user || cookieStore.get("bm-password-recovery")?.value !== user.id) {
    return { error: "This recovery session expired. Request a new reset link." };
  }
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "Could not update your password. Choose a different password or request a new link." };

  cookieStore.set("bm-password-recovery", "", {
    path: "/business-mandate/recover",
    httpOnly: true,
    maxAge: 0,
  });
  await supabase.auth.signOut({ scope: "global" });
  redirect("/business-mandate/login?password=updated");
}

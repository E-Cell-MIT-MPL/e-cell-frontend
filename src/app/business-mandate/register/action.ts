"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { registrationDraftKey, registrationDraftSchema } from "@/lib/business-mandate/registration-draft";
import { teamRegistrationClosed } from "@/lib/business-mandate/registration";
import { createClient } from "@/lib/supabase/server";

const rosterSchema = z.array(z.object({
    name: z.string().trim().min(1).max(100),
    email: z.string().trim().toLowerCase().email().max(254),
})).min(3).max(4);

export async function saveTeamDraft(form: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email_confirmed_at || !user.email) {
    return { error: "Confirm your email and sign in before registering." };
  }
  if (teamRegistrationClosed()) return { error: "Team registration has closed." };

  const draft = registrationDraftSchema.safeParse({
    team_name: form.get("teamName"),
    college: form.get("college"),
    phone: form.get("phone"),
    lead_name: form.get("leadName"),
  });
  if (!draft.success) return { error: "Check your name, phone number, college, and team name." };

  const { error } = await supabase.auth.updateUser({
    data: { [registrationDraftKey]: draft.data },
  });
  if (error) return { error: "Could not save your team details. Please try again." };

  revalidatePath("/business-mandate/dashboard");
  return { error: null };
}

export async function saveTeam(form: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user?.email_confirmed_at || !user.email) {
    return { error: "Confirm your email and sign in before registering." };
  }

  if (teamRegistrationClosed()) return { error: "Team registration has closed." };

  const size = Number(form.get("teamSize"));
  if (size !== 3 && size !== 4) {
    return { error: "A team must have 3 or 4 members." };
  }

  const draft = registrationDraftSchema.safeParse(user.user_metadata[registrationDraftKey]);
  if (!draft.success) return { error: "Save your team details before adding members." };

  const teammates = rosterSchema.safeParse([
    { name: draft.data.lead_name, email: user.email },
    ...Array.from({ length: size - 1 }, (_, index) => ({
      name: form.get("memberName" + (index + 1)),
      email: form.get("memberEmail" + (index + 1)),
    })),
  ]);
  if (!teammates.success) return { error: "Check the names and emails for your team members." };

  const emails = teammates.data.map((member) => member.email);
  if (new Set(emails).size !== emails.length) {
    return { error: "Use a different email address for each team member." };
  }

  const { team_name, college, phone } = draft.data;
  const { error } = await supabase.from("business_mandate_teams").insert({
    team_name,
    college,
    phone,
    members: teammates.data,
    lead_user_id: user.id,
  });

  if (error?.code === "BM002") return { error: "Team registration has closed." };
  if (error?.code === "BM003") return { error: "A member email is already registered to a different team." };
  if (error?.code === "23505") {
    return { error: "You already have a registered team." };
  }
  if (error) {
    return { error: "Could not save your team. Please try again." };
  }

  revalidatePath("/business-mandate/dashboard");
  return { error: null };
}
"use server";

import { z } from "zod";
import { teamRegistrationClosed } from "@/lib/business-mandate/registration";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  team_name: z.string().trim().min(1).max(100),
  college: z.string().trim().min(1).max(100),
  phone: z.string().trim().regex(/^\+?[0-9]{7,15}$/),
  members: z.array(z.object({
    name: z.string().trim().min(1).max(100),
    email: z.string().trim().toLowerCase().email().max(254),
  })).min(3).max(4),
});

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

  const result = schema.safeParse({
    team_name: form.get("teamName"),
    college: form.get("college"),
    phone: form.get("phone"),
    members: Array.from({ length: size }, (_, i) => ({
      name: form.get(`memberName${i}`),
      email: form.get(`memberEmail${i}`),
    })),
  });

  if (!result.success) {
    return { error: "Check the team details, phone number, and member emails." };
  }

  const emails = result.data.members.map((member) => member.email);
  if (emails[0] !== user.email.toLowerCase()) {
    return { error: "Enter your confirmed email in the Team Lead field." };
  }
  if (new Set(emails).size !== emails.length) {
    return { error: "Use a different email address for each team member." };
  }

  const { error } = await supabase.from("business_mandate_teams").insert({
    ...result.data,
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

  return { error: null };
}
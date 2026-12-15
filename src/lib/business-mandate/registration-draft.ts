import { z } from "zod";

export const registrationDraftKey = "business_mandate_registration_draft";
export const registrationDraftSchema = z.object({
  team_name: z.string().trim().min(1).max(100).regex(/\p{L}/u),
  college: z.string().trim().min(1).max(100).regex(/\p{L}/u),
  phone: z.string().trim().regex(/^\+?[0-9]{7,15}$/),
  lead_name: z.string().trim().min(1).max(100).regex(/^[\p{L}\p{M} .’'\-]*\p{L}[\p{L}\p{M} .’'\-]*$/u),
});

export type RegistrationDraft = z.infer<typeof registrationDraftSchema>;

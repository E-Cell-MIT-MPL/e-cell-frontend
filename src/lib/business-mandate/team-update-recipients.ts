import { z } from "zod";

const email = z.string().trim().toLowerCase().email();

export function getTeamUpdateRecipients(addresses: unknown) {
  if (!Array.isArray(addresses)) return [];
  const recipients = new Set<string>();
  for (const address of addresses) {
    const parsed = email.safeParse(address);
    if (parsed.success) recipients.add(parsed.data);
  }
  return [...recipients];
}

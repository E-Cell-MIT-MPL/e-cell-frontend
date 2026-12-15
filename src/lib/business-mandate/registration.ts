export const REGISTRATION_DEADLINE = "2026-12-26T00:00:00+05:30";
export const REGISTRATION_DEADLINE_LABEL = "11:59 pm IST on 25 December 2026";

export function teamRegistrationClosed(now = Date.now()) {
  return now >= Date.parse(REGISTRATION_DEADLINE);
}

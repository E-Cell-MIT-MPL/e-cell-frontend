export const ROUND_ONE_DEADLINE = "2027-01-11T00:00:00+05:30";
export const ROUND_ONE_DEADLINE_LABEL = "11:59 pm IST on 10 January 2027";
export const ROUND_ONE_MAX_SLIDES = 12;

export function roundOneSubmissionClosed(now = Date.now()) {
  return now >= Date.parse(ROUND_ONE_DEADLINE);
}

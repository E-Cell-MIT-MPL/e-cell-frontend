export const ROUND_ONE_DEADLINE = "2027-01-16T00:00:00+05:30";
export const ROUND_ONE_DEADLINE_LABEL = "11:59 pm IST on 15 January 2027";
export const ROUND_ONE_RESULTS_DATE = "2027-01-20T00:00:00+05:30";
export const ROUND_ONE_RESULTS_DATE_LABEL = "20 January 2027";
export const ROUND_ONE_MAX_SLIDES = 12;

export function roundOneSubmissionClosed(now = Date.now()) {
  return now >= Date.parse(ROUND_ONE_DEADLINE);
}

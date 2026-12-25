import assert from "node:assert/strict";
import test from "node:test";
import { roundOneSubmissionClosed } from "../src/lib/business-mandate/round-one.ts";
import { teamRegistrationClosed } from "../src/lib/business-mandate/registration.ts";
import { getSiteOrigin } from "../src/lib/site-origin.ts";
import { getTeamUpdateRecipients } from "../src/lib/business-mandate/team-update-recipients.ts";

test("Round 1 and registration cutoffs use the published IST dates", () => {
  const roundOne = Date.parse("2027-01-15T18:30:00Z");
  const registration = Date.parse("2026-12-30T18:30:00Z");
  assert.equal(roundOneSubmissionClosed(roundOne - 1), false);
  assert.equal(roundOneSubmissionClosed(roundOne), true);
  assert.equal(teamRegistrationClosed(registration - 1), false);
  assert.equal(teamRegistrationClosed(registration), true);
});

test("auth callbacks stay on the deployment that initiated them", () => {
  const previous = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = "https://production.example.test";
  try {
    assert.equal(getSiteOrigin("https://preview.example.test/path"), "https://preview.example.test");
    assert.equal(getSiteOrigin("http://127.0.0.1:3000"), "http://127.0.0.1:3000");
    assert.equal(getSiteOrigin("javascript:alert(1)"), "https://production.example.test");
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = previous;
  }
});

test("team updates normalize, validate and deduplicate the verified recipient list", () => {
  assert.deepEqual(getTeamUpdateRecipients([
    " LEAD@example.test ", "lead@example.test", "invalid", { email: "member@example.test" },
  ]), ["lead@example.test"]);
  assert.deepEqual(getTeamUpdateRecipients(null), []);
});

test("video container check rejects files with a misleading extension", async () => {
  const { matchesVideoContainer } = await import("../src/lib/business-mandate/video-container.ts");
  const encoder = new TextEncoder();
  assert.equal(matchesVideoContainer(encoder.encode("0000ftypmp42"), "mp4"), true);
  assert.equal(matchesVideoContainer(encoder.encode("0000widedata"), "mov"), true);
  assert.equal(matchesVideoContainer(encoder.encode("an unexpected text file"), "mp4"), false);
  const webm = Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 119, 101, 98, 109]);
  assert.equal(matchesVideoContainer(webm, "webm"), true);
});

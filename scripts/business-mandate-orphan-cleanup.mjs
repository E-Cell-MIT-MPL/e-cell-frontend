import { createClient } from "@supabase/supabase-js";

const cutoff = Date.parse("2027-01-16T00:00:00+05:30");
const minimumAge = 24 * 60 * 60 * 1000;
const execute = process.argv.includes("--delete");
if (execute && Date.now() < cutoff) throw new Error("Deletion is available only after the Round 1 deadline.");

const url = process.env.NEXT_PUBLIC_BUSINESS_MANDATE_SUPABASE_URL;
const secret = process.env.BUSINESS_MANDATE_SUPABASE_SECRET_KEY?.trim();
if (!url || !secret?.startsWith("sb_secret_")) throw new Error("Set the project URL and server-only Supabase secret.");
const client = createClient(url, secret, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const pageSize = 100;

async function* list(bucket, prefix) {
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await bucket.list(prefix, { limit: pageSize, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw new Error("Could not list storage objects.");
    yield* data;
    if (data.length < pageSize) return;
  }
}

for (const [name, format] of [
  ["business-mandate-decks", /^pitch-deck\.pdf$/],
  ["business-mandate-videos", /^pitch-video\.(mp4|webm|mov)$/],
]) {
  const bucket = client.storage.from(name);
  const deletions = [];

  for await (const team of list(bucket, "")) {
    if (team.id || !uuid.test(team.name)) continue;
    const { data: receipt, error } = await client.from("business_mandate_submissions")
      .select("deck_path, video_path").eq("team_id", team.name).maybeSingle();
    if (error) throw new Error("Could not verify a team's final submission.");

    for await (const attempt of list(bucket, team.name)) {
      if (attempt.id || !uuid.test(attempt.name)) continue;
      const prefix = `${team.name}/${attempt.name}`;
      for await (const file of list(bucket, prefix)) {
        const created = Date.parse(file.created_at);
        const path = `${prefix}/${file.name}`;
        if (
          file.id && format.test(file.name) && Number.isFinite(created) &&
          created < Date.now() - minimumAge && path !== receipt?.deck_path && path !== receipt?.video_path
        ) deletions.push(path);
      }
    }
  }

  if (execute) {
    for (let index = 0; index < deletions.length; index += pageSize) {
      const { error } = await bucket.remove(deletions.slice(index, index + pageSize));
      if (error) throw new Error(`Could not remove an orphan batch from ${name}.`);
    }
  }
  console.log(`${name}: ${deletions.length} orphaned files ${execute ? "removed" : "eligible (dry run)"}.`);
}

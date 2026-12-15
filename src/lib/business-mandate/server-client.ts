import "server-only";
import { createClient } from "@supabase/supabase-js";

export function createBusinessMandateServerClient(serverKey: string) {
  return createClient(process.env.NEXT_PUBLIC_BUSINESS_MANDATE_SUPABASE_URL!, serverKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: {
      // Supabase secret API keys are opaque and belong in apikey, without a bearer token.
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        headers.delete("authorization");
        headers.set("apikey", serverKey);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

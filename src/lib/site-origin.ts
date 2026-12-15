export function getSiteOrigin(requestOrigin?: string): string | undefined {
  for (const value of [requestOrigin, process.env.NEXT_PUBLIC_SITE_URL]) {
    if (!value) continue;
    try {
      const url = new URL(value);
      if (url.protocol === "https:" || (url.protocol === "http:" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) {
        return url.origin;
      }
    } catch {
      // Continue to the configured fallback.
    }
  }
}

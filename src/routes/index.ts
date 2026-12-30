import { createFileRoute } from "@tanstack/react-router";
import { PAGE } from "../lib/page.server";

const HEAD = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "no-cache",
  "x-content-type-options": "nosniff",
  "x-robots-tag": "noindex, nofollow",
  "referrer-policy": "no-referrer",
  "permissions-policy": "camera=(), microphone=(), geolocation=(self)",
  "content-security-policy":
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self'; base-uri 'self'; form-action 'self'",
};

export const Route = createFileRoute("/")({
  server: {
    handlers: {
      GET: async () => new Response(PAGE, { headers: HEAD }),
    },
  },
});

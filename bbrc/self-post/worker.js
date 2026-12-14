import { scheduled } from "./lib/scheduled.js";

export default {
  async fetch() {
    return new Response(
      "bbrc-self-post cron companion. The walkthrough form is served by Cloudflare Pages.",
      { status: 200, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } },
    );
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(scheduled(env, new Date(event.scheduledTime)));
  },
};

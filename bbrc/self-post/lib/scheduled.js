import { D1Repo } from "./d1-repo.js";
import { flowEnabled } from "./flags.js";
import { runScheduled } from "./service.js";

export async function scheduled(env, now = new Date()) {
  if (!flowEnabled(env) || !env.SELF_POST_DB) return { skipped: true };
  const repo = new D1Repo(env.SELF_POST_DB);
  return runScheduled(repo, env, env.SELF_POST_FILES, now);
}

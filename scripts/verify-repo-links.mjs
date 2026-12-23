#!/usr/bin/env node
// Re-verify every GitHub repository linked in docs/REPO_REFERENCE.md.
// Zero dependencies: needs only Node and git, and no token, because it checks each
// repository with a public `git ls-remote` read instead of the GitHub API.
// Usage: node scripts/verify-repo-links.mjs [path/to/list.md]
// Exit code: 0 if every repository is reachable, 1 otherwise.
import { readFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const file = process.argv[2] || path.join(here, "..", "docs", "REPO_REFERENCE.md");
const md = readFileSync(file, "utf8");
const slugs = [...new Set(
  [...md.matchAll(/\]\(https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\)/g)].map((m) => m[1])
)];

if (!slugs.length) {
  console.error(`No github.com repository links found in ${file}`);
  process.exit(1);
}

function lsRemote(slug) {
  return new Promise((resolve) => {
    execFile(
      "git",
      ["ls-remote", "-q", `https://github.com/${slug}`, "HEAD"],
      { timeout: 60_000, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } },
      (err, stdout) => resolve(!err && stdout.trim().length > 0)
    );
  });
}

// One retry after a short pause, so a network blip is not reported as a dead repository.
async function check(slug) {
  if (await lsRemote(slug)) return { slug, ok: true };
  await new Promise((r) => setTimeout(r, 2000));
  return { slug, ok: await lsRemote(slug) };
}

const queue = [...slugs];
const results = [];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (queue.length) results.push(await check(queue.shift()));
  })
);

const dead = results.filter((r) => !r.ok).map((r) => r.slug).sort((a, b) => a.localeCompare(b));
console.log(`${slugs.length - dead.length}/${slugs.length} repositories reachable`);
if (dead.length) {
  console.log("Not reachable (deleted, made private, or renamed without a redirect):");
  for (const s of dead) console.log(`  - https://github.com/${s}`);
}
process.exit(dead.length ? 1 : 0);

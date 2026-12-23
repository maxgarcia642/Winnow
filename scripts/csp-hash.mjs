#!/usr/bin/env node
/* Each page's Content-Security-Policy allows exactly one script: the one whose SHA-384 is written in it.
     node scripts/csp-hash.mjs           check; exits 1 if a page was edited and its hash wasn't updated
     node scripts/csp-hash.mjs --write   update the hashes after an edit
     node scripts/csp-hash.mjs --files   print a fingerprint of each whole page, for the release notes */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const self = fileURLToPath(import.meta.url);
const root = path.join(path.dirname(self), "..");
export const PAGES = ["index.html", "connect.html"].filter((p) => fs.existsSync(path.join(root, p)));

export function inspect(page){
  const raw = fs.readFileSync(path.join(root, page), "utf8");
  const scripts = [...raw.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  if (scripts.length !== 1) throw new Error(page + " should have exactly one inline script, found " + scripts.length);
  const source = scripts[0][1].replace(/\r\n?/g, "\n");          // browsers do this before hashing
  const want = "'sha384-" + createHash("sha384").update(source, "utf8").digest("base64") + "'";
  const have = (/script-src ([^;"]+)/.exec(raw) || [])[1] || "";
  return { page, raw, want, have, ok: have === want };
}

if (process.argv[1] && path.resolve(process.argv[1]) === self){
  const write = process.argv.includes("--write");
  if (process.argv.includes("--files")) for (const page of PAGES) console.log("sha384-" + createHash("sha384").update(fs.readFileSync(path.join(root, page))).digest("base64") + "  " + page);
  let stale = 0;
  for (const page of PAGES){
    const r = inspect(page);
    if (r.ok) console.log("ok     " + page);
    else if (write){
      fs.writeFileSync(path.join(root, page), r.raw.replace(/script-src [^;"]+/, () => "script-src " + r.want));
      console.log("wrote  " + page + "  " + r.want);
    } else { stale++; console.error("STALE  " + page + "  run: node scripts/csp-hash.mjs --write"); }
  }
  process.exit(stale ? 1 : 0);
}

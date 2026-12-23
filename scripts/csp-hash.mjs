#!/usr/bin/env node
/* Each page's Content-Security-Policy allows exactly one script and one style sheet: the ones whose SHA-384 is written in it.
     node scripts/csp-hash.mjs           check; exits 1 if a page was edited and its hashes weren't updated
     node scripts/csp-hash.mjs --write   update the hashes after an edit
     node scripts/csp-hash.mjs --files   print a fingerprint of each whole page, for the release notes */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const self = fileURLToPath(import.meta.url);
const root = path.join(path.dirname(self), "..");
export const PAGES = ["index.html", "connect.html"].filter((p) => fs.existsSync(path.join(root, p)));

/* `fixed` is the page with both hashes brought up to date */
export function inspect(page, raw = fs.readFileSync(path.join(root, page), "utf8")){
  let fixed = raw;
  for (const tag of ["script", "style"]){
    const found = [...raw.matchAll(new RegExp("<" + tag + ">([\\s\\S]*?)</" + tag + ">", "g"))], rule = new RegExp(tag + "-src [^;\"]+");
    if (found.length !== 1) throw new Error(page + " should have exactly one inline " + tag + ", found " + found.length);
    if (!rule.test(raw)) throw new Error(page + " has no " + tag + "-src in its policy");
    const source = found[0][1].replace(/\r\n?/g, "\n");          // browsers do this before hashing
    fixed = fixed.replace(rule, () => tag + "-src 'sha384-" + createHash("sha384").update(source, "utf8").digest("base64") + "'");
  }
  return { page, raw, fixed, ok: fixed === raw };
}

if (process.argv[1] && path.resolve(process.argv[1]) === self){
  const write = process.argv.includes("--write");
  let stale = 0;
  for (const page of PAGES){
    const r = inspect(page);
    if (r.ok) console.log("ok     " + page);
    else if (write){ fs.writeFileSync(path.join(root, page), r.fixed); console.log("wrote  " + page); }
    else { stale++; console.error("STALE  " + page + "  run: node scripts/csp-hash.mjs --write"); }
  }
  if (process.argv.includes("--files")) for (const page of PAGES) console.log("sha384-" + createHash("sha384").update(fs.readFileSync(path.join(root, page))).digest("base64") + "  " + page);
  process.exit(stale ? 1 : 0);
}

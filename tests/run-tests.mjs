#!/usr/bin/env node
/* Winnow test suite — zero dependencies. Runs the CORE block extracted verbatim
   from index.html, so the tests exercise exactly what ships (single source of truth).
   Covers the automated slice of the PM plan's gate protocols (Sections 9.1, 9.7). */
"use strict";
import fs from "node:fs";
import path from "node:path";
import { compileFunction } from "node:vm";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { PAGES, inspect } from "../scripts/csp-hash.mjs";
import { C, connectorTests } from "./connector.mjs";
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const m = html.match(/\/\* ===CORE-START===[\s\S]*?\*\/([\s\S]*?)\/\* ===CORE-END=== \*\//);
if (!m){ console.error("FATAL: CORE block not found in index.html"); process.exit(2); }
const CORE = m[1];

/* evaluate the core in this scope */
const sandbox = {};
const factory = compileFunction(CORE + `
  return { WINNOW_VERSION, mulberry32, clamp, arrayMove, csvEscape, makeEntry, mergeEntries, overlapOf,
           parsePaste, csvRows, parseCSV, parseInstagramJSON, parseInstagramHTML, roleFromFilename,
           zipHasSupport, zipEntries, zipExtract, docxTextFromXml, makeFixture, PRESETS, CADENCES,
           SessionEngine, worstInsertCost, expectedInsertCost, worstCaseTotal, expectedTotal,
           DuelRun, duelConsistent, RANK_THRESHOLDS, rankMethodsFor, exportCSV, exportJSON, importWinnowJSON,
           safeHref, PLATFORMS, KINDS, verbOf, stepsFor, profileUrl, profileFromUrl, nameOf, wrapPoints, withPlatform, EXPORT_FILE, parseExport, fixMeta,
           peopleFromConnector, relationOf, buildPlan, recordApplied, recordUndone, takeResult, linkFor, makeStore,
           PATTERNS, Meter, MX, dealPeople, countsFor, saysBack, readingTime, jobHeld, POST_FILE, postTimes, postStats };
`, [], { filename: "index.html", lineOffset: html.slice(0, html.indexOf(CORE)).split("\n").length - 1 });      // so an error names the page's own line
const W = factory();

let pass = 0, fail = 0;
function ok(cond, name){
  if (cond){ pass++; console.log("  ✓ " + name); }
  else { fail++; console.error("  ✗ FAIL: " + name); }
}
function section(name){ console.log("\n== " + name + " =="); }

/* ---------------- parsers ---------------- */
section("Paste parser (FR-2)");
{
  const r = W.parsePaste("@fern_glade\n- moss.field\n2. Quill Hollow (@quillhollow)\n\n@fern_glade\nbad name with spaces\n");
  ok(r.entries.length === 3, "3 usable entries parsed");
  ok(r.entries[0].username === "fern_glade", "handle stripped of @");
  ok(r.entries[2].username === "quillhollow" && r.entries[2].displayName === "Quill Hollow", "display (@handle) pattern");
  ok(r.errors.some(e => e.reason.includes("duplicate")), "duplicate reported, not silently dropped");
  ok(r.errors.some(e => e.reason.includes("no @handle")), "spaced junk reported as ambiguous, not mangled");
  ok(r.entries.length + r.errors.length === r.total, "accounting: parsed + reported = total non-empty");
  const t0 = performance.now(); W.parsePaste(",".repeat(1e5) + "x");
  ok(performance.now() - t0 < 2000, "a line with 100,000 commas doesn't freeze the page");
}

section("CSV parser (FR-2)");
{
  const csv = '\uFEFFUsername,Full Name,URL\n"fern_glade","Glade, Fern",https://x/fg\nmoss.field,,\n"dupe",,\n"dupe",,\n,missing,\n';
  const r = W.parseCSV(csv);
  ok(r.entries.length === 3, "3 entries (BOM + quoted comma survived)");
  ok(r.entries[0].displayName === "Glade, Fern", "quoted comma in display name intact");
  ok(r.entries[0].href === "https://x/fg", "href column found");
  ok(r.errors.length === 2, "duplicate + empty cell both reported");
  const headerless = W.parseCSV("alpha\nbeta\ngamma");
  ok(headerless.entries.length === 3, "headerless CSV: first column treated as username");
}

section("Instagram JSON + detector (FR-1, FR-4)");
{
  const flat = JSON.stringify([{ string_list_data: [{ value: "fern_glade", href: "https://ig/fg", timestamp: 1600000000 }] },
                               { string_list_data: [{ value: "moss.field" }] }]);
  const r1 = W.parseInstagramJSON(flat, "followers");
  ok(r1.entries.length === 2 && r1.role === "followers", "flat followers array parsed");
  const wrapped = JSON.stringify({ relationships_following: [{ title: "", string_list_data: [{ value: "quillhollow", timestamp: 1 }] }] });
  const r2 = W.parseInstagramJSON(wrapped, "");
  ok(r2.entries.length === 1 && r2.role === "following", "wrapper detected → role inferred without filename");
  const nested = JSON.stringify({ some: { future: { wrapper: [{ string_list_data: [{ value: "deep_one" }] }] } } });
  const r3 = W.parseInstagramJSON(nested, "");
  ok(r3.entries.length === 1, "structure-seeking detector finds arrays under unknown wrappers");
  const alien = W.parseInstagramJSON('{"totally":"different"}', "");
  ok(alien.entries.length === 0 && alien.errors[0].reason.includes("string_list_data"), "graceful degrade names what it saw");
  const broken = W.parseInstagramJSON("{not json", "");
  ok(broken.errors[0].reason.includes("not valid JSON"), "invalid JSON reported, not thrown");
}

section("Merge + overlap (FR-3)");
{
  const A = { entries: [W.makeEntry("fern_glade"), W.makeEntry("moss.field")], roles: ["followers"] };
  const B = { entries: [W.makeEntry("Fern_Glade", { displayName: "Fern" })], roles: ["following"] };
  const { entries } = W.mergeEntries([A, B]);
  ok(entries.length === 2, "case-insensitive dedupe across imports");
  const fern = entries.find(e => e.id === "fern_glade");
  ok(W.overlapOf(fern) === "mutual", "followers+following → mutual");
  ok(fern.displayName === "Fern", "display name backfilled on merge");
}

/* ---------------- engine ---------------- */
section("Session engine (FR-5..FR-8)");
{
  const s = new W.SessionEngine().init(W.makeFixture(7, 12), { tiers: W.PRESETS.dunbar.tiers });
  const first = s.current();
  s.assign("t1");
  ok(s.assignments[first.id] === "t1" && s.cursor === 1, "assign advances");
  s.skip();
  const skipped = s.queue[s.queue.length - 1];
  ok(s.queue.length === 12 && s.current().id !== skipped, "skip requeues to end");
  s.undo(); // undo skip
  ok(s.queue[1] === skipped, "skip undone → card back in place");
  s.undo(); // undo assign
  ok(s.assignments[first.id] === undefined && s.cursor === 0, "assign undone → cursor restored");
  ok(s.undo() === false, "empty undo stack refuses gracefully");
  // bin + restore
  s.assign("bin");
  ok(s.assignments[first.id] === "bin", "bin assignment");
  while (!s.done()) s.assign("t2");
  ok(s.done(), "session completes");
  s.putBack(first.id);
  ok(s.assignments[first.id] === undefined && !s.done(), "restore reopens the queue");
  s.assign("t3");
  ok(s.done() && s.assignments[first.id] === "t3", "restored card re-triaged");
  // last-card skip is a no-op
  const s2 = new W.SessionEngine().init(W.makeFixture(1, 1), {});
  ok(s2.skip() === false, "skip on last card refuses");
}

section("Two-pass mode (FR-16)");
{
  const s = new W.SessionEngine().init(W.makeFixture(9, 6), { twoPass: true });
  ok(s.phase === "binary", "starts in binary sweep");
  ok(s.assign("t1") === null, "tier assignment rejected during sweep");
  s.assign("keep"); s.assign("bin"); s.assign("keep"); s.assign("bin"); s.assign("keep"); s.assign("bin");
  ok(s.phase === "full" && s.queue.length === 3 && s.cursor === 0, "keepers re-queued for full pass");
  s.assign("t1"); s.assign("t2"); s.assign("t3");
  ok(s.done(), "two-pass completes");
  ok(Object.values(s.assignments).filter(v => v === "bin").length === 3, "binned stay binned across phases");
}

section("Serialize / restore (FR-13)");
{
  const s = new W.SessionEngine().init(W.makeFixture(11, 20), { mode: "professional", tiers: W.PRESETS.professional.tiers, binName: "Not Relevant" });
  for (let i = 0; i < 8; i++) s.assign("t1");
  s.cadence.t1 = "monthly";
  s.setRanking("t1", s.tierMembers("t1").slice(0, 3), "drag");
  const blob = JSON.parse(JSON.stringify(s.serialize()));
  const r = W.SessionEngine.restore(blob);
  ok(r.cursor === 8 && r.mode === "professional", "cursor + mode survive");
  ok(r.rankings.t1.orderedIds.length === 3, "rankings survive");
  ok(r.cadence.t1 === "monthly", "cadence survives");
  ok(r.current().id === s.current().id, "queue position identical after restore");
  let threw = false; try { W.SessionEngine.restore({ nope: 1 }); } catch (e){ threw = true; }
  ok(threw, "restore rejects foreign blobs");
}

/* ---------------- ranking math + duel (Section 7.2, 9.7) ---------------- */
section("Comparison bounds match the plan's Section 7.2 table");
{
  const PLAN = { 10: 25, 30: 119, 50: 237, 40: 177, 100: 573 };
  for (const [n, bound] of Object.entries(PLAN)){
    ok(W.worstCaseTotal(Number(n)) === bound, "binary-insertion worst case n=" + n + " → " + bound);
  }
}

section("Duel: bounds, consistency, anytime stop (FR-23 / gate G3)");
{
  function scriptedRun(n, seed, stopAt){
    const rng = W.mulberry32(seed);
    const ids = Array.from({ length: n }, (_, i) => "p" + i);
    const value = new Map(ids.map(id => [id, rng()]));   // hidden ground truth
    const d = new W.DuelRun(ids);
    let steps = 0;
    while (!d.complete()){
      const pair = d.currentPair();
      if (!pair) break;
      if (stopAt != null && steps >= stopAt) break;
      if (steps > W.worstCaseTotal(n)) break;            // a broken search fails the bound check instead of running forever
      d.answer(value.get(pair.candidate) > value.get(pair.existing));
      steps++;
    }
    return { d, value };
  }
  // bounds at the three gate sizes
  for (const n of [12, 30, 50]){
    let worstSeen = 0;
    for (let seed = 1; seed <= 5; seed++){
      const { d } = scriptedRun(n, seed);
      worstSeen = Math.max(worstSeen, d.comparisons);
      ok(d.comparisons <= W.worstCaseTotal(n), "n=" + n + " seed=" + seed + ": " + d.comparisons + " ≤ " + W.worstCaseTotal(n));
    }
  }
  // full run correctness: committed order matches hidden ground truth
  {
    const { d, value } = scriptedRun(30, 99);
    const order = d.committed();
    let sortedRight = true;
    for (let i = 1; i < order.length; i++) if (value.get(order[i - 1]) < value.get(order[i])) sortedRight = false;
    ok(sortedRight && order.length === 30, "complete duel reproduces the ground-truth order");
  }
  // estimate within ±10% of actual, averaged over seeds (gate G3 wording)
  {
    for (const n of [12, 30, 50]){
      let estSum = 0, actSum = 0;
      for (let seed = 1; seed <= 8; seed++){
        estSum += new W.DuelRun(Array.from({ length: n }, (_, i) => "p" + i)).estimateInitial();
        actSum += scriptedRun(n, seed + 100).d.comparisons;
      }
      const ratio = estSum / actSum;
      ok(Math.abs(ratio - 1) <= 0.10, "n=" + n + ": initial estimate within 10% of actuals (ratio " + ratio.toFixed(3) + ")");
    }
  }
  // the numbers shown during a run: never more left than "at most", and the guess never above it
  {
    let good = true;
    for (const [n, seed] of [[2, 1], [7, 2], [30, 3], [50, 4]]){
      const total = scriptedRun(n, seed).d.comparisons;
      for (let stop = 0; stop <= total; stop++){
        const { d } = scriptedRun(n, seed, stop), left = total - d.comparisons;
        if (left > d.worstRemaining() || d.estimateRemaining() > d.worstRemaining() || (!left && d.worstRemaining())) good = false;
      }
    }
    ok(good, "at every step the choices left stay within the number shown as the most");
  }
  // a run can be put away and carried on at any point, also from a file
  {
    let good = true;
    for (let stop = 1; stop <= 60; stop += 3){
      const a = scriptedRun(20, 8, stop), value = a.value, kept = JSON.parse(JSON.stringify(a.d.state()));
      const d = new W.DuelRun(kept.ids, kept);
      while (!d.complete()){ const p = d.currentPair(); if (!p) break; d.answer(value.get(p.candidate) > value.get(p.existing)); }
      const order = d.committed(), whole = scriptedRun(20, 8).d;
      if (order.join() !== whole.committed().join() || a.d.comparisons + d.comparisons !== whole.comparisons) good = false;
    }
    ok(good, "carrying on a run ends in the same order, with no choice asked twice");
  }
  // ANYTIME-STOP PROPERTY: every stop point of an n=12 run yields consistency (exhaustive)
  {
    const full = scriptedRun(12, 3);
    const totalSteps = full.d.comparisons;
    let allGood = true;
    for (let stop = 0; stop <= totalSteps; stop++){
      const { d } = scriptedRun(12, 3, stop);
      if (!W.duelConsistent(d.committed(), d.answers)) allGood = false;
      // committed prefix must also be internally sorted by ground truth
      const ord = d.committed();
      for (let i = 1; i < ord.length; i++) if (full.value.get(ord[i - 1]) < full.value.get(ord[i])) allGood = false;
    }
    ok(allGood, "n=12: ALL " + (totalSteps + 1) + " stop points commit consistent partial orders");
  }
  // sampled stop points at n=30 across 3 seeds
  {
    let good = true;
    for (const seed of [5, 6, 7]){
      const full = scriptedRun(30, seed);
      for (let k = 0; k < 15; k++){
        const stop = Math.floor(W.mulberry32(seed * 100 + k)() * full.d.comparisons);
        const { d } = scriptedRun(30, seed, stop);
        if (!W.duelConsistent(d.committed(), d.answers)) good = false;
      }
    }
    ok(good, "n=30: 45 sampled stop points all consistent");
  }
  // undo restores exact state
  {
    const ids = Array.from({ length: 8 }, (_, i) => "u" + i);
    const d = new W.DuelRun(ids);
    d.answer(true); d.answer(false);
    const snap = JSON.stringify([d.sorted, d.i, d.lo, d.hi, d.comparisons]);
    d.answer(true);
    d.undo();
    ok(JSON.stringify([d.sorted, d.i, d.lo, d.hi, d.comparisons]) === snap, "duel undo restores exact state");
  }
  // degenerate guard
  {
    let threw = false; try { new W.DuelRun(["only"]); } catch (e){ threw = true; }
    ok(threw, "duel refuses n<2");
  }
}

section("Tier-size routing (FR-21)");
{
  ok(W.rankMethodsFor(1).primary === null, "n=1 → not rankable");
  ok(W.rankMethodsFor(12).primary === "drag", "n=12 → drag");
  ok(W.rankMethodsFor(30).primary === "choice", "n=30 → honest chooser");
  ok(W.rankMethodsFor(100).primary === "topk", "n=100 → top-K default");
}

/* ---------------- exports (FR-10, FR-25, gate G3 fidelity) ---------------- */
section("Exports + lossless re-import");
{
  const s = new W.SessionEngine().init(W.makeFixture(21, 130), { mode: "professional", tiers: W.PRESETS.professional.tiers, binName: "Not Relevant" });
  // triage: 100 → t1, 20 → t2, 10 → bin
  for (let i = 0; i < 100; i++) s.assign("t1");
  for (let i = 0; i < 20; i++) s.assign("t2");
  for (let i = 0; i < 10; i++) s.assign("bin");
  s.cadence.t1 = "quarterly";
  const t1ids = s.tierMembers("t1");
  s.setRanking("t1", t1ids.slice(0, 10), "topk");     // top-10 of 100
  // CSV
  const csv = W.exportCSV(s);
  const lines = csv.split("\r\n");
  ok(lines[0].split(",").includes("rank") && lines[0].split(",").includes("cadence"), "CSV header has rank + cadence (professional)");
  const t1lines = lines.filter(l => l.includes(",Strategic,"));
  ok(t1lines.length === 100, "all 100 t1 rows exported");
  const csvrows = W.csvRows(csv); const head = csvrows[0];
  const rIdx = head.indexOf("rank"), tIdx = head.indexOf("tier");
  const t1rows = csvrows.slice(1).filter(r => r[tIdx] === "Strategic");
  const withRank = t1rows.filter(r => r[rIdx] !== "");
  ok(withRank.length === 10, "exactly 10 ranked; 90 explicitly unranked (empty rank)");
  ok(withRank.every((r, i) => Number(r[rIdx]) >= 1 && Number(r[rIdx]) <= 10), "ranks are 1..10");
  const sortedByRank = withRank.slice().sort((a, b) => Number(a[rIdx]) - Number(b[rIdx]));
  ok(t1rows.slice(0, 10).every((r, i) => r === sortedByRank[i]), "tier-then-rank sort reproduces on-screen order");
  const binrows = csvrows.slice(1).filter(r => r[tIdx] === "Not Relevant");
  ok(binrows.length === 10 && binrows.every(r => r[rIdx] === ""), "bin rows always null rank");
  // JSON round-trip (FR-25)
  const js = W.exportJSON(s);
  const r = W.importWinnowJSON(js);
  ok(r.tierMembers("t1").length === 100 && r.tierMembers("bin").length === 10, "re-import restores memberships");
  ok(JSON.stringify(r.rankings.t1.orderedIds.map(id => r.byId.get(id).username)) ===
     JSON.stringify(s.rankings.t1.orderedIds.map(id => s.byId.get(id).username)), "re-import restores exact rank order");
  ok(r.cadence.t1 === "quarterly", "re-import restores cadence");
  ok(r.done(), "re-imported session is complete → results view");
  let threw = false; try { W.importWinnowJSON('{"app":"other"}'); } catch (e){ threw = true; }
  ok(threw, "foreign JSON refused");
}

section("Fixture determinism + CSV escaping");
{
  const a = W.makeFixture(42, 120), b = W.makeFixture(42, 120);
  ok(JSON.stringify(a) === JSON.stringify(b), "seeded fixture is deterministic");
  ok(a.length === 120 && new Set(a.map(e => e.id)).size === 120, "120 unique entries");
  ok(W.csvEscape('a"b,c\n') === '"a""b,c\n"', "CSV escaping quotes/commas/newlines");
  const big = W.makeFixture(1, 5000);
  ok(big.length === 5000, "5000-entry stress fixture generates");
}

section("DOCX text extraction (FR-15)");
{
  const xml = '<w:document><w:p><w:r><w:t>@fern_glade</w:t></w:r></w:p><w:p><w:r><w:t xml:space="preserve">moss</w:t><w:t>.field</w:t></w:r></w:p><w:p><w:r><w:t>Q &amp; A (@quillhollow)</w:t></w:r></w:p></w:document>';
  const text = W.docxTextFromXml(xml);
  ok(text.split("\n").length === 3, "3 paragraphs → 3 lines");
  const parsed = W.parsePaste(text);
  ok(parsed.entries.length === 3 && parsed.entries[1].username === "moss.field", "split runs concatenate; entities decode");
}

section("ZIP reader (FR-15)");
{
  // build a minimal stored-method zip in memory and parse it
  function u16(v){ return [v & 255, (v >> 8) & 255]; }
  function u32(v){ return [v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >> 24) & 255]; }
  const name = "following.json";
  const content = new TextEncoder().encode(JSON.stringify({ relationships_following: [{ string_list_data: [{ value: "zip_person" }] }] }));
  const crcTable = (() => { const t = []; for (let n = 0; n < 256; n++){ let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  let crc = 0xFFFFFFFF; for (const byte of content) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8); crc = (crc ^ 0xFFFFFFFF) >>> 0;
  const nameB = Array.from(new TextEncoder().encode(name));
  const local = [0x50, 0x4b, 0x03, 0x04, ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(content.length), ...u32(content.length), ...u16(nameB.length), ...u16(0), ...nameB, ...content];
  const cdOff = local.length;
  const central = [0x50, 0x4b, 0x01, 0x02, ...u16(20), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(content.length), ...u32(content.length), ...u16(nameB.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(0), ...nameB];
  const eocd = [0x50, 0x4b, 0x05, 0x06, ...u16(0), ...u16(0), ...u16(1), ...u16(1), ...u32(central.length), ...u32(cdOff), ...u16(0)];
  const buf = new Uint8Array([...local, ...central, ...eocd]).buffer;
  const zip = new Blob([buf]), ents = await W.zipEntries(zip);
  ok(ents.length === 1 && ents[0].name === name && ents[0].method === 0, "central directory parsed");
  const data = await W.zipExtract(zip, ents[0]);
  const text = new TextDecoder().decode(data);
  const r = W.parseInstagramJSON(text, W.roleFromFilename(name));
  ok(r.entries.length === 1 && r.entries[0].username === "zip_person" && r.role === "following", "stored entry extracted → parsed end-to-end");

  // real exports are compressed: build a deflate entry and read it back
  const raw = new TextEncoder().encode(JSON.stringify({ relationships_followers: [{ string_list_data: [{ value: "deflated_person" }] }] }));
  const comp = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());
  const dn = Array.from(new TextEncoder().encode("connections/followers_and_following/following_1.json"));
  const dl = [0x50, 0x4b, 0x03, 0x04, ...u16(20), ...u16(0), ...u16(8), ...u16(0), ...u16(0), ...u32(0), ...u32(comp.length), ...u32(raw.length), ...u16(dn.length), ...u16(0), ...dn, ...comp];
  const dc = [0x50, 0x4b, 0x01, 0x02, ...u16(20), ...u16(20), ...u16(0), ...u16(8), ...u16(0), ...u16(0), ...u32(0), ...u32(comp.length), ...u32(raw.length), ...u16(dn.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(0), ...dn];
  const dz = new Uint8Array([...dl, ...dc, 0x50, 0x4b, 0x05, 0x06, ...u16(0), ...u16(0), ...u16(1), ...u16(1), ...u32(dc.length), ...u32(dl.length), ...u16(0)]).buffer;
  const dzip = new Blob([dz]), de = (await W.zipEntries(dzip))[0];
  const dt = new TextDecoder().decode(await W.zipExtract(dzip, de));
  ok(de.method === 8 && W.parseInstagramJSON(dt, "").entries[0].username === "deflated_person", "compressed (deflate) entry inflated and parsed");
  ok(W.roleFromFilename(de.name) === "following", "role comes from the file, not from the followers_and_following folder");
  const win = new Uint8Array(dz.slice(0)); for (const at of [30, dl.length + 46]) for (let i = 0; i < dn.length; i++) if (win[at + i] === 0x2f) win[at + i] = 0x5c;
  ok(W.EXPORT_FILE.test((await W.zipEntries(new Blob([win])))[0].name) && W.EXPORT_FILE.test(de.name), "a ZIP made by Windows PowerShell has backslashes in its names, and works too");

  // over 4 GB, or over 65,535 files, the real numbers move to a second record: same file, written that way
  const u64 = (v) => [...u32(v), ...u32(0)], FULL = u32(0xffffffff), extra = [...u16(1), ...u16(24), ...u64(raw.length), ...u64(comp.length), ...u64(0)];
  const bc = [0x50, 0x4b, 0x01, 0x02, ...u16(45), ...u16(45), ...u16(0), ...u16(8), ...u16(0), ...u16(0), ...u32(0), ...FULL, ...FULL, ...u16(dn.length), ...u16(extra.length), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...FULL, ...dn, ...extra];
  const z64 = [0x50, 0x4b, 0x06, 0x06, ...u64(44), ...u16(45), ...u16(45), ...u32(0), ...u32(0), ...u64(1), ...u64(1), ...u64(bc.length), ...u64(dl.length)];
  const loc = [0x50, 0x4b, 0x06, 0x07, ...u32(0), ...u64(dl.length + bc.length), ...u32(1)];
  const big = new Blob([new Uint8Array([...dl, ...bc, ...z64, ...loc, 0x50, 0x4b, 0x05, 0x06, ...u16(0), ...u16(0), ...u16(0xffff), ...u16(0xffff), ...FULL, ...FULL, ...u16(0)])]);
  const be = await W.zipEntries(big);
  ok(be.length === 1 && be[0].csize === comp.length && new TextDecoder().decode(await W.zipExtract(big, be[0])) === dt, "an archive too big for an ordinary ZIP (ZIP64) opens as well");
  const why = async (fn) => { try { await fn(); return ""; } catch (e){ return e.name + ": " + e.message; } };
  const lock = new Uint8Array(dz.slice(0)); lock[dl.length + 8] |= 1;
  ok(/locked with a password/.test(await why(async () => W.zipExtract(new Blob([lock]), (await W.zipEntries(new Blob([lock])))[0]))), "a locked ZIP says so");
  ok(/too big/.test(await why(() => W.zipExtract(dzip, de, 20))), "a file that unpacks to far more than it says is stopped");
  ok(/no end-of-central-directory/.test(await why(() => W.zipEntries(new Blob(["not a zip at all, just some text"])))) && /RangeError/.test(await why(() => W.zipEntries(new Blob([new Uint8Array(dz).slice(dl.length + 20)])))), "something that isn't a ZIP, or a cut-off one, fails cleanly");
}

section("Fixes since rc.2");
{
  const demo = W.mergeEntries([{ entries: W.makeFixture(42, 120), roles: [] }]).entries;
  ok(["mutual", "follows you", "you follow"].every(k => demo.some(e => W.overlapOf(e) === k)), "demo people keep their followers/following marks when merged");
  ok(W.mergeEntries([{ entries: [W.makeEntry("x")], roles: [] }]).entries[0].sources.join() === "list", "someone from an unlabelled list is marked as such");

  const s = new W.SessionEngine().init(W.makeFixture(3, 3), {});
  const first = s.current().id;
  s.assign("bin"); s.assign("t1"); s.assign("t1");
  s.putBack(first); s.undo();
  ok(s.done() && s.assignments[first] === "bin" && s.queue.length === 3, "undoing a restore takes the person back out of the queue");

  const titled = W.parseInstagramJSON(JSON.stringify({ relationships_following: [{ title: "title_person", string_list_data: [{ href: "https://www.instagram.com/_u/title_person", timestamp: 1 }] }] }), "");
  ok(titled.entries[0].username === "title_person" && titled.entries[0].displayName === "" && titled.role === "following", "username read from the title in newer exports");
  const linked = W.parseInstagramJSON(JSON.stringify([{ title: "", string_list_data: [{ href: "https://www.instagram.com/only.link" }] }]), "followers");
  ok(linked.entries[0].username === "only.link", "username read from the link when nothing else has it");
  const inZip = (n) => W.EXPORT_FILE.test(n);
  ok(["following.json", "a/following_1.json", "followers_2.json", "a/followers_1.html"].every(inZip) && !["close_friends.json", "following_hashtags.json", "close_friends.html", "followers.txt"].some(inZip), "numbered following files are found, look-alikes are not");

  ok(W.csvEscape('=HYPERLINK("http://x")') === `"'=HYPERLINK(""http://x"")"`, "a formula in a name can't run in a spreadsheet");
  ok(W.csvEscape("fern_glade") === "fern_glade" && W.csvEscape(12) === "12", "ordinary cells are unchanged");
  ok(W.parseCSV("username\n'-dash").entries[0].username === "-dash", "the guard comes off again on import");
  ok(W.makeEntry("a", { href: "javascript:alert(1)" }).href === "" && W.makeEntry("a", { href: "https://x.com/a" }).href === "https://x.com/a", "only http and https links are kept");
  const odd = W.parsePaste("Ann Lee (@ann-lee)\nBo (@bo@social.example)");
  ok(odd.entries[0].username === "ann-lee" && odd.entries[1].username === "bo@social.example", "hyphens and @user@server survive in (@handle)");
}

/* ---------------- platforms, plan, quick sweep (ADR-004) ---------------- */
section("Profile links");
{
  const LINKS = { "https://www.instagram.com/fern.glade/": "instagram fern.glade", "x.com/fern?s=20": "x fern", "https://twitter.com/fern": "x fern", "https://www.tiktok.com/@fern": "tiktok fern",
    "https://www.threads.net/@fern": "threads fern", "https://de.linkedin.com/in/ada-fernglade-12/": "linkedin ada-fernglade-12", "https://www.youtube.com/@Fern": "youtube Fern", "https://www.youtube.com/channel/UCabc": "youtube UCabc",
    "https://old.reddit.com/user/fern": "reddit fern", "https://bsky.app/profile/fern.example": "bluesky fern.example", "https://github.com/fern": "github fern", "https://social.example/@fern": "mastodon fern@social.example",
    "https://www.linkedin.com/company/acme": "", "https://example.com/about": "", "https://www.instagram.com/": "", "https://%zz": "" };
  const wrong = Object.entries(LINKS).filter(([u, want]) => { const r = W.profileFromUrl(u); return (r ? r.platform + " " + r.username : "") !== want; });
  ok(!wrong.length, "links from eleven platforms are recognised, and non-profiles aren't" + (wrong.length ? " — " + JSON.stringify(wrong) : ""));
  const r = W.parsePaste("https://www.tiktok.com/@fern\nmoss.field\nx.com/fern");
  ok(r.entries.map(e => e.id).join() === "tiktok:fern,moss.field,x:fern" && r.entries[2].href === "https://x.com/fern", "pasted links know their platform; a dotted name isn't a link");
  const same = W.mergeEntries([{ entries: [W.makeEntry("fern", { platform: "x" }), W.makeEntry("fern", { platform: "instagram" }), W.makeEntry("fern")], roles: [] }]).entries;
  ok(same.length === 2, "one handle on two platforms stays two people");
  const b = W.withPlatform([W.makeEntry("fern"), W.makeEntry("wren.example")], "bluesky");
  ok(b[0].username === "fern.bsky.social" && b[1].id === "bluesky:wren.example" && W.profileUrl("mastodon", "fern@social.example") === "https://social.example/@fern" && W.profileUrl("x", "a/b") === "https://x.com/a%2Fb", "names get full addresses, and can't add to the path");
  ok(Object.entries(W.PLATFORMS).every(([k, P]) => P.can.every(kind => W.KINDS.includes(kind) && W.verbOf(k, kind) && (P.how === "connect" || W.stepsFor(k, kind))) && (P.how !== "connect" || C.checkPlan({ platform: k, items: P.can.map((kind, i) => ({ key: "k" + i, kind, username: "u" })) }).items.length === P.can.length)), "every action offered has words for it, and the connector agrees it can do its share");
}

section("Export files from other platforms");
{
  const x = W.parseExport("data/following.js", 'window.YTD.following.part0 = [ { "following" : { "accountId" : "42", "userLink" : "https://twitter.com/intent/user?user_id=42" } } ]');
  ok(x.entries[0].id === "x:42" && x.entries[0].rid === "42" && x.entries[0].sources.join() === "following" && W.nameOf(x.entries[0]) === "X account 42" && x.entries[0].href.includes("user_id=42"), "X archive: read as data, shown as a number with a link");
  ok(W.parseExport("following.js", "alert(1)").errors.length === 1, "a script that isn't an archive is refused, not run");
  const t = W.parseExport("user_data_tiktok.json", JSON.stringify({ "Your Activity": { Follower: { FansList: [{ Date: "2021-05-12 10:00:00", UserName: "fern" }, { UserName: "moss" }] }, Following: { Following: [{ UserName: "Fern" }] } } }));
  ok(t.entries.length === 2 && W.overlapOf(t.entries[0]) === "mutual" && W.overlapOf(t.entries[1]) === "follows you", "TikTok: both lists, one person on both");
  const l = W.parseExport("Connections.csv", 'Notes:\n"When exporting, some emails are missing"\n\nFirst Name,Last Name,URL,Email Address,Company,Position,Connected On\nAda,Fernglade,https://www.linkedin.com/in/ada-f,a@x.example,"Moss, Inc",Botanist,01 Jan 2024\n,,,,,,\n');
  ok(l.entries.length === 1 && W.nameOf(l.entries[0]) === "Ada Fernglade" && l.entries[0].note === "Botanist, Moss, Inc" && !JSON.stringify(l.entries).includes("a@x.example"), "LinkedIn: notes skipped, name and job kept, email left out");
  const fb = W.parseExport("your_friends.json", '{"friends_v2":[{"name":"Jos\\u00c3\\u00a9 Moss","timestamp":1}]}');
  ok(fb.entries[0].displayName === "José Moss" && W.fixMeta("José") === "José", "Facebook: broken accents repaired, good ones left alone");
  const m = W.parseExport("following_accounts.csv", "Account address,Show boosts\nfern@social.example,true");
  ok(m.entries[0].id === "mastodon:fern@social.example" && W.overlapOf(m.entries[0]) === "you follow", "Mastodon: follows file");
  ok(W.wrapPoints("@ada.fern-glade").join("|") === "@|ada.|fern-|glade" && W.wrapPoints("moss").join("|") === "moss", "long handles wrap after dots and dashes, never inside a word");
  const y = W.parseExport("Abos.csv", "Kanal-ID,Kanal-URL,Kanaltitel\nUC1,http://www.youtube.com/channel/UC1,Fern TV");
  ok(y.entries[0].id === "youtube:uc1" && W.nameOf(y.entries[0]) === "Fern TV", "YouTube: works with translated headers");
  ok(["a/data/follower.js", "data/following-part1.js", "user_data_tiktok.json", "Connections.csv", "x/subscriptions.csv", "connections/friends/your_friends.json"].every(n => W.EXPORT_FILE.test(n)) && !["data/tweets.js", "messages.csv", "unfollowing.json"].some(n => W.EXPORT_FILE.test(n)), "only the follower files are opened inside a ZIP");
}

section("Plan: what changes on the account");
{
  const E = (n, p, src) => W.makeEntry(n, { platform: p, sources: src }), F = "followers", G = "following";
  const sort = (entries, piles, opts) => { const s = new W.SessionEngine().init(entries, Object.assign({ layout: "swipe", tiers: W.PRESETS.quick.tiers }, opts)); for (const p of piles) s.assign(p); return s; };
  const show = (s) => Object.entries(W.buildPlan(s)).map(([p, g]) => p + ":" + W.KINDS.flatMap(k => g[k].map(i => k + " " + i.username)).join("|") + (g.cant ? "|cant " + g.cant : "")).join(";");
  const four = () => [E("mutual", "instagram", [F, G]), E("mine", "instagram", [G]), E("fan", "instagram", [F]), E("unsaid", "instagram", [])];
  ok(show(sort(four(), ["bin", "bin", "bin", "bin"])) === "instagram:unfollow mutual|unfollow mine|unfollow unsaid|remove mutual|remove fan", "letting go: unfollow who you follow, remove who follows you, assume you follow when the list didn't say");
  ok(show(sort(four(), ["t1", "t1", "t1", "t1"])) === "" && show(sort(four(), ["t3", "t3", "t3", "t3"])) === "", "keeping people, or not being sure, changes nothing");
  ok(show(sort(four(), ["t2", "t2", "t2", "t2"])) === "instagram:follow fan|follow unsaid", "follow back only touches people you don't follow yet");
  ok(show(sort(four(), ["t1", "t1", "t1", "t1"], { layout: "circles", tiers: W.PRESETS.dunbar.tiers })) === "instagram:follow fan", "with circles, followers you kept can be followed back");
  ok(show(sort([E("a", "bluesky", [F, G]), E("b", "linkedin", [F, G])], ["bin", "bin"])) === "bluesky:unfollow a|cant 1;linkedin:unfollow b", "Bluesky can't remove followers and says so; one LinkedIn removal ends both sides");

  const s = sort(four(), ["bin", "bin", "t1", "t1"]);
  W.recordApplied(s, "mutual", "unfollow"); W.recordApplied(s, "mine", "gone");
  ok(show(s) === "instagram:remove mutual", "done changes and vanished accounts drop out of the plan");
  s.putBack("mutual"); s.assign("t1");
  ok(show(s) === "instagram:follow mutual", "changing your mind about someone already unfollowed offers to follow them again");
  W.recordUndone(s, "mutual", "follow");
  ok(show(s) === "", "an undone change leaves no trace");
  const u = sort([E("nowhere", "", [])], ["bin"]);
  ok(Object.keys(W.buildPlan(u))[0] === "" && (u.platform = "threads") && W.buildPlan(u).threads.unfollow[0].href === "https://www.threads.com/@nowhere", "people from an unlabelled list wait until you say where they are");
  const key = W.buildPlan(sort([E("a", "bluesky", [G])], ["bin"])).bluesky.unfollow[0].key;
  ok(key.slice(key.indexOf(":") + 1) === "bluesky:a", "a result finds its way back to the right person");
}

section("Quick sweep + what is saved");
{
  const s = new W.SessionEngine().init([W.makeEntry("a", { platform: "bluesky", rid: "did:plc:a", note: "bio", sources: ["following"] }), W.makeEntry("b"), W.makeEntry("c")], { layout: "swipe", tiers: W.PRESETS.quick.tiers, binName: "Let go", accounts: { bluesky: { id: "did:me", handle: "me" } }, platform: "x" });
  s.assign("bin"); s.assign("t3"); s.assign("t3");
  W.recordApplied(s, "bluesky:a", "unfollow", 5);
  const same = (r) => r.layout === "swipe" && r.accounts.bluesky.id === "did:me" && r.platform === "x" && r.applied["bluesky:a"].unfollow === 5 && r.byId.get("bluesky:a").note === "bio";
  const kept = W.SessionEngine.restore(JSON.parse(JSON.stringify(s.serialize()))), filed = W.importWinnowJSON(W.exportJSON(s));
  ok(same(kept) && kept.byId.get("bluesky:a").rid === "did:plc:a", "saving keeps the layout, the account and what was applied");
  ok(same(filed), "so does a JSON export");
  ok(filed.byId.get("bluesky:a").rid === "" && !W.exportJSON(s).includes("did:plc:a"), "but a file never carries the platform's own number for someone: it could be edited to point at somebody else");
  ok(kept.undo() && kept.remaining() === 1 && kept.current().id === "c", "Undo still works after a reload");
  const rows = W.csvRows(W.exportCSV(s)), back = W.parseCSV(W.exportCSV(s));
  ok(rows[0].at(-1) === "platform" && back.entries.find(e => e.username === "a").platform === "bluesky" && W.overlapOf(back.entries.find(e => e.username === "a")) === "you follow", "CSV ends with the platform, and reads it back");
  ok(s.requeue("t3") === 2 && !s.done() && s.remaining() === 2, "a whole pile can be gone through again");
  const old = W.SessionEngine.restore({ app: "winnow", entries: [{ username: "x", id: "x", sources: ["list"] }], queue: ["x"], cursor: 0 });
  ok(old.layout === "circles" && old.demo === false && Object.keys(old.applied).length === 0, "sessions saved by rc.2 still open");
}

section("Lists from the connector window");
{
  const msg = { platform: "mastodon", account: { id: "s/1", handle: "me@s" }, following: [{ username: "a@s", rid: "s/2", name: "A", bio: "hi", last: "2024-01-02", href: "https://s/@a" }, { username: "has space" }, { username: 5 }, null], followers: [{ username: "a@s", href: "javascript:alert(1)" }] };
  const r = W.peopleFromConnector(msg), all = W.mergeEntries([{ entries: r.entries }]).entries;
  ok(all.length === 1 && W.overlapOf(all[0]) === "mutual" && all[0].rid === "s/2" && all[0].last === "2024-01-02" && all[0].href === "https://s/@a", "both lists merge; junk rows and script links don't get in");
  ok(W.peopleFromConnector(Object.assign({}, msg, { platform: "instagram" })) === null && W.peopleFromConnector(Object.assign({}, msg, { account: null })) === null && W.peopleFromConnector(null) === null, "anything without a known platform and account is ignored");
}

/* ---------------- found by the reviews of pull request 1 ---------------- */
section("A session that's only halfway");
{
  const everyone = (s) => s.tiers.reduce((n, t) => n + s.tierMembers(t.key).length, 0) + s.tierMembers("bin").length + s.keepPool.length + s.remaining();
  const s = new W.SessionEngine().init(W.makeFixture(5, 10), {}); s.assign("t1"); s.skip(); s.assign("bin"); s.assign("t2");
  const r = W.importWinnowJSON(W.exportJSON(s));
  ok(r.entries.length === 10 && r.remaining() === 7 && r.current().id === s.current().id && r.queue.at(-1) === s.queue.at(-1) && r.decisions === 3, "the JSON keeps the people you haven't got to, in the same order");
  const two = new W.SessionEngine().init(W.makeFixture(6, 8), { twoPass: true }); for (const p of ["keep", "bin", "keep", "bin"]) two.assign(p);
  const t = W.importWinnowJSON(W.exportJSON(two));
  ok(t.phase === "binary" && t.twoPass && t.keepPool.join() === two.keepPool.join() && t.current().id === two.current().id, "also in the middle of a rough sweep");
  for (const p of ["bin", "bin", "bin", "bin"]) t.assign(p);
  ok(t.phase === "full" && t.remaining() === 2 && t.assign("t4") && t.assign("t1") && t.done(), "which then goes on to the circles as usual");
  let lost = 0, order = 0, unclean = 0;
  for (let seed = 1; seed <= 60; seed++){
    const rng = W.mulberry32(seed), x = new W.SessionEngine().init(W.makeFixture(seed, 25), { twoPass: seed % 2 === 0 }), any = (a) => a[Math.floor(rng() * a.length)];
    for (let i = 0; i < 40; i++){
      const sorted = Object.keys(x.assignments), act = rng();
      if (act < 0.12) x.skip(); else if (act < 0.27) x.undo(); else if (act < 0.35 && sorted.length) x.putBack(any(sorted)); else if (act < 0.38) x.requeue(any(["t1", "t2"])); else if (act < 0.4 && x.tierMembers("t1").length > 1) x.setRanking("t1", x.tierMembers("t1").reverse(), "drag"); else x.assign(x.phase === "binary" ? any(["keep", "bin"]) : any(["t1", "t2", "t3", "t4", "bin"]));
      if (everyone(x) !== 25) lost++;
      const back = W.importWinnowJSON(W.exportJSON(x)), saved = W.SessionEngine.restore(JSON.parse(JSON.stringify(x.serialize())));
      if (everyone(back) !== 25 || everyone(saved) !== 25) lost++;
      for (const y of [back, saved]) if ((x.current() || {}).id !== (y.current() || {}).id || x.phase !== y.phase) order++;
    }
    const all = seed % 2 === 1; while (x.undo());
    if (all && (x.queue.join() !== x.entries.map((e) => e.id).join() || x.cursor || Object.keys(x.assignments).length || Object.keys(x.rankings).length)) unclean++;
  }
  ok(!lost && !order, "2,400 random sessions, saved and exported at every step: everyone is always somewhere, and the same card is next");
  ok(!unclean, "and pressing Undo until it stops brings back the untouched list, in its first order");
  const one = W.exportJSON(s, "t1"), o = W.importWinnowJSON(one);
  ok(/^\uFEFF?username,display_name,profile_url,tier,rank,/.test(W.exportCSV(s)), "Winnow's own CSV is recognised by its first line, which the import screen goes by");
  ok(o.entries.length === 1 && o.tierMembers("t1").length === 1 && o.tiers.length === 4 && W.csvRows(W.exportCSV(s, "bin")).length === 2 && W.csvRows(W.exportCSV(s)).length === 4, "one pile can be exported by itself");
}

section("Saving on this device");
{
  /* st.no = the database refuses to open, st.full = every write is aborted, as when the disk is full */
  const idb = (st) => ({ open(){
    const r = {};
    setTimeout(() => {
      if (st.no){ r.error = new Error("refused"); r.onerror(); return; }
      r.result = { createObjectStore(){}, transaction(name, mode){
        const tx = {}, ops = [], q = (op) => { const rq = {}; ops.push(() => { rq.result = op(); }); return rq; };
        tx.objectStore = () => ({ get: (k) => q(() => st.data.get(k)), put: (v, k) => { const c = structuredClone(v); return q(() => { st.data.set(k, c); }); }, delete: (k) => q(() => { st.data.delete(k); }) });
        setTimeout(() => { if (st.full && mode === "readwrite"){ tx.error = new Error("QuotaExceededError"); if (tx.onabort) tx.onabort(); } else { ops.forEach((op) => op()); tx.oncomplete(); } }, st.slow || 0);
        return tx;
      } };
      r.onupgradeneeded(); r.onsuccess();
    });
    return r;
  } });
  const local = (st) => ({ getItem: (k) => { if (st.lno) throw new Error("denied"); return st.l.has(k) ? st.l.get(k) : null; }, setItem: (k, v) => { if (st.lno) throw new Error("denied"); st.l.set(k, v); }, removeItem: (k) => { if (st.lno) throw new Error("denied"); st.l.delete(k); } });
  const fresh = (o) => { const st = Object.assign({ data: new Map(), l: new Map() }, o); return [st, W.makeStore(() => idb(st), () => local(st))]; };
  const slowly = (p) => Promise.race([p, new Promise((r) => setTimeout(() => r("never answered"), 2000))]);
  {
    const [st, x] = fresh();
    ok(await slowly(x.set("k", { n: 1 })) === true && (await x.get("k")).n === 1 && st.l.size === 0, "saved in the database, and read back");
    st.full = true; const second = await slowly(x.set("k", { n: 2 }));
    ok(second === true && st.data.get("k").n === 1 && (await slowly(x.get("k"))).n === 2, "a full database falls back to the second store, and the newer copy is the one that opens");
    st.full = false; await x.set("k", { n: 3 });
    ok((await x.get("k")).n === 3 && st.l.size === 0, "back to one copy as soon as the database works again");
    st.slow = 40; const slow = x.set("k", { n: 4 }); await new Promise((r) => setTimeout(r, 10)); st.slow = 0; const wiped = await slowly(x.del("k")); await slow;
    ok(wiped === true && st.data.size === 0 && st.l.size === 0 && await x.get("k") === undefined, "a wipe right after a slow save leaves nothing behind");
  }
  {
    const [, x] = fresh({ slow: 40 }), s = new W.SessionEngine().init(["a", "b", "c"].map((n) => W.makeEntry(n)), {}); s.assign("t1");
    const first = x.set("k", { n: 1 }), second = x.set("k", s.serialize()); s.assign("t2"); await first; await second;
    const r = W.SessionEngine.restore(await x.get("k"));
    ok(r.cursor === 1 && Object.keys(r.assignments).join() === "a" && r.undoStack.length === 1, "a save holds the list as it was when it was asked for, even if you swiped on while it waited");
  }
  {
    const [st, x] = fresh({ no: true });
    ok(await slowly(x.set("k", { n: 1 })) === true && (await x.get("k")).n === 1, "no database at all: the second store does the job");
    ok(await x.del("k") === false && st.l.size === 0, "a wipe the database didn't confirm isn't reported as done");
    st.no = false; ok(await x.set("k", { n: 5 }) && st.data.get("k").n === 5, "a database that refused once is tried again");
    st.lno = true; st.full = true;
    ok(await slowly(x.set("k", { n: 6 })) === false, "and when nothing can save, it says so");
  }
}

section("Names that could be mistaken");
{
  const E = (n, p, href, name) => W.makeEntry(n, { platform: p, href, displayName: name || "" }), link = (e) => W.linkFor(e.platform, e);
  ok(link(E("fern", "x", "https://x.com/moss")) === "https://x.com/fern" && link(E("fern", "instagram", "https://evil.example/fern")) === "https://www.instagram.com/fern/", "a link in a file that leads to somebody else isn't used");
  ok(link(E("Fern", "github", "https://github.com/fern")) === "https://github.com/fern" && link(E("fern", "bluesky", "https://bsky.app/profile/did:plc:abc")) === "https://bsky.app/profile/fern", "one that leads to the same person is");
  ok(link(E("fern@social.example", "mastodon", "https://web.social.example/@fern")) === "https://web.social.example/@fern" && link(E("fern@social.example", "mastodon", "https://evil.example/@fern")) === "https://social.example/@fern", "Mastodon: a subdomain of their own server is fine, another server isn't");
  ok(E("fern", "mastodon", "https://social.example/@fern").username === "fern@social.example" && E("fern", "mastodon", "https://social.example/@moss").username === "fern", "and a name without its server gets it from the link, if the link is theirs");
  const n = E("12345", "x"), a = W.parseExport("following.js", 'window.YTD.following.part0 = [{"following":{"accountId":"12345","userLink":"https://x.com/moss"}}]').entries[0];
  ok(W.nameOf(n) === "@12345" && link(n) === "https://x.com/12345" && W.nameOf(a) === "X account 12345" && link(a).endsWith("/intent/user?user_id=12345"), "X: a handle made of digits isn't an account number, and the other way round");
  const odd = ["constructor", "__proto__", "toString"].map((x) => W.makeEntry(x)), s = new W.SessionEngine().init(odd, {});
  ok(s.tierMembers("t1").length === 0 && s.current().id === "constructor" && s.assign("t1") && s.assign("bin") && s.assign("t1") && s.done(), "nobody is sorted before you've seen them, whatever they're called");
  s.setRanking("t1", ["tostring", "constructor"], "drag");
  const back = [W.importWinnowJSON(W.exportJSON(s)), W.SessionEngine.restore(JSON.parse(JSON.stringify(s.serialize())))];
  ok(back.every((r) => r.tierMembers("t1").join() === "tostring,constructor" && r.tierMembers("bin").join() === "__proto__"), "and they survive saving and exporting");
  ok(W.makeEntry("a", { platform: "constructor" }).platform === "" && W.peopleFromConnector({ platform: "toString", account: { id: "1", handle: "h" }, following: [{ username: "a" }] }) === null, "a made-up platform name is no platform");
  const strange = ["a", "x".repeat(60), "\u05e9\u05dc\u05d5\u05dd_\u05e2\u05d5\u05dc\u05dd", "e\u0301mile", "\u0440aypal", "paypal", "\ud83e\udd9e.fan"], st = new W.SessionEngine().init(W.parsePaste(strange.join("\n")).entries, {});
  while (!st.done()) st.assign("t1");
  const names = st.entries.map((e) => e.username).join(), again = [W.importWinnowJSON(W.exportJSON(st)).entries, W.parseCSV(W.exportCSV(st)).entries];
  ok(st.entries.length === 7 && st.entries[3].username === "\u00e9mile" && again.every((x) => x.map((e) => e.username).join() === names), "one letter, sixty letters, right-to-left, accents, look-alikes and emoji all survive import and export, and look-alikes stay two people");
}

section("Several people on one line");
{
  const read = (t) => { const r = W.parsePaste(t); return r.entries.map((e) => e.username + (e.displayName ? "=" + e.displayName : "")).join("|") + " /" + r.errors.length + (r.entries.length + r.errors.length === r.total ? "" : " MISCOUNTED"); };
  const wrong = Object.entries({ "alice,bob": "alice|bob /0", "alice, bob; carol": "alice|bob|carol /0", "@ann @bob": "ann|bob /0", "Ann (@ann), Bob (@bob)": "ann=Ann|bob=Bob /0", "x.com/ann, x.com/bob": "ann|bob /0",
    "Garcia, Max": " /1", "Garcia,Max": " /1", "ann bob": " /1", "@ann, Ann Lee": "ann=Ann Lee /0", "alice,": "alice /0", "alice, alice": "alice /1",
    "90.skid": "90.skid /0", "1. ann": "ann /0", "2) bob": "bob /0", "3)carol": "carol /0", "12345": "12345 /0", "https://www.instagram.com/p/abc": " /1" }).filter(([t, want]) => read(t) !== want).map(([t]) => t + " → " + read(t));
  ok(!wrong.length, "lists, tags, links and surnames are told apart, and what isn't clear is reported" + (wrong.length ? " — " + wrong.join("; ") : ""));
  const doc = W.docxTextFromXml('<w:p><w:r><w:t>@fern</w:t><w:br/><w:t>@moss</w:t></w:r></w:p><w:p><w:r><w:t>@wren</w:t><w:tab/><w:t>Wren Ash</w:t></w:r></w:p><w:p><w:r><w:t>&amp;lt;b&amp;gt; (@tag)</w:t></w:r></w:p>');
  ok(doc === "@fern\n@moss\n@wren\tWren Ash\n&lt;b&gt; (@tag)", "Word: a line break starts a new person, a tab doesn't, and codes are decoded once");
}

section("Orders, undo and pace");
{
  const s = new W.SessionEngine().init(["a", "b", "c", "d"].map((x) => W.makeEntry(x)), {}); while (!s.done()) s.assign("t1");
  s.setRanking("t1", ["c", "a", "b", "d"], "drag"); s.putBack("c"); s.assign("t2");
  const rows = W.csvRows(W.exportCSV(s)).slice(1).map((r) => r[0] + r[3][0] + r[4]).join();
  ok(s.rankOf("t1", "a") === 1 && s.rankOf("t1", "c") === null && s.rankedIds("t1").length === 3 && rows === "aI1,bI2,dI3,cC", "someone who moved to another circle leaves no gap in the order");
  s.undo(); s.undo(); ok(s.assignments.c === "t1" && s.rankOf("t1", "c") === 1, "taking them out can be undone, back to their old place");
  s.duels.t1 = { ids: ["a", "b", "c", "d"], placed: 2, lo: 0, hi: 1 }; s.clearRanking("t1"); s.undo();
  ok(s.rankedIds("t1").length === 4 && s.duelsLeft("t1").placed === 2, "clearing an order can be undone, along with the duels in progress");
  const j = W.importWinnowJSON(W.exportJSON(s)).duelsLeft("t1");
  ok(j.placed === 2 && j.lo === 0 && j.hi === 1 && j.ids.join() === "a,b,c,d", "duels in progress are in the JSON");
  s.putBack("a"); s.assign("bin");
  const left = s.duelsLeft("t1");
  ok(left === null || (left.placed < 2 ? false : left.ids.length === 3), "and adapt when someone has left the circle");

  const five = ["a", "b", "c", "d", "e"], q = new W.SessionEngine().init(five.map((n) => W.makeEntry(n)), {}); while (!q.done()) q.assign("t1");
  const at = () => { const l = q.duelsLeft("t1"); return l && [l.ids.join(""), l.placed, l.lo, l.hi].join(); }, half = { ids: five, placed: 3, lo: 0, hi: 1 };
  q.duels.t1 = half; q.setRanking("t1", ["a", "b", "c"], "duel-partial", half);
  ok(at() === "abcde,3,0,1" && q.rankedIds("t1").join("") === "abc", "stopping duels halfway keeps the order so far, and how far the next person had got");
  q.undo(); ok(at() === "abcde,3,0,1" && !q.rankedIds("t1").length, "which can be undone");
  q.setRanking("t1", five, "drag"); ok(at() === null && !q.duels.t1, "an order made another way ends the duels");

  const cut = (gone) => { const x = new W.SessionEngine().init(["a", "b", "c", "d", "e"].map((n) => W.makeEntry(n)), {}); while (!x.done()) x.assign("t1"); x.duels.t1 = { ids: ["a", "b", "c", "d", "e"], placed: 3, lo: 0, hi: 1 }; if (gone){ x.putBack(gone); x.assign("t2"); } const l = x.duelsLeft("t1"); return [l.ids.join(""), l.placed, l.lo, l.hi].join(); };
  ok(cut() === "abcde,3,0,1" && cut("e") === "abcd,3,0,1", "a duel carries on in the middle of placing someone");
  ok(cut("a") === "bcde,2,0,2" && cut("d") === "abce,3,0,3", "but starts that person again when somebody they were compared with has left, or they have themselves");

  const F = "followers", G = "following", P = (id, src) => W.makeEntry(id, { platform: "bluesky", sources: src }), p = new W.SessionEngine().init([P("mine", [G]), P("fan", [F]), P("odd", [])], {});
  const now = (id) => W.relationOf(p, p.byId.get("bluesky:" + id)).iFollow, clean = (id) => !p.applied["bluesky:" + id];
  W.recordApplied(p, "bluesky:mine", "unfollow"); W.recordUndone(p, "bluesky:mine", "follow");
  W.recordApplied(p, "bluesky:fan", "follow"); W.recordUndone(p, "bluesky:fan", "unfollow");
  ok(now("mine") && clean("mine") && !now("fan") && clean("fan"), "undoing a run puts things back as the list had them");
  /* what the connector reports back, one change at a time */
  p.applied = {}; const says = (more) => W.takeResult(p, Object.assign({ type: "result", session: p.startedAt, key: "unfollow:bluesky:mine", kind: "unfollow", status: "done" }, more));
  ok(!says({ session: p.startedAt - 1 }) && !says({ session: 0 }) && !says({ session: undefined }) && !Object.keys(p.applied).length, "a result for a list you've put away isn't written into this one");
  ok(!says({ key: "unfollow:bluesky:nobody" }) && !says({ key: "bluesky" }) && !says({ key: undefined }) && !says({ kind: "block" }) && !says({ status: "failed" }) && !Object.keys(p.applied).length, "nor is one about nobody on it, a change Winnow doesn't know, or one that failed");
  ok(says() && p.applied["bluesky:mine"].unfollow > 0 && says({ type: "undone", kind: "follow" }) && !p.applied["bluesky:mine"], "one that's yours is, and taking it back clears it");
  ok(says({ status: "already" }) && p.applied["bluesky:mine"].unfollow > 0 && says({ status: "gone" }) && p.applied["bluesky:mine"].gone > 0, "so are 'it was like that already' and 'the account is gone'");
  const file = JSON.parse(W.exportJSON(p)); file.startedAt = p.startedAt = 5;
  ok(W.importWinnowJSON(JSON.stringify(file)).startedAt !== 5, "a file you load is a list of its own, whatever it says, so no result for the list before it lands there");
  p.applied = {};
  W.recordApplied(p, "bluesky:mine", "unfollow"); W.recordApplied(p, "bluesky:mine", "follow"); W.recordUndone(p, "bluesky:mine", "unfollow");
  ok(!now("mine") && p.applied["bluesky:mine"].unfollow > 0, "and undoing the second of two runs goes back to after the first");

  const real = Date.now; let t = 1.7e12;
  try {
    Date.now = () => t; const x = new W.SessionEngine().init(W.makeFixture(4, 40), {});
    for (let i = 0; i < 11; i++){ x.assign("t1"); t += 2000; }
    t += 10 * 3600e3; for (let i = 0; i < 11; i++){ x.assign("t1"); t += 2000; }
    ok(Math.round(x.stats().perMin) === 30 && x.stats().projectedMin < 1, "a night's sleep between two swipes doesn't count as slow swiping (" + x.stats().perMin.toFixed(1) + " a minute)");
  } finally { Date.now = real; }
}

section("Service worker");
{
  const src = fs.readFileSync(path.join(__dirname, "..", "sw.js"), "utf8"), on = {}, gone = [], names = ["winnow-v" + W.WINNOW_VERSION + " /Winnow/", "winnow-v1.0.0-rc.2", "winnow-v1.0.9 /Winnow/", "winnow-v1.0.9 /other/", "notes-v1"];
  compileFunction(src, ["self", "caches"], { filename: "sw.js" })({ addEventListener: (k, fn) => { on[k] = fn; }, registration: { scope: "https://me.example/Winnow/" }, location: { origin: "https://me.example" }, clients: { claim(){} } },
    { keys: async () => names, delete: async (k) => { gone.push(k); } });
  let done; on.activate({ waitUntil: (p) => { done = p; } }); await done;
  ok(gone.join() === "winnow-v1.0.0-rc.2,winnow-v1.0.9 /Winnow/", "an update clears out this copy's old files, and nothing that belongs to another page");
  const files = JSON.parse(/const ASSETS = (\[[^\]]*\])/.exec(src)[1]);
  ok(files.length > 4 && files.every((x) => fs.existsSync(path.join(__dirname, "..", x))), "every file it promises to keep is really there (one missing file stops the whole install)");
}

/* ---------------- found by going through the plan and the guide again ---------------- */
section("Gaps between the plan and the app");
{
  const person = (u, text) => '<div class="x"><div><a target="_blank" href="https://www.instagram.com/' + u + '">' + (text || u) + "</a></div><div>Jan 01, 2024 10:00 am</div></div>";
  const page = (...people) => "<html><head><style>a{color:red}</style></head><body><main>" + people.join("") + '<a href="https://www.instagram.com/p/abc">a post</a><a href="https://help.instagram.com/1">Help</a><a href="https://evil.example/instagram.com/x">x</a></main></body></html>';
  const r = W.parseExport("connections/followers_and_following/followers_1.html", page(person("fern.glade"), person("_u/moss_field"), person("quill"), person("Fern.Glade")));
  ok(r.entries.map((e) => e.id).join() === "fern.glade,moss_field,quill" && r.role === "followers" && r.entries.every((e) => W.overlapOf(e) === "follows you"), "Instagram as a web page: everyone on it, and which list they're from");
  ok(r.errors.length === 1 && /duplicate/.test(r.errors[0].reason) && r.entries.length + r.errors.length === r.total, "someone listed twice is reported, and the count adds up");
  ok(W.parseInstagramHTML(page(person("fern", '<img src="x">'), person("fern"))).entries.length === 1 && W.parseInstagramHTML(page(person("fern", '<img src="x">'), person("fern"))).errors.length === 0, "a picture and a name that lead to the same person are one person");
  const none = W.parseExport("following.html", page());
  ok(none.entries.length === 0 && /ask for JSON/.test(none.errors[0].reason), "a page without a list says so, and what to ask for instead");
  const t0 = performance.now(); W.parseInstagramHTML("<a ".repeat(2e5)); W.parseInstagramHTML('<a href="https://instagram.com/'.repeat(5e4)); W.parseInstagramHTML("<a " + 'href="'.repeat(1e5));
  ok(performance.now() - t0 < 3000, "a broken page doesn't freeze Winnow");

  const fb = W.parseExport("your_friends.json", '{"friends_v2":[{"name":"Ann Lee","timestamp":1},{"name":"Ann Lee","timestamp":2},{"name":"Bo Ash","timestamp":3}]}');
  ok(fb.entries.length === 2 && fb.errors.length === 1 && /second friend called “Ann Lee”/.test(fb.errors[0].reason) && fb.entries.length + fb.errors.length === fb.total, "two Facebook friends with one name: the second is reported, not dropped in silence");

  const s = new W.SessionEngine().init(["a", "b", "c", "d", "e"].map((x) => W.makeEntry(x)), {}); for (const p of ["t1", "t1", "bin", "t1"]) s.assign(p);
  s.putBack("c"); ok(s.current().id === "c" && s.remaining() === 2, "someone you put back is the very next card, not the last");
  s.assign("t1"); ok(s.current().id === "e", "and after them it goes on where you were");
  s.assign("bin"); s.setRanking("t1", ["d", "c", "b", "a"], "drag"); s.setRanking("t1", ["a", "b"], "topk");
  const a = s.undo(); ok(a.kind === "rank" && a.tierKey === "t1" && s.rankedIds("t1").join() === "d,c,b,a" && s.rankings.t1.method === "drag", "saving an order can be undone, back to the order before it");
  s.undo(); ok(!s.rankings.t1 && s.tierMembers("t1").length === 4, "and the first order back to none");
  s.setRanking("t1", ["d", "a"], "topk"); ok(s.requeue("t1") === 4 && s.remaining() === 4 && !s.tierMembers("t1").length, "going through a circle again");
  s.add([W.makeEntry("late")]); const q = s.undo();
  ok(q.kind === "requeue" && s.tierMembers("t1").join() === "d,a,b,c" && s.queue.at(-1) === "late" && s.remaining() === 1, "can be undone too, order included, even if somebody joined the queue since");
  ok(new W.SessionEngine().init([], {}).requeue("t1") === 0 && new W.SessionEngine().init([], {}).undo() === false, "going through an empty pile leaves nothing to undo");
  ok(["dunbar", "professional"].every((k) => /\(\D+, \d{4}[;)]/.test(W.PRESETS[k].why)) && !W.PRESETS.quick.why, "the circles say where they come from");
}

/* ---------------- Maxfolio ---------------- */
section("Maxfolio: made-up people");
{
  const deal = (seed, n, from) => W.dealPeople(W.mulberry32(seed), n, from), a = deal(1, 60, 0), more = deal(2, 20, 60), star = a.filter(e => e.star);
  ok(JSON.stringify(a) === JSON.stringify(deal(1, 60, 0)) && JSON.stringify(a) !== JSON.stringify(deal(2, 60, 0)), "one seed always deals the same people, another seed deals others");
  ok(new Set(a.concat(more).map(e => e.id)).size === 80, "nobody shares an id, however long it goes on");
  ok(a.every(e => e.username && e.job && e.note && e.pay && !e.platform && !e.href && !e.rid && !e.sources.length), "nobody has a platform, a link or an account, so there's nothing a swipe could change");
  ok(star.length === 12 && star.every(e => e.username === "SentientToaster7" && !e.bait) && new Set(star.slice(0, 6).map(e => e.note)).size === 6 && star[6].note === star[0].note, "every fifth card is the same toaster, with a six-part story");
  const bait = a.filter(e => e.bait).length;
  ok(bait > 8 && bait < 30, "some posts are bait, most aren't (" + bait + " of 60)");
  const pools = ["first", "last", "title", "at", "pay", "says", "bait", "intro", "role", "topic", "closing", "task", "species", "wants", "fan", "reply"];
  ok(pools.every(k => W.MX[k].length >= 10 && new Set(W.MX[k]).size === W.MX[k].length && W.MX[k].every(s => s && s === s.trim())) && W.MX.says.length > 120,
    "every list has ten lines or more and none twice, and there are " + W.MX.says.length + " things to say");
  const plain = a.filter(e => !e.star), profiles = plain.filter(e => W.MX.intro.some(s => e.note.startsWith(s + " "))).length, lines = new Set(plain.map(e => e.note)).size;
  ok(profiles > 5 && profiles < 30 && lines > 42, "some say who they are, most say what they think, and hardly anyone says the same (" + profiles + " profiles, " + lines + " different lines from 48 people)");
  const heard = a.filter(e => e.reply).length, mutual = a.filter(e => e.mutual).length;
  ok(a.every(e => e.task && e.species && e.wants && !!e.reply === !!e.fan) && heard > 15 && heard < 45 && mutual > 6 && mutual < 32,
    "each has a first task, a species and a wish; about half would get a reply and a third are a match (" + heard + " and " + mutual + " of 60)");
  ok(star.every(e => /Toaster/.test(e.species) && /toasters/.test(e.task)), "the toaster stays a toaster, whatever you do with it");
  const s = new W.SessionEngine().init(a.slice(0, 5), W.PRESETS.maxfolio); s.assign("t2"); s.add(more.slice(0, 3));
  ok(s.demo && s.layout === "swipe" && s.remaining() === 7 && s.byId.get("mx60") === more[0] && s.queue.at(-1) === "mx62", "more people can join the back of the queue");
  ok(s.undo() && s.remaining() === 8 && s.current().id === "mx0", "and undo still works after they did");
}

section("Maxfolio: what a swipe gets back");
{
  const p = Object.assign(W.makeEntry("WobblyBagel42"), { job: "Lead Chaos Engineer at NullCorp", task: "counting pixels", mutual: true, species: "an Ethereal Space-Whale", wants: "a mutual haunting", fan: "LurkerPrime42", reply: "Agreed. Unfortunately." });
  const but = (o) => Object.assign({}, p, o);
  ok(W.saysBack(p, "t2") === "You're now Lead Chaos Engineer at NullCorp. Nobody interviewed you. First task: counting pixels." && W.saysBack(but({ job: "Sub-atomic Janitor at Spaghetti Code Co." }), "t2").startsWith("You're now Sub-atomic Janitor at Spaghetti Code Co. Nobody"),
    "a job comes with its first task, and a company that ends in a full stop doesn't get two");
  ok(W.saysBack(p, "t1") === "It's a match! @WobblyBagel42 is an Ethereal Space-Whale looking for a mutual haunting. Neither of you will ever write." && W.saysBack(but({ mutual: false }), "t1") === "",
    "a match says what it is and what it's looking for, and a connection that isn't one says nothing");
  ok(W.saysBack(p, "t3") === "“Humbled to have met @WobblyBagel42.” Posted. @LurkerPrime42 replied: “Agreed. Unfortunately.”" && W.saysBack(but({ fan: "", reply: "" }), "t3") === "“Humbled to have met @WobblyBagel42.” Posted. Nobody saw it.",
    "a post gets one stranger's reply, or nobody sees it");
  ok(W.saysBack(p, "bin") === "" && W.saysBack(p, null) === "", "passing, or asking for someone else, gets nothing back");
  const all = W.dealPeople(W.mulberry32(7), 40, 0).flatMap(e => ["t1", "t2", "t3"].map(k => W.saysBack(e, k)));
  ok(all.every(s => !/undefined|null|NaN|  |\.\./.test(s)) && all.filter(Boolean).length > 80, "whoever is dealt, no answer has a hole in it (" + all.filter(Boolean).length + " answers from 40 people)");
  ok(W.readingTime("Nothing to undo.") === 2600 && W.readingTime("x".repeat(150)) === 9000, "a long answer stays up long enough to read: 60 ms a letter, and never under 2.6 seconds");
  /* five people in a row: take a job, connect, ask for someone else, pass, take another job, and then take it all back */
  const s = new W.SessionEngine().init(["a", "b", "c", "d", "e"].map((n, i) => Object.assign(W.makeEntry(n), { job: "job " + i })), W.PRESETS.maxfolio), held = [W.jobHeld(s)];
  const then = (...steps) => { for (const step of steps) s[step[0]](step[1]); held.push(W.jobHeld(s)); };
  then(["assign", "t2"]); then(["assign", "t1"], ["skip"], ["assign", "bin"]); then(["assign", "t2"]); then(["undo"]); then(["undo"], ["undo"], ["undo"]); then(["undo"]);
  ok(held.join("|") === "|job 0|job 0|job 4|job 0|job 0|", "the job you hold is the last one you took and haven't taken back, whatever else you did in between (" + held.map((j) => j || "none").join(", ") + ")");
}

section("Maxfolio: the Normalcy Meter");
{
  const P = W.PATTERNS;
  const wrong = P.filter(p => { const m = new W.Meter(), hits = []; for (let i = 1; i <= 100; i++){ const t = m.count([p.on]); if (t && t.id === p.id) hits.push(i); } return hits.join() !== String(p.at); });
  ok(P.length === 8 && !wrong.length, "each of the eight is caught once, at its own count" + (wrong.length ? " — " + wrong.map(p => p.id) : ""));
  ok(P.every(p => p.name && p.felt && p.how && p.but && /\(\d{4}\)/.test(p.src)), "each says what you did, how it works, what's fair to say against that, and who found it");
  const m = new W.Meter(); m.n = { people: 39, jobs: 3 };
  const got = [m.count(["people", "jobs"]), m.count(["people"]), m.count(["people"]), m.count(["people"])].map(t => t && t.id);
  ok(["credential-theatre", "infinite-scroll", "social-comparison"].every((id) => got.indexOf(id) >= 0) && got[3] === null, "when several are due they come one at a time");
  const said = [0, 1, 4, 8].map(n => { const v = new W.Meter(); v.seen = P.slice(0, n).map(p => p.id); return v.verdict(); });
  ok(/haven't tripped/.test(said[0]) && /1 of 8/.test(said[1]) && /4 of 8. None of them were hidden/.test(said[2]) && /8 of 8. Every one was labelled/.test(said[3]), "the verdict follows the count");
  const c = (e, pile) => W.countsFor(e, pile).join();
  ok(c({}, "t1") === "people" && c({}, "t2") === "people,jobs" && c({}, "t3") === "people,posts" && c({}, null) === "people,refreshes" && c({ star: true }, "bin") === "people,creator", "each kind of swipe counts towards its own trick");
  ok(c({ bait: true }, "t1") === "people,bait" && c({ bait: true }, "bin") === "people" && c({ bait: true }, null) === "people,refreshes", "passing on bait, or asking for someone else, isn't taking it");
}

section("Maxfolio: when you post");
{
  const T = "2023-05-06T07:08", sec = Date.UTC(2023, 4, 6, 7, 8) / 1000, words = "never read";
  const at = (name, data) => W.postTimes(name, typeof data === "string" ? data : JSON.stringify(data)).map(t => new Date(t).toISOString().slice(0, 16)).join();
  const wrong = Object.entries({
    X: at("data/tweets.js", "window.YTD.tweets.part0 = " + JSON.stringify([{ tweet: { full_text: words, created_at: "Sat May 06 07:08:00 +0000 2023" } }])),
    "X, ending in a semicolon": at("data/tweets.js", "window.YTD.tweets.part0 = " + JSON.stringify([{ tweet: { full_text: words, created_at: "Sat May 06 07:08:00 +0000 2023" } }]) + ";\n"),
    Instagram: at("content/posts_1.json", [{ media: [{ creation_timestamp: sec }, { creation_timestamp: sec + 90 }], title: words }]),
    "Instagram, several pictures": at("content/posts_1.json", [{ creation_timestamp: sec, media: [{ creation_timestamp: sec - 9000 }, { creation_timestamp: sec - 9000 }] }]),
    Facebook: at("posts/your_posts_1.json", [{ timestamp: sec, data: [{ post: words }] }]),
    TikTok: at("user_data_tiktok.json", { Activity: { "Video Browsing History": { VideoList: [{ Date: "2022-01-01 00:00:00" }] } }, Video: { Videos: { VideoList: [{ Date: "2023-05-06 07:08:00" }] } } }),
    "TikTok, newer": at("user_data_tiktok.json", { "Your Activity": { "Watch History": { VideoList: [{ Date: "2022-01-01 00:00:00" }] } }, Post: { Posts: { VideoList: [{ Date: "2023-05-06 07:08:00" }] } } }),
    Mastodon: at("outbox.json", { type: "OrderedCollection", orderedItems: [{ type: "Create", published: T + ":00Z", object: { content: words, published: "2020-01-01T00:00:00Z" } }] }),
    Reddit: at("posts.csv", "id,permalink,date,body\nabc,/r/x,2023-05-06 07:08:00 UTC,\"never, read\""),
    LinkedIn: at("Shares.csv", 'Date,ShareLink,ShareCommentary\n2023-05-06 07:08:00,https://x.example,"never\n read"')
  }).filter(([, got]) => got !== T);
  ok(!wrong.length, "one time per post from seven platforms, and never what you watched" + (wrong.length ? " — " + JSON.stringify(wrong) : ""));
  ok(at("posts_1.json", [{ creation_timestamp: 5 }, { creation_timestamp: 9e9 }, { creation_timestamp: "soon" }, null, "x", {}]) === "" && at("a.csv", "id,name\n1,x") === "", "times that can't be real are left out");
  ok(["data/tweets.js", "data/tweets-part1.js", "data/tweet.js", "x/content/posts_1.json", "posts/your_posts__check_ins__photos_and_videos_1.json", "user_data_tiktok.json", "outbox.json", "posts.csv", "comments.csv", "Shares.csv"].every(n => W.POST_FILE.test(n))
    && !["data/direct-messages.js", "messages/inbox/a/message_1.json", "data/like.js", "saved_posts.csv", "Connections.csv", "data/deleted-tweets.js"].some(n => W.POST_FILE.test(n)), "inside a ZIP, only your own posts are opened: no messages, likes or saves");
  const s = W.postStats([new Date(2019, 0, 5, 3, 30), new Date(2019, 5, 5, 4, 59), new Date(2022, 1, 1, 5, 0)].map(Number));
  ok(s.n === 3 && s.night === 2 && s.hours[3] === 1 && s.hours[4] === 1 && s.hours[5] === 1 && s.hours.length === 24, "midnight to 5 am ends at 4:59");
  ok(JSON.stringify(s.years) === '[["2019",2],["2020",0],["2021",0],["2022",1]]' && s.from < s.to, "years you didn't post show up as empty, not missing");
}

await connectorTests(ok, section);

section("Content-Security-Policy");
{
  ok(C.CONNECT_VERSION === W.WINNOW_VERSION && fs.readFileSync(path.join(__dirname, "..", "sw.js"), "utf8").includes('"winnow-v' + W.WINNOW_VERSION + '"'), "all three files carry version " + W.WINNOW_VERSION);
  const zipped = PAGES.reduce((n, p) => n + gzipSync(fs.readFileSync(path.join(__dirname, "..", p))).length, 0);
  ok(zipped < 150000, "both pages together fit the plan's budget of 150 KB gzipped (" + (zipped / 1000).toFixed(1) + " KB)");
  ok(!/connect-src/.test(html.slice(0, 1500)) && !/\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\b/.test(html.slice(html.indexOf("<script>"))), "index.html has no way to use the network, and no code that tries");
  ok(!/<link[^>]*manifest/.test(html), "and it doesn't ask for its manifest before the script knows whether it's on a web address");
  for (const page of PAGES){
    const r = inspect(page);
    ok(r.ok, page + " allows only its own script and its own styles, by hash");
    ok(["<script>", "<style>"].every((tag) => !inspect(page, r.raw.replace(tag, tag + " ")).ok), "and one more space in either would be noticed");
    ok(!/'unsafe-/.test(r.raw) && !/\sstyle=["']|setAttribute\(["']style/.test(r.raw), page + " has no 'unsafe-inline', and no style attributes, which would need it");
    ok(!/\.(inner|outer)HTML\s*\+?=(?!=)(?!\s*"";)|insertAdjacentHTML|document\.write/.test(r.raw), page + " never turns text into markup");
  }
}

console.log("\n========================================");
console.log("  " + pass + " passed · " + fail + " failed");
console.log("========================================");
process.exit(fail ? 1 : 0);

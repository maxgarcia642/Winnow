#!/usr/bin/env node
/* Winnow test suite — zero dependencies. Runs the CORE block extracted verbatim
   from index.html, so the tests exercise exactly what ships (single source of truth).
   Covers the automated slice of the PM plan's gate protocols (Sections 9.1, 9.7). */
"use strict";
import fs from "node:fs";
import path from "node:path";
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
const factory = new Function(CORE + `
  return { WINNOW_VERSION, mulberry32, clamp, arrayMove, csvEscape, makeEntry, mergeEntries, overlapOf,
           parsePaste, csvRows, parseCSV, parseInstagramJSON, roleFromFilename,
           zipHasSupport, zipEntries, zipExtract, docxTextFromXml, makeFixture, PRESETS, CADENCES,
           SessionEngine, worstInsertCost, expectedInsertCost, worstCaseTotal, expectedTotal,
           DuelRun, duelConsistent, RANK_THRESHOLDS, rankMethodsFor, exportCSV, exportJSON, importWinnowJSON,
           safeHref, PLATFORMS, KINDS, verbOf, stepsFor, profileUrl, profileFromUrl, nameOf, wrapPoints, withPlatform, EXPORT_FILE, parseExport, fixMeta,
           peopleFromConnector, relationOf, buildPlan, recordApplied, forgetApplied,
           PATTERNS, Meter, dealPeople, countsFor, POST_FILE, postTimes, postStats };
`);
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
  s.restoreFromBin(first.id);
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
    let estSum = 0, actSum = 0;
    for (let seed = 1; seed <= 8; seed++){
      const ids = Array.from({ length: 30 }, (_, i) => "p" + i);
      const d0 = new W.DuelRun(ids);
      estSum += d0.estimateInitial();
      const { d } = scriptedRun(30, seed + 100);
      actSum += d.comparisons;
    }
    const ratio = estSum / actSum;
    ok(Math.abs(ratio - 1) <= 0.10, "initial estimate within 10% of actuals (ratio " + ratio.toFixed(3) + ")");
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
  const rankedLines = t1lines.filter(l => /,([1-9]|10),/.test("," + l.split(",")[4] + ","));
  // robust parse instead:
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
  const ents = W.zipEntries(buf);
  ok(ents.length === 1 && ents[0].name === name && ents[0].method === 0, "central directory parsed");
  const data = await W.zipExtract(buf, ents[0]);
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
  const de = W.zipEntries(dz)[0];
  const dt = new TextDecoder().decode(await W.zipExtract(dz, de));
  ok(de.method === 8 && W.parseInstagramJSON(dt, "").entries[0].username === "deflated_person", "compressed (deflate) entry inflated and parsed");
  ok(W.roleFromFilename(de.name) === "following", "role comes from the file, not from the followers_and_following folder");
  const win = new Uint8Array(dz.slice(0)); for (const at of [30, dl.length + 46]) for (let i = 0; i < dn.length; i++) if (win[at + i] === 0x2f) win[at + i] = 0x5c;
  ok(W.EXPORT_FILE.test(W.zipEntries(win.buffer)[0].name) && W.EXPORT_FILE.test(de.name), "a ZIP made by Windows PowerShell has backslashes in its names, and works too");
}

section("Fixes since rc.2");
{
  const demo = W.mergeEntries([{ entries: W.makeFixture(42, 120), roles: [] }]).entries;
  ok(["mutual", "follows you", "you follow"].every(k => demo.some(e => W.overlapOf(e) === k)), "demo people keep their followers/following marks when merged");
  ok(W.mergeEntries([{ entries: [W.makeEntry("x")], roles: [] }]).entries[0].sources.join() === "list", "someone from an unlabelled list is marked as such");

  const s = new W.SessionEngine().init(W.makeFixture(3, 3), {});
  const first = s.current().id;
  s.assign("bin"); s.assign("t1"); s.assign("t1");
  s.restoreFromBin(first); s.undo();
  ok(s.done() && s.assignments[first] === "bin" && s.queue.length === 3, "undoing a restore takes the person back out of the queue");

  const titled = W.parseInstagramJSON(JSON.stringify({ relationships_following: [{ title: "title_person", string_list_data: [{ href: "https://www.instagram.com/_u/title_person", timestamp: 1 }] }] }), "");
  ok(titled.entries[0].username === "title_person" && titled.entries[0].displayName === "" && titled.role === "following", "username read from the title in newer exports");
  const linked = W.parseInstagramJSON(JSON.stringify([{ title: "", string_list_data: [{ href: "https://www.instagram.com/only.link" }] }]), "followers");
  ok(linked.entries[0].username === "only.link", "username read from the link when nothing else has it");
  const inZip = (n) => W.EXPORT_FILE.test(n);
  ok(["following.json", "a/following_1.json", "followers_2.json"].every(inZip) && !["close_friends.json", "following_hashtags.json", "followers.html"].some(inZip), "numbered following files are found, look-alikes are not");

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
  s.restoreFromBin("mutual"); s.assign("t1");
  ok(show(s) === "instagram:follow mutual", "changing your mind about someone already unfollowed offers to follow them again");
  W.forgetApplied(s, "mutual", "unfollow");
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
  const same = (r) => r.layout === "swipe" && r.accounts.bluesky.id === "did:me" && r.platform === "x" && r.applied["bluesky:a"].unfollow === 5 && r.byId.get("bluesky:a").rid === "did:plc:a" && r.byId.get("bluesky:a").note === "bio";
  ok(same(W.SessionEngine.restore(JSON.parse(JSON.stringify(s.serialize())))), "saving keeps the layout, the account and what was applied");
  ok(same(W.importWinnowJSON(W.exportJSON(s))), "so does a JSON export");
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
  const s = new W.SessionEngine().init(a.slice(0, 5), W.PRESETS.maxfolio); s.assign("t2"); s.add(more.slice(0, 3));
  ok(s.demo && s.layout === "swipe" && s.remaining() === 7 && s.byId.get("mx60") === more[0] && s.queue.at(-1) === "mx62", "more people can join the back of the queue");
  ok(s.undo() && s.remaining() === 8 && s.current().id === "mx0", "and undo still works after they did");
}

section("Maxfolio: the Normalcy Meter");
{
  const P = W.PATTERNS;
  const wrong = P.filter(p => { const m = new W.Meter(), hits = []; for (let i = 1; i <= 100; i++){ const t = m.count([p.on]); if (t && t.id === p.id) hits.push(i); } return hits.join() !== String(p.at); });
  ok(P.length === 8 && !wrong.length, "each of the eight is caught once, at its own count" + (wrong.length ? " — " + wrong.map(p => p.id) : ""));
  ok(P.every(p => p.name && p.felt && p.how && p.but && /\(\d{4}\)/.test(p.src)), "each says what you did, how it works, what's fair to say against that, and who found it");
  const m = new W.Meter(); m.n = { people: 39, jobs: 3 };
  const got = [m.count(["people", "jobs"]), m.count(["people"]), m.count(["people"]), m.count(["people"])].map(t => t && t.id);
  ok(got.slice(0, 3).sort().join() === "credential-theatre,infinite-scroll,social-comparison" && got[3] === null, "when several are due they come one at a time");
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
  for (const page of PAGES){
    const r = inspect(page);
    ok(r.ok, page + " allows only its own script, by hash");
    ok(!/script-src[^;"]*'unsafe-inline'/.test(r.raw), page + " has no 'unsafe-inline' for scripts");
  }
}

console.log("\n========================================");
console.log("  " + pass + " passed · " + fail + " failed");
console.log("========================================");
process.exit(fail ? 1 : 0);

#!/usr/bin/env node
/* SPDX-License-Identifier: MIT
   Opens the real pages in a real browser, goes through a whole session, connects a made-up account, loads made-up export files, and counts every
   request on the way, the service worker's included (guide, chapter 20). Needs Chrome, Edge or Chromium, and nothing else.
     node tests/browser.mjs
     CHROME=/path/to/chrome      if it isn't in the usual place
     AXE=/path/to/axe.min.js     also run axe-core's accessibility rules on every screen it comes to, in light and in dark
     PATIENCE=4                  wait four times as long, on a busy computer */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PATIENCE = +process.env.PATIENCE || 1;
const axe = process.env.AXE ? fs.readFileSync(process.env.AXE, "utf8") : "";
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0, failed = 0;
function ok(cond, name, got){
  if (cond){ passed++; console.log("  ✓ " + name); }
  else { failed++; console.log("  ✗ FAIL: " + name + (got === undefined ? "" : "\n      got: " + JSON.stringify(got))); }
}

const inFolders = ["ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA"].filter((k) => process.env[k])
  .flatMap((k) => ["Google\\Chrome\\Application\\chrome.exe", "Microsoft\\Edge\\Application\\msedge.exe"].map((p) => path.join(process.env[k], p)));
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ...inFolders].find((p) => fs.existsSync(p));
if (!CHROME){ console.error("No Chrome, Edge or Chromium found. Set CHROME to its path."); process.exit(2); }

/* the folder on a web address, because a service worker only runs on one */
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const server = http.createServer((req, res) => {
  const file = path.join(root, new URL(req.url, "http://localhost").pathname.replace(/^\/$/, "/index.html")), type = TYPES[path.extname(file)];
  if (path.dirname(file) !== root || !type || !fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": type }).end(fs.readFileSync(file));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const site = "http://localhost:" + server.address().port + "/";

/* GitHub, played by this file: two public lists of made-up people, and a follow button. The browser hands these answers to the connector whenever it asks
   api.github.com. So the page runs as it is, under its own policy, and nothing leaves this computer. */
const TOKEN = "github_pat_" + "a".repeat(30);
const hub = { me: "fern-dev", following: ["ada-moss", "bram-quill", "cleo-reed"], followers: ["cleo-reed", "dov-alder"], changes: [] };
function answer({ method, url, headers }){
  const at = new URL(url).pathname, me = "/users/" + hub.me, who = at.replace("/user/following/", ""), people = (names) => [200, names.map((login) => ({ login }))];
  if (method === "OPTIONS") return [204];
  if (at === me + "/following") return people(hub.following);
  if (at === me + "/followers") return people(hub.followers);
  if (at !== me && headers.Authorization !== "Bearer " + TOKEN) return [401, { message: "Requires authentication" }];
  if (at === me || at === "/user") return [200, { login: hub.me, following: hub.following.length, followers: hub.followers.length }];
  if (who === at || !/^(PUT|DELETE)$/.test(method)) return [404, { message: "Not Found" }];
  hub.changes.push((method === "PUT" ? "follow " : "unfollow ") + who);
  hub.following = hub.following.filter((n) => n !== who).concat(method === "PUT" ? who : []);
  return [204];
}

/* ---------------- the browser, over its DevTools protocol ---------------- */
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "winnow-test-")), downloads = path.join(dir, "downloads");
const child = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + dir, "--no-first-run", "--no-default-browser-check", "--disable-extensions",
  "--disable-component-extensions-with-background-pages", "--disable-component-update", "--disable-sync", "--disable-gpu", "--mute-audio", "--disable-features=Translate,MediaRouter,OptimizationHints",
  "--disable-background-networking", "--window-size=1000,860", "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost", "about:blank"], { stdio: "ignore" });
const giveUp = setTimeout(() => finish(new Error("the whole run took too long")), 240000 * PATIENCE);
let ws, tab, home, count = 0, asked = 0;      // tab: the window being used, home: the first one. asked: how often a page wanted to know if you really mean to leave
const waiting = new Map(), sessions = new Map(), requests = [], errors = [];      // sessions: id -> { type, targetId, openerId }
/* every question gets an answer or an error, so nothing can wait forever */
const send = (method, params, sessionId) => new Promise((yes, no) => {
  const id = ++count, late = setTimeout(() => { waiting.delete(id); no(new Error(method + ": no answer")); }, 30000 * PATIENCE);
  waiting.set(id, { yes, no, method, late }); ws.send(JSON.stringify({ id, method, params: params || {}, sessionId }));
});

async function finish(error){
  clearTimeout(giveUp);
  if (error) ok(false, error.message);
  if (ws && ws.readyState === 1) send("Browser.close").catch(() => {});
  for (let i = 0; i < 40 && child.exitCode === null; i++) await pause(100);
  /* on Windows, stopping only the first process would leave the others running */
  if (child.exitCode === null) process.platform === "win32" ? spawnSync(path.join(process.env.SystemRoot || "C:\\Windows", "System32", "taskkill.exe"), ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" }) : child.kill("SIGKILL");
  server.close();
  for (let i = 0; i < 20; i++){ await pause(250); try { fs.rmSync(dir, { recursive: true, force: true }); break; } catch (e){} }      // Windows lets go of the files a moment later
  console.log("\n  " + passed + " passed · " + failed + " failed");
  process.exit(failed ? 1 : 0);
}
async function until(what, test, ms){
  for (const end = Date.now() + (ms || 20000) * PATIENCE;;){
    const v = await test(); if (v) return v;
    if (Date.now() > end) throw new Error("waited too long for " + what);
    await pause(30);
  }
}
async function connect(){
  const file = path.join(dir, "DevToolsActivePort");
  await until("the browser to start", () => fs.existsSync(file) && fs.readFileSync(file, "utf8").includes("\n"), 30000);
  const [port, where] = fs.readFileSync(file, "utf8").trim().split("\n");
  ws = new WebSocket("ws://127.0.0.1:" + port + where.trim());
  await new Promise((yes, no) => { ws.onopen = yes; ws.onerror = no; });
  ws.onmessage = ({ data }) => {
    const d = JSON.parse(data), p = d.params;
    if (d.id){ const w = waiting.get(d.id); waiting.delete(d.id); clearTimeout(w?.late); if (w) d.error ? w.no(new Error(w.method + ": " + d.error.message)) : w.yes(d.result); return; }
    if (d.method === "Target.attachedToTarget"){
      /* it waits until we're listening, so not even its first request is missed */
      sessions.set(p.sessionId, p.targetInfo);
      const github = { patterns: [{ urlPattern: "https://api.github.com/*" }] };
      for (const m of ["Network.enable", "Runtime.enable", "Log.enable", "Page.enable", "Fetch.enable", "Runtime.runIfWaitingForDebugger"]) send(m, m === "Fetch.enable" ? github : {}, p.sessionId).catch(() => {});
    }
    if (d.method === "Target.detachedFromTarget") sessions.delete(p.sessionId);
    /* our own tab, the windows it opens and every worker. The browser has pages of its own open, which are not our business. */
    const from = sessions.get(d.sessionId); if (!from || (d.sessionId !== home && !from.openerId && !/worker|iframe/.test(from.type))) return;
    if (d.method === "Network.requestWillBeSent" && !/^(data|blob):/.test(p.request.url)) requests.push({ by: from.openerId ? "connector" : from.type, url: p.request.url });
    if (d.method === "Fetch.requestPaused"){
      const [responseCode, body] = answer(p.request), allow = { origin: "*", methods: "GET, PUT, DELETE", headers: "accept, authorization, x-github-api-version" };
      send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode, responseHeaders: Object.entries(allow).map(([k, value]) => ({ name: "access-control-allow-" + k, value })),
        body: body && Buffer.from(JSON.stringify(body)).toString("base64") }, d.sessionId).catch(() => {});
    }
    if (d.method === "Page.javascriptDialogOpening"){ asked++; send("Page.handleJavaScriptDialog", { accept: true }, d.sessionId).catch(() => {}); }
    if (d.method === "Runtime.exceptionThrown") errors.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
    if (d.method === "Runtime.consoleAPICalled" && p.type === "error") errors.push(p.args.map((a) => a.value || a.description).join(" "));
    if (d.method === "Log.entryAdded" && p.entry.level === "error") errors.push(p.entry.text);
  };
  await send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: downloads });
  await send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true });
}

/* ---------------- one tab ---------------- */
const cmd = (method, params) => send(method, params, tab);
async function ev(expression){
  const r = await cmd("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text) + " in " + expression.slice(0, 120));
  return r.result.value;
}
const see = (expression) => until(expression, () => ev(expression).catch(() => false));
const showing = (id) => see("document.getElementById('screen-" + id + "').matches('.active')");
const words = (sel) => ev("document.querySelector(" + JSON.stringify(sel) + ").innerText");
const up = () => ev("getComputedStyle(document.querySelector('#toast')).display");      // "block" while a notice is on the screen
const look = (scheme) => cmd("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }, { name: "prefers-color-scheme", value: scheme }] });
async function open(url){ await cmd("Page.navigate", { url }); await pause(100); await see("document.readyState === 'complete' && location.href === " + JSON.stringify(url)); }
/* the icon and the manifest come a moment after the page: wait for a second of silence */
async function quiet(){ for (let n = -1; n !== requests.length;){ n = requests.length; await pause(1000 * PATIENCE); } }
/* a css selector, or "=Text" for the first button on screen that starts with it. Something lying on top of it counts as not there. */
async function click(what){
  const find = what[0] === "=" ? "[...document.querySelectorAll('button')].find((b) => b.offsetParent && b.innerText.trim().startsWith(" + JSON.stringify(what.slice(1)) + "))" : "document.querySelector(" + JSON.stringify(what) + ")";
  const at = await until("a way to press " + what, () => ev("(() => { const e = " + find + "; if (!e || !e.offsetParent || e.disabled) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return e.contains(document.elementFromPoint(x, y)) ? { x, y } : null; })()").catch(() => null));
  for (const type of ["mousePressed", "mouseReleased"]) await cmd("Input.dispatchMouseEvent", Object.assign({ type, button: "left", clickCount: 1 }, at));
}
const type = (text) => cmd("Input.insertText", { text });      // into the box that has the focus
const choose = (sel, value) => ev("(() => { const s = document.querySelector(" + JSON.stringify(sel) + "); s.value = " + JSON.stringify(value) + "; s.dispatchEvent(new Event('change', { bubbles: true })); })()");
const CODES = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Escape: 27, Enter: 13, " ": 32, z: 90 };
async function key(k){ for (const type of ["rawKeyDown", "keyUp"]) await cmd("Input.dispatchKeyEvent", { type, key: k, code: k === " " ? "Space" : k, windowsVirtualKeyCode: CODES[k] }); }
/* a key that should bring up the next card, or the next pair */
async function next(k, sel, screen){ const was = await words(sel); await key(k); await see("document.querySelector('#screen-" + screen + ".active') === null || document.querySelector(" + JSON.stringify(sel) + ").innerText !== " + JSON.stringify(was)); }

/* Everything a screen reader can land on needs a name it can say. 320 pixels is a small phone, and also what 400 % zoom leaves of a laptop:
   nobody should have to scroll sideways there (WCAG 1.4.10). axe-core knows the rest of the rules a machine can check. */
async function sweep(where){
  const { nodes } = await cmd("Accessibility.getFullAXTree");
  const bare = nodes.filter((n) => !n.ignored && /^(button|textbox|spinbutton|combobox|checkbox|switch|link|heading|image|dialog|DisclosureTriangle)$/.test(n.role?.value) && !(n.name?.value || "").trim()).map((n) => n.role.value);
  ok(!bare.length, where + ": everything has a name", bare);
  const usual = await ev("innerWidth");
  await cmd("Emulation.setDeviceMetricsOverride", { width: 320, height: 640, deviceScaleFactor: 1, mobile: false }); await see("innerWidth === 320");
  const over = await ev("[document.documentElement, ...document.querySelectorAll('.modal')].filter((e) => e.scrollWidth > e.clientWidth).flatMap((e) => [e.scrollWidth + ' pixels in ' + e.clientWidth, ...[...e.querySelectorAll('*')].filter((x) => x.offsetParent && x.getBoundingClientRect().right > e.getBoundingClientRect().left + e.clientWidth + 1).slice(0, 4).map((x) => x.id || x.className || x.tagName)])");
  await cmd("Emulation.clearDeviceMetricsOverride"); await see("innerWidth === " + usual);
  ok(!over.length, where + ": fits a screen 320 pixels wide", over);
  if (!axe) return;
  if (!(await ev("typeof axe === 'object'"))) await ev(axe + "\n;0");
  for (const scheme of ["light", "dark"]){
    await look(scheme);
    const found = await ev("axe.run(document, { preload: false, resultTypes: ['violations'], rules: { 'target-size': { enabled: true } } }).then((r) => r.violations.map((v) => v.id + ' (' + v.impact + '): ' + v.nodes.slice(0, 4).map((n) => n.target.join(' ')).join(' | ')))");
    ok(!found.length, where + ", " + scheme + ": nothing for axe-core to report", found);
  }
}

/* What a screen reader is given to say: the text in the live regions, as the browser passes it on. The last thing heard comes back either way. */
async function hears(...parts){
  let said = "";
  await until("it to be said", async () => {
    const { nodes } = await cmd("Accessibility.getFullAXTree"), by = new Map(nodes.map((n) => [n.nodeId, n]));
    const text = (n) => !n ? "" : n.role?.value === "StaticText" ? n.name?.value || "" : (n.childIds || []).map((id) => text(by.get(id))).join("");
    said = nodes.filter((n) => !n.ignored && n.properties?.some((p) => p.name === "live" && p.value.value === "polite")).map(text).join(" | ");
    return parts.every((p) => said.includes(p));
  }, 3000).catch(() => {});
  return { all: parts.every((p) => said.includes(p)), said, parts };
}

/* Every phone has a font of its own, and the font decides how many lines things take. "mobile" because a phone's scroll bar takes no room.
   Maxfolio names its font on the body, so the font is changed there as well. The screen stays 375 pixels wide afterwards.
   row = buttons that have to stand side by side on each of them, where there are any. */
async function smallPhones(what, piles, row){
  for (const [width, height] of [[360, 640], [375, 553]]){
    await cmd("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: true }); await see("innerWidth === " + width);
    for (const [font, name] of [["", "this computer's font"], ["Verdana, 'DejaVu Sans', sans-serif", "a wide font"]]){
      await ev("(() => { for (const e of [document.documentElement, document.body]) e.style.setProperty('--font', " + JSON.stringify(font) + "); dispatchEvent(new Event('resize')); scrollTo(0, 0); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))); })()");
      const below = await ev("[...document.querySelectorAll('#legend button')].filter((b) => b.getBoundingClientRect().bottom > innerHeight).map((b) => b.innerText)");
      ok(!below.length, "on a phone of " + width + " by " + height + ", " + what + " and " + (piles || "all five piles") + " are on the screen together, in " + name, below);
      if (row) ok(await ev("(() => { const b = [...document.querySelectorAll(" + JSON.stringify(row) + ")].filter((x) => x.getClientRects().length).map((x) => x.getBoundingClientRect()); return b.length > 1 && b.every((x) => x.top < b[0].bottom); })()"), "and the buttons above the card share one row there");
    }
    await ev("for (const e of [document.documentElement, document.body]) e.style.removeProperty('--font')");
  }
}

try {
  await connect();
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  home = tab = await until("a tab", () => ([...sessions].find(([, t]) => t.targetId === targetId) || [])[0]);
  await look("light");

  console.log("\n== Opened from disk ==");
  const disk = pathToFileURL(path.join(root, "index.html")).href, folder = disk.replace("index.html", "");
  await open(disk); await quiet();
  const loaded = requests.length;
  ok(loaded > 0 && requests.every((r) => r.url.startsWith(folder)), "it only asks for its own files (" + loaded + ")", requests);
  await click("=Got it"); await click("#demobtn"); await click("#startbtn"); await showing("triage");
  for (const k of ["ArrowRight", "ArrowLeft", "ArrowUp"]) await next(k, "#statbar", "triage");
  ok(requests.length === loaded, "and for nothing while you sort", requests.slice(loaded));
  ok(!errors.length, "no errors in the console", errors); errors.length = 0;

  console.log("\n== On a web address, first visit ==");
  let from = requests.length;
  await open(site);
  ok(asked === 1, "leaving with three people sorted and nothing saved asks first", asked);
  let worker; await until("the service worker", async () => (worker = await ev("navigator.serviceWorker.getRegistration().then((r) => (r && (r.installing || r.waiting || r.active) || { state: 'not there yet' }).state)")) === "activated").catch((e) => { throw new Error(e.message + ": " + worker); });
  await quiet();
  const first = requests.slice(from), outside = first.filter((r) => !r.url.startsWith(site));
  ok(first.some((r) => r.by === "page") && first.some((r) => r.by === "service_worker"), "requests are counted, the service worker's too (" + first.length + ")", first);
  ok(!outside.length, "every one of them asks for Winnow's own files", outside);
  const app = await cmd("Page.getAppManifest");
  ok(app.url === site + "manifest.webmanifest" && !app.errors.length, "here the browser finds the manifest, and no mistakes in it", app);
  await sweep("Welcome"); await key("Escape"); await sweep("Start screen");

  console.log("\n== A whole session ==");
  from = requests.length;
  await click("#helpbtn"); await see("document.querySelector('#modalback.open')"); await sweep("Help"); await key("Escape");
  await click("#demobtn");
  await choose("#presetsel", "dunbar");
  const edges = await ev("[...document.querySelectorAll('#tierpreview .cell')].map((c) => getComputedStyle(c).borderLeftColor)");
  ok(edges.length === 5 && new Set(edges).size === 5, "five piles, each with its own colour", edges);
  await click("#startbtn"); await showing("triage"); await sweep("Cards");
  await smallPhones("the card");
  /* there the card fills the screen's width. Hold it to the right, look, and bring it back. */
  const card = await ev("(() => { scrollTo(0, 0); const r = document.querySelector('.tiercard').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.7 }; })()");
  const hold = (type, by) => cmd("Input.dispatchMouseEvent", { type, x: card.x + by, y: card.y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
  await hold("mousePressed", 0); for (const by of [40, 80, 150]) await hold("mouseMoved", by);
  const label = await ev("(() => { const e = document.querySelector('#hint-r'), r = e.getBoundingClientRect(); e.style.pointerEvents = 'auto'; const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); e.style.pointerEvents = ''; return top === e && r.right <= innerWidth && getComputedStyle(e).opacity === '1' ? e.innerText : 'hidden behind ' + (top && top.className); })()");
  for (const by of [80, 0]) await hold("mouseMoved", by); await hold("mouseReleased", 0);
  await cmd("Emulation.clearDeviceMetricsOverride"); await see("innerWidth !== 375");
  ok(label === "Active", "while you drag a card you can read where it would go", label);
  ok(/^0 \/ 120/.test(await words("#statbar")), "and bringing it back sorts nobody", await words("#statbar"));
  const one = await words(".tiercard .uname");
  for (let i = 0; i < 120; i++){
    if (i === 1){ const h = await hears(one + " → ", " · 1 of 120. Next: " + await words(".tiercard .uname")); ok(h.all, "a screen reader hears where someone went, and who is next", h); }
    await next(i < 8 ? "ArrowLeft" : i < 28 ? "ArrowUp" : i < 90 ? "ArrowRight" : " ", "#statbar", "triage"); if (i !== 49) continue;
    await see("document.querySelector('#modalback.open')"); await sweep("The question about saving");
    await key("ArrowRight"); await see("!document.querySelector('#modalback.open')");
    ok(/^50 \/ 120/.test(await words("#statbar")), "after 50 people it asks about saving; an arrow key says not now, and sorts nobody", await words("#statbar"));
  }
  await showing("results"); await sweep("Results");

  await click("=Rank"); await showing("reorder"); await sweep("Order by dragging");
  const names = "[...document.querySelectorAll('#reolist li')].map((l) => l.querySelector('bdi').innerText)", before = await ev(names);
  await click("#reolist li:nth-child(1) .step:nth-of-type(2)");
  const after = await ev(names);
  ok(after[0] === before[1] && after[1] === before[0], "↓ moves the first one down a place", after);
  /* the same without seeing it: grab, move, change your mind, then do it after all */
  const n = after.length, steps = []; await ev("document.querySelector('#reolist .handle').focus()");
  for (const [k, ...says] of [[" ", " grabbed. Position 1 of " + n], ["ArrowDown", ", position 2 of " + n], ["Escape", "Move cancelled. ", " back at position 1."]]){ await key(k); steps.push(await hears(after[0], ...says)); }
  ok(steps.every((h) => h.all), "ordering by keyboard: a screen reader hears the grab, the move and the way back", steps.filter((h) => !h.all));
  ok((await ev(names)).join() === after.join(), "and Escape puts everyone back", await ev(names));
  /* an Escape does one thing. The one that puts a grabbed row back leaves a notice where it is, and the next one closes it */
  for (const k of [" ", "ArrowDown"]) await key(k);
  await ev("toast('A notice with nothing to press.', null, null, 60000)"); await key("Escape");
  const stayed = (await ev(names)).join() === after.join() && await up(); await key("Escape");
  ok(stayed === "block" && await up() === "none", "an Escape that puts a row back leaves a notice alone, and the next Escape closes it", stayed);
  for (const k of [" ", "ArrowDown", "ArrowDown", " "]) await key(k);
  const drop = await hears(after[0], " dropped at position 3 of " + n), now = await ev(names);
  ok(drop.all && now[2] === after[0] && now[0] === after[1], "dropping two places further down is said, and done", [drop, now]);
  await click("#reodone"); await showing("results");

  await click("=Rank"); await click("=Quick duels"); await showing("duel"); await sweep("Duels");
  const two = await hears("Left: " + await words("#duel-a bdi"), "Right: " + await words("#duel-b bdi"), " placed."); ok(two.all, "in a duel it hears both names, and how far you are", two);
  let choices = 0; const duel = () => next(choices++ % 3 ? "ArrowLeft" : "ArrowRight", ".duelpair", "duel"), most = async () => (await words("#duelprog")).match(/at most (\d+)/)[1];
  while (choices < 12) await duel();
  const left = await most(); await click("#duelstop"); await showing("results"); await click("=Carry on duels"); await showing("duel");
  ok(await most() === left && left < 69 - 12 + 1, "duels stopped after 12 choices carry on where they were, with at most " + left + " to go", await most());
  while (await ev("!!document.querySelector('#screen-duel.active')")) await duel();
  ok(choices > 19 && choices <= 69, "20 people ordered in " + choices + " choices, never more than 69");

  await click("=Rank"); await showing("topk"); await click("=＋ pick"); await click("=＋ pick"); await sweep("Top picks");
  await click("#topkdone"); await showing("results");
  await ev("[...document.querySelectorAll('.tierblock')].find((b) => /top 2/.test(b.innerText)).querySelectorAll('button').forEach((b) => { if (b.innerText === 'Re-rank') b.click(); })"); await showing("topk");
  const unsaved = "orderUnsaved()", same = await ev(unsaved); await choose("#kval", "1");
  ok(!same && await ev(unsaved), "asking for fewer top picks is a change, so closing the tab would ask first"); await click("#topkcancel"); await showing("results");

  await click("#dlcsv");
  const csv = await until("the CSV", () => { const f = fs.existsSync(downloads) && fs.readdirSync(downloads).find((n) => n.endsWith(".csv")); return f && fs.readFileSync(path.join(downloads, f), "utf8"); });
  const ranked = csv.trim().split(/\r?\n/).slice(1).filter((l) => /,\d+,/.test(l)).length;
  ok(csv.trim().split(/\r?\n/).length === 121 && ranked === 30, "the CSV has all 120 people, and a rank for the 30 who were ordered", ranked);

  await click("#mxswitch"); await showing("maxfolio"); await sweep("Maxfolio");
  await ev("toast('A notice with nothing to press.')"); await key("Escape");
  ok(await up() === "none", "Esc closes a notice on a screen without cards, too");
  await click("#mxdeal"); await showing("triage"); await sweep("Maxfolio card");
  /* a swipe gets an answer. It's heard, it stays up long enough to read, and it leaves when the next person is passed over */
  const mine = await ev("(() => { const e = S.current(); return { job: e.job, task: e.task }; })()");
  await key("ArrowUp"); const answer = await hears("You're now " + mine.job, "Nobody interviewed you. First task: " + mine.task + ".");
  ok(answer.all, "in Maxfolio a screen reader hears the job you took, and what it starts with", answer.said);
  ok(await ev("(() => { const s = document.querySelector('#statbar'); return s.innerText.endsWith(" + JSON.stringify("you're now " + mine.job) + ") && s.scrollWidth <= s.clientWidth; })()"), "and the line above the card says whose job it is now, in full where there's room", await words("#statbar"));
  await pause(2700); ok(await up() === "block", "the answer is still up when a short notice would be gone, because it takes longer to read", await words("#toast"));
  await key("ArrowLeft"); await see("S.decisions === 2"); ok(await up() === "none", "and it's gone once you pass on the next person, so it never speaks for the wrong one");
  /* the longest name, job, pay and line there are, labelled as bait, when that job is already yours and the line above the card says so */
  await ev("(() => { const e = S.current(), long = (a) => a.reduce((x, y) => y.length > x.length ? y : x); e.username = long(MX.first) + long(MX.last) + '88'; practice.job = e.job = e.displayName = long(MX.title) + ' at ' + long(MX.at); e.task = long(MX.task); e.pay = long(MX.pay); e.note = long(MX.says) + ' ' + long(MX.bait); e.bait = true; practice.meter.seen.push('engagement-bait'); renderCard(); })()");
  await smallPhones("Maxfolio's longest name, job, pay and line", "all four piles", "#screen-triage .spread .row button");
  /* there, what a swipe gets back lies across the top edge of the card: in front of no pile and no name, however long it is. The line above the card grows with the new job, and the piles stay where they are */
  await ev("practice.job = ''; renderCard()"); await key("ArrowUp"); await see("S.decisions === 3 && getComputedStyle(document.querySelector('#toast')).display === 'block'");
  const stands = await ev("(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(), t = r('#toast'); return { top: Math.round(t.top), bottom: Math.round(t.bottom), card: Math.round(r('.tiercard').top), name: Math.round(r('.tiercard .uname').top), bar: Math.round(r('.bar').bottom), below: [...document.querySelectorAll('#legend button')].filter((b) => b.getBoundingClientRect().bottom > innerHeight).length, x: t.x + t.width / 2, y: t.y + t.height / 2, said: document.querySelector('#toast').innerText.length }; })()");
  ok(stands.top >= stands.bar && stands.bottom > stands.card && stands.bottom <= stands.name && !stands.below, "on a phone, what a swipe gets back lies across the top edge of the next card at its longest, clear of the title bar and the name, and every pile is still on the screen", stands);
  for (const type of ["mousePressed", "mouseReleased"]) await cmd("Input.dispatchMouseEvent", { type, button: "left", clickCount: 1, x: stands.x, y: stands.y });
  ok(await up() === "none", "and a tap sends it away");
  await key("ArrowDown"); await see("S.decisions === 4 && getComputedStyle(document.querySelector('#toast')).display === 'block'"); await key("Escape");
  ok(await up() === "none", "and so does Escape, for anyone who isn't tapping");
  /* Z takes a swipe back, and in Maxfolio its job and its answer go with it: first the post, then a job taken in its place, then every swipe before */
  const held = async (job) => { const line = await words("#statbar"); return job ? line.endsWith("you're now " + job) : !line.includes("you're now"); }, longJob = await ev("practice.job");
  await key("z"); await see("S.decisions === 3"); await key("ArrowUp"); await see("S.decisions === 4 && getComputedStyle(document.querySelector('#toast')).display === 'block'");
  await key("z"); await see("S.decisions === 3");
  ok(await up() === "none" && await held(longJob), "Z takes a job back in Maxfolio and its answer with it, and the line above the card says the job before it again", await words("#statbar"));
  await key("z"); await see("S.decisions === 2"); const firstJob = await held(mine.job);
  await key("z"); await see("S.decisions === 1"); await key("z"); await see("S.decisions === 0");
  ok(firstJob && await held(""), "and so on back to the first job, and then to none", await words("#statbar"));
  /* the fourth job is the one a trick is named for. Its answer waits until that has been read */
  await ev("practice.meter.n.jobs = 3"); await key("ArrowUp"); await see("!!openModal");
  const named = await words("#modalbody h2"), waits = await up(); await key("Escape"); await see("!openModal && getComputedStyle(document.querySelector('#toast')).display === 'block'");
  ok(named === "Credential theatre" && waits === "none" && (await words("#toast")).includes("First task: " + mine.task + "."), "when a trick is named for a swipe, the swipe's answer waits until that has been read", [named, waits, await words("#toast")]);
  await cmd("Emulation.clearDeviceMetricsOverride"); await see("innerWidth !== 375");
  await click("#mxswitch"); await showing("results");
  ok(/120/.test(await words("#resstats")), "the list is back after Maxfolio", await words("#resstats"));
  ok(requests.length === from, "not one request in the whole session", requests.slice(from));
  ok(!errors.length, "no errors in the console", errors);

  console.log("\n== The browser enforces it ==");
  const refused = (code) => ev("new Promise((done) => { addEventListener('securitypolicyviolation', (e) => done(e.effectiveDirective), { once: true }); " + code + "; setTimeout(() => done('nothing stopped it'), 3000); })");
  ok(await refused("fetch('https://example.com/').catch(() => {})") === "connect-src", "a request to somewhere else is refused");
  ok(await refused("const s = document.createElement('script'); s.textContent = 'window.gotIn = 1'; document.head.append(s)") === "script-src-elem" && !(await ev("window.gotIn")), "so is a script that isn't Winnow's own");
  ok(await refused("const s = document.createElement('style'); s.textContent = 'body { opacity: 0 }'; document.head.append(s)") === "style-src-elem" && await ev("getComputedStyle(document.body).opacity") === "1", "and so are foreign styles");
  errors.length = 0;

  console.log("\n== The connector, on its own ==");
  from = requests.length;
  await open(site + "connect.html"); await sweep("Connector");
  ok(requests.slice(from).every((r) => r.url.startsWith(site)), "it asks nobody anything until you do", requests.slice(from));

  console.log("\n== An account: load, sort, change, undo ==");
  from = requests.length;
  await open(site); await click("[data-connect=github]");
  const connector = await until("the connector's window", () => ([...sessions].find(([, t]) => t.openerId === targetId) || [])[0]), title = (t) => see("document.querySelector('h1').innerText.startsWith(" + JSON.stringify(t) + ")");
  tab = connector; await look("light"); await see("document.querySelector('#handle')"); await sweep("Connector, whose lists");
  await type(hub.me); await key("Enter"); await title("Sent 4 people"); await sweep("Connector, lists sent");
  tab = home; await see("/^4 people/.test(document.querySelector('#startcount').innerText)"); await click("#startbtn"); await showing("triage");
  const wish = { "ada-moss": "ArrowLeft", "dov-alder": "ArrowUp" };
  for (let i = 0; i < 4; i++) await next(wish[(await words(".tiercard .uname")).replace(/[^\w-]/g, "")] || "ArrowRight", "#statbar", "triage");
  await showing("results"); await sweep("What would change"); await click("=Apply 2 changes");
  tab = connector; await title("Sign in"); await sweep("Connector, sign-in"); await click("#pw"); await type(TOKEN); await click("=Sign in");
  await title("Ready to change"); await sweep("Connector, before");
  ok(!hub.changes.length, "nothing has changed before you say so", hub.changes);
  const made = (...these) => hub.changes.length === these.length && these.every((c) => hub.changes.includes(c));
  await click("#go"); await title("Done"); await sweep("Connector, after");
  ok(made("unfollow ada-moss", "follow dov-alder"), "then exactly the two changes you picked are made", hub.changes);
  const kept = await ev("JSON.stringify([document.documentElement.outerHTML, { ...localStorage }, { ...sessionStorage }, document.cookie])");
  ok(kept.length > 1000 && !kept.includes(TOKEN), "the sign-in is neither on the page nor in the browser's storage");
  hub.changes = []; await click("=Undo 2 changes"); await title("Undone");
  ok(made("follow ada-moss", "unfollow dov-alder"), "and both are taken back again", hub.changes);
  await click("=Disconnect and close").catch(() => {});      // it can be gone before it answers
  await until("the connector to close", () => !sessions.has(connector)); tab = home;
  const asks = requests.slice(from).filter((r) => !r.url.startsWith(site));
  ok(asks.length && asks.every((r) => r.by === "connector" && r.url.startsWith("https://api.github.com/")), "only the connector went online, and only to GitHub (" + asks.length + " requests)", asks);
  ok(!errors.length, "no errors in either console", errors); errors.length = 0;

  console.log("\n== Files from two exports, all at once ==");
  from = requests.length; await open(site);
  const insta = (...names) => names.map((value) => ({ string_list_data: [{ value, href: "https://www.instagram.com/" + value, timestamp: 1.6e9 }] }));
  const files = {
    "following.json": JSON.stringify({ relationships_following: insta("ada.moss", "bram.quill") }),
    "followers_1.json": JSON.stringify(insta("bram.quill", "cleo.reed")),
    "Connections.csv": "First Name,Last Name,URL,Email Address,Company,Position,Connected On\nDr. Fern-Marguerite,Alder-Quillfeather of Lower Mossbridge on the Long and Winding River,https://www.linkedin.com/in/fern-alder,,"
      + "The Long Way Round Press and Allotment Society of Lower Mossbridge,Printer of small books and large maps of places that do not exist,05 Mar 2021\n" };
  await ev("(() => { const box = document.querySelector('#fileinput'), all = new DataTransfer(); for (const [name, text] of Object.entries(" + JSON.stringify(files) + ")) all.items.add(new File([text], name)); box.files = all.files; box.dispatchEvent(new Event('change')); })()");
  await see("document.querySelectorAll('#importlog > *').length >= 3");
  ok(/^4 people/.test(await words("#startcount")), "three files make four people, and whoever is in two of them is there once", await words("#importlog"));
  await choose("#presetsel", "dunbar"); await click("#startbtn"); await showing("triage");
  while (!/Fern/.test(await words(".tiercard"))) await next("ArrowRight", "#statbar", "triage");
  await sweep("A card with a link to the profile");
  await smallPhones("a card with a long name and job"); await cmd("Emulation.clearDeviceMetricsOverride");
  ok(requests.slice(from).every((r) => r.url.startsWith(site)), "and nobody was asked about any of them", requests.slice(from));

  console.log("\n== A platform nobody can connect to ==");
  from = requests.length;
  await open(site); await ev("document.querySelector('#pastebox').value = '@ada.moss\\n@bram.quill'"); await choose("#listrole", "following"); await choose("#listplat", "threads"); await click("#pastebtn");
  await click("#startbtn"); await showing("triage"); for (let i = 0; i < 2; i++) await next("ArrowLeft", "#statbar", "triage");
  await showing("results"); await click("=Go through 2 on Threads"); await showing("guided"); await sweep("One profile at a time");
  ok(/Unfollow/.test(await words("#guidecard")) && requests.slice(from).every((r) => r.url.startsWith(site)), "it says what to press there, and opens no profile until you ask", await words("#guidecard"));

  console.log("\n== Offline ==");
  server.close(); server.closeAllConnections();
  await open(site);
  ok(await words("#appname") === "Keep the signal, gently", "Winnow still opens with the server gone");
  ok(!errors.length, "no errors in the console", errors);
  await finish();
} catch (e){ await finish(e); }

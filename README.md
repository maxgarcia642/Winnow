# Winnow

**Keep the signal. Let the noise settle — gently.** Load your own exported follower/following lists, triage every connection with a swipe or the arrow keys into four tiers you name yourself (plus a bin that keeps everything), then — optionally — rank the people within any tier. Nothing ever leaves your device. Ever. Checkably.

*Patience pays. 🦞*

## Try it in 10 seconds

Open `index.html`. That's the install. Click **"try the demo"** for 120 fictional people and take the full loop for a spin.

## Why “Winnow”

Winnowing is the ancient act of tossing threshed grain into the wind: the chaff blows aside, the grain falls back — nothing burned, only separated. That is this app, with one deliberate inversion the interface states outright: **people are never the chaff.** The noise being separated is *attention*, and every person set aside is kept whole, restorable, and never deleted. The kept-category is named “Set Aside,” not “Trash,” and binned cards drift up on the wind rather than dropping into a can — the metaphor is in the pixels, not just the name. (The name itself remains a working title pending trademark/collision clearance; see the project plan’s launch gate.)

## The privacy claim, and how to check it yourself

Winnow is a single readable HTML file with **zero dependencies and zero network egress**:

1. Open the file, then open your browser's DevTools → **Network** tab.
2. Use the app end to end: import, triage, rank, export.
3. Observe: after the initial page load, **no request ever fires**. A `Content-Security-Policy` meta tag at the top of the file *forbids* the browser from making one — this isn't a promise, it's enforced by your own browser.

The only network action in the entire app is you clicking a person's "profile ↗" link, which opens their page in a new tab and is labeled as such.

If you opt in to saving, your session is stored in this browser's local database **on your device only** (IndexedDB). One tap wipes it. Nothing is transmitted because there is nowhere to transmit it to — there is no server.

## What it does

- **Import**: Instagram export ZIP or JSON (`followers_*.json` / `following.json`), any CSV, a DOCX, or plain pasted text. Malformed lines are *reported*, never silently dropped. A structure-seeking detector survives modest export-format drift and degrades with a clear message when it can't.
- **Triage**: one card at a time. Swipe (mobile) or **← ↑ → ↓** (desktop) into four tiers · **Space** or triple-tap → bin (kept and restorable — nothing is ever deleted) · **Z** undo · **S** skip. Live pace and projected finish. Optional two-pass mode: rough keep/bin sweep first, then sort the keepers.
- **Rank (optional)**: after triage, order the people within any tier. Small tiers: drag (with a complete keyboard path). Mid tiers: drag, or quick "who's closer?" duels with the honest count shown up front and a stop-anytime exit that keeps a valid partial order. Big tiers: pick-and-order a top 10 — the rest stay comfortably unranked. The bin is never rankable. **Rankings are private, reversible, and entirely optional — a triage-only session is a complete session.**
- **Modes**: personal tiers (Dunbar-legible defaults, or the Family / Greatest Friends / Genuine Buddies / Circumstantial preset) or professional networking (Strategic / Active / Bridging-Dormant / Aspirational + contact-cadence hints in the export).
- **Export**: CSV and JSON with a per-entry `rank` field (empty = unranked). Re-importing a Winnow JSON restores everything, rankings included.
- **PWA**: served over HTTPS with the companion `sw.js` + `manifest.webmanifest`, it installs and works fully offline.

## Keyboard reference

| Key | Action |
|---|---|
| ← ↑ → ↓ | assign to tier 1–4 (labels shown in the legend) |
| Space | bin (kept) |
| Z | undo · S | skip to end |
| In ranking lists | Tab to a ⇅ handle · Space grab · ↑↓ move · Space drop · Esc cancel — or type a number in the "move to" box |
| In duels | ← left card · → right card · Z undo |

## Deploy your own

It's a static file. GitHub Pages: push this folder, enable Pages, done. No build step exists.

## Tests

```
node tests/run-tests.mjs
```

Zero-dependency. The suite extracts the CORE logic block **verbatim from `index.html`** — the tests exercise exactly what ships. 88 checks cover the parsers (including malformed-input accounting), the session engine (undo/skip/bin/restore, two-pass, serialize/restore), the ranking mathematics against the documented worst-case table, duel bounds at n=12/30/50, the **anytime-stop consistency property at every possible stop point**, estimate accuracy (±10%), tier-size routing, export fidelity (rank column, tier-then-rank ordering, bin always null), and lossless JSON re-import.

Re-check that every repository in the reference list still exists (needs only git, no token):

```
node scripts/verify-repo-links.mjs
```

## What still needs a human (release checklist)

Automated checks pass; these gate items require live humans/devices and remain open by design:
- First-ten-cards protocol with two first-time users (zero instruction)
- Device matrix pass (iOS Safari gestures, Android, VoiceOver + NVDA on the reorder flow)
- The 30-minute benchmark on a real 1,000-entry export, at least one run on mobile

## Design provenance

This tool is the artifact of a 57-page research paper and a 56-page project management plan (both in `docs/`, next to `docs/REPO_REFERENCE.md`, a verified list of 200 GitHub repositories for the roadmap and for forks). `docs/Winnow-Build-Guide.docx` explains how to build the app step by step, with tested fixes for twelve findings in rc.2. Architecture decisions are recorded in `docs/adr/`. Two worth knowing: the app is deliberately **one file with no dependencies** so the privacy claim stays auditable by reading (ADR-001), and the duel flow is binary insertion with a human comparator, bounded by the comparison mathematics in the plan's Section 7.2 (ADR-003).

## License

MIT. Fork freely — that's the point.

# Changelog

## 1.1.0-rc.1 — 2026-12-23
Winnow can now make the changes, not just the list ([ADR-004](docs/adr/ADR-004-connector.md)).

**New**
- **Connect Bluesky, Mastodon or GitHub.** A second window (`connect.html`) loads who you follow and who follows you, and after you've swiped it makes the changes: unfollow, follow back, and remove followers on Mastodon. You see the full list first. You can stop, carry on and undo. Sign-ins are held in memory and forgotten when the window closes.
- **Maxfolio, behind a switch** ([ADR-005](docs/adr/ADR-005-maxfolio.md)). Flip it in the title bar and practise on people who don't exist, in a parody network that uses eight real tricks and tells you each time one catches you. The Normalcy Meter keeps count. Most of what its people say comes from the original Maxfolio's lists, and some swipes get an answer: a first task with the job you took, one stranger's reply to a post, a match who will never write. On a phone that answer lies across the top of the next card, never in front of the piles, and a tap or Esc sends it away. Flip it back and you're where you left off; your own list isn't touched.
- **When do you post?** In Maxfolio, load an export to see the hours and years you post. Only the times are used, never the words.
- **A new look**, taken from the logo: grey, teal and a title bar, in light and dark, with a new icon. The app is now called "Winnow with Maxfolio".
- **A guide for everywhere else.** For Instagram, X, TikTok, Threads, LinkedIn, Facebook, YouTube, Reddit and Twitch, Winnow opens each profile, copies the name, says which button to press and keeps count.
- **Quick sweep**, now the default: keep, let go, follow back, not sure. Circles are still there.
- **Go through only some people**, such as those who don't follow you back.
- **More exports**: X archives, TikTok, LinkedIn, Facebook, YouTube Takeout, Mastodon CSV and Instagram's web-page version, straight from the ZIP. Pasted profile links know which app they're from.
- **Undo on the results screen.** It covers saving or clearing an order and going through a pile again, too. The ↩ next to every name sorts that person again, not only the ones you set aside.
- **More ways to put a circle in order.** ↑ ↓ buttons on every row, swiping in duels, and switching between dragging, duels and a top few without losing the people you've placed. You can stop duels halfway and carry on later, after a reload too if you've saved.
- **Export one pile** on its own.
- **Help** behind the ? in the title bar. Step 2 now says where the circles come from.
- **Results so far**: leave the cards at any point, apply what you've sorted, and carry on later.
- The piles under the card are buttons, for anyone who can't or doesn't want to swipe.
- A notice with nothing to press goes away when you tap it or press Esc, on every screen.
- Installs as before, now with icons for phones and launchers that don't take SVG, and saved sessions from rc.2 still open.
- The README opens with a moving picture of the app, recorded with the made-up people.
- **For anyone who wants to help**: [how to contribute](CONTRIBUTING.md), forms for bugs, ideas and exports that won't load, a [release checklist](docs/RELEASING.md), and a list of [where the app differs from its plan](docs/README.md).

**Changed**
- In the two-pass rough sweep, → now means keep and ← means set aside, the same way round as the quick sweep.
- `index.html` still can't go online. Its script and its styles are now allowed by hash instead of `'unsafe-inline'`, so run `node scripts/csp-hash.mjs --write` after editing them.
- Saving over a different saved session asks first.
- The test suite now checks the plan's size budget, 150 KB gzipped. Both pages together use 88 KB of it.
- Long piles show 200 people at a time, with a button for the rest.
- A second test, `tests/browser.mjs`, goes through a whole session in a real browser and fails if a single request is made. Then it connects a made-up account, checks that only the changes you picked are sent, and loads made-up export files. It also listens to what a screen reader is given to say. GitHub runs both tests on every pull request, plus axe-core's accessibility rules.

**Fixed**
- Demo people kept only one of their followers/following marks when lists were merged.
- Undoing a restore left the person in the queue twice.
- A fast second key press could sort the next person before you saw them.
- Space did nothing on a focused button, and arrow keys sorted people behind an open dialog.
- Dialogs lost the keyboard focus and left key listeners behind.
- Dragging a row in a ranking list moved one place and stopped.
- "Fully order all" gained another copy of its button on every visit.
- Newer Instagram exports (`following_1.json`, names in the title) came up empty.
- ZIPs re-packed by Windows PowerShell came up empty.
- Names that look like formulas could run in a spreadsheet after a CSV export.
- Links that weren't http or https were kept on import.
- The welcome came back on every visit if you closed it with Escape.
- After "Start over", loading a Winnow file replaced the session you had saved.
- A file dropped next to the drop box made the browser open it and leave the page. Now you can drop it anywhere on the start screen.
- On narrow phones the start screen was wider than the screen once people were loaded.
- The label that says where a card will go was hidden behind the card. On a phone you never saw it.
- On a small phone the last piles were below the edge of the screen. The card now takes whatever height the phone's own font leaves. Messages were squeezed into half the width.
- The page asked iPhones to lay it out under the notch and the home bar, where parts of it could be hidden. It no longer does.
- A pasted line with thousands of commas froze the page.
- For screen readers and voice control, the drop box is now called what's written on it, and the boxes for top picks, pile names and contact cadence have names.
- The Undo in "Ranking cleared" and "back in the queue" messages wasn't saved. It also undid whatever you'd done last, even if that wasn't what the message was about.
- "Saved on this device" came up even when the browser had refused to save.
- Wipe could leave a copy in the browser's other storage and still say everything was gone.
- Several names on one line with commas between them were read as one, or refused.
- The number in "Pick your top" did nothing.
- Past the first 200 people set aside, nobody could be restored.
- The pace counted a night's break as sorting time.
- ZIPs too big for memory failed, and so did the newer ZIP64 kind. Winnow now reads them piece by piece, and says so when one is locked with a password.
- Names in a Word file with line breaks instead of paragraphs ran together.
- On a plain http address the copy buttons did nothing at all.
- Screen readers weren't told that a new screen had opened, who the next person was, or which two people a duel was about.
- Right-to-left names could scramble the line they were on.
- Opened from a file, the page asked for its manifest, which browsers refuse, and left an error in the console.
- The file picker sat inside the drop box's button, the page had no main landmark, and the top picks screen skipped a heading level. All three confuse screen readers.

## Unreleased (build guide, 2026-11-24)
- `docs/Winnow-Build-Guide.docx`: a 77-page, step-by-step build guide written against rc.2, with 217 verified sources. It records twelve findings (including the one-slot pointer drag in the reorder list, duplicate top-K buttons, `following_1.json`, CSV formula injection and `'unsafe-inline'`) with fixes tested on a scratch copy. The app itself is unchanged.

## Unreleased (docs bundle, 2026-11-19)
The app is unchanged (still 1.0.0-rc.2); the repository now carries its reasoning, as PM plan §11.1 commits:
- `docs/Winnow-The-Overgrown-Feed.docx`: the 57-page research paper.
- `docs/Winnow-Project-Management-Plan.docx`: the Project Management Plan, v1.1 (56 pages).
- `docs/REPO_REFERENCE.md`: 200 GitHub repositories in 33 categories, verified live on 2026-11-18 and re-checked on 2026-11-19 (`microsoft/onnxruntime` became unreachable and was replaced by `tensorflow/tfjs`).
- `scripts/verify-repo-links.mjs`: zero-dependency re-check that every linked repository still exists, with one retry so a network blip isn't reported as a dead repository.

## 1.0.0-rc.2 — 2026-07-13
The name reaches the pixels — a metaphor pass making the UI express “winnow” instead of merely wearing it:
- Tagline, title, and onboarding now carry the grain-from-noise metaphor, with the explicit human inversion (“no one thrown to the wind” — people are kept; only noise is separated).
- The retained category is renamed **“Set Aside”** (was “Bin”) in personal presets and engine defaults — trash-can framing contradicted the design’s own philosophy. Professional mode keeps “Not Relevant.”
- Set-aside cards now **drift up and away on the wind** instead of dropping like garbage (reduced-motion path unchanged).
- Results screen opens on **“Winnowed.”** with the payoff line: kept · set aside — nothing lost.
- New icon: wind stroke, grain falling true into the winnowing basket, chaff drifting aside rendered in rust — a kept color, not gray.
- Deliberately untouched: the ranking screens stay plain-spoken — no whimsy in the emotionally delicate zone.

## 1.0.0-rc.1 — 2026-07-11
All four planned phases implemented in one release candidate:
- **Phase 1 (triage MVP):** Instagram JSON/CSV/paste import with structure-seeking detector and no-silent-drops error reporting; 4-tier + kept-bin card triage via pointer gestures and keyboard; undo/skip; tier rename + presets; progress/pace stats; results with bin review + restore; CSV/JSON export; embedded 120-person fictional demo; onboarding.
- **Phase 2 (recognition & convenience):** display names + profile links; opt-in IndexedDB save/resume with accurate consent copy and one-tap wipe; unload guard; PWA (sw.js + manifest, offline after first load); ZIP import via built-in zip reader (DecompressionStream); DOCX text extraction; two-pass binary-first mode.
- **Phase 3 (ranking continue step):** optional per-tier ranking; tier-size-adaptive routing (drag ≤15 / honest chooser 16–50 / top-K >50, full order behind a cost notice); hand-rolled accessible reorder (grab/move/drop idiom + move-to-position + live region); duel flow with exact-expected estimate, undo, and anytime stop committing consistent partial orders; rank in exports; guardrail framing, clear-with-undo, rank badges; bin never rankable.
- **Phase 4 (networking mode):** professional preset (Strategic/Active/Bridging-Dormant/Aspirational + "Not Relevant" bin), per-tier contact-cadence hints in exports, per-mode saved sessions and rankings.
- **Verification:** 88-test zero-dependency suite running the shipped CORE verbatim; headless-browser smoke test (full 120-card keyboard triage + duel + exports) recording exactly **one** network request — the page itself.

Remaining for 1.0.0 final: the human-run gate items (first-ten-cards protocol, device matrix incl. screen readers, 30-minute benchmark on a real export).

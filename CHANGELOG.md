# Changelog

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

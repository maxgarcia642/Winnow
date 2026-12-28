# Winnow: GitHub Reference List

Open-source repositories that can complete, harden, expand, accelerate and productionize **Winnow v1.0.0-rc.2**, the MIT-licensed, single-file (~90 KB), zero-dependency web app that triages and ranks exported social connections with a browser-enforced zero-egress guarantee.

**200 repositories · 33 categories · every link verified live, last re-checked November 19, 2026**

## Executive Summary

1. **Add CI-only verification before launch; the shipped file stays untouched.** TypeScript `checkJs` over JSDoc (`microsoft/TypeScript`), Biome or ESLint with `eslint-plugin-html`, `@axe-core/playwright` (`dequelabs/axe-core-npm`), `google/csp-evaluator`, a Semgrep rule that bans network APIs, and Lighthouse CI plus `ai/size-limit` holding the ~90 KB budget.
2. **Make the release provable, not just readable.** `actions/attest-build-provenance` on the single HTML asset, a published SHA-384 (`npm/ssri`) and `ossf/scorecard-action` let users confirm the file they audited is the file that shipped.
3. **Anchor ADR-002 to the W3C rearrangeable listbox (`w3c/aria-practices`) and automate its regressions with guidepup:** `guidepup/virtual-screen-reader` in CI, `guidepup/guidepup-playwright` for real NVDA/VoiceOver runs between the human gate passes.
4. **Ranking v1.1: keep binary insertion as the default and add an optional Bradley-Terry confidence layer.** Inline `philihp/openskill.js` (MIT) or hand-write a ~30-line MM fit and validate it offline against `lucasmaystre/choix`. Avoid TrueSkill (`sublee/trueskill`) because of Microsoft's brand restrictions.
5. **Build importers in this order:** LinkedIn `Connections.csv` (`flashesofbrilliance/linkedin-connections-toolkit`; mind the preamble and BOM) → Mastodon (`zero-mstd/mav-z` pattern, `DecompressionStream('gzip')`, a `mafintosh/tar-stream`-style walker) → Bluesky CAR (`ipld/js-car`, `ipld/js-dag-cbor` or `mary-ext/atcute`) → X archives (`rollecode/tweets`'s `window.YTD` unwrap). Run every username through NFKC plus a homoglyph check (`codebox/homoglyph`).
6. **Extend exports:** per-tier vCard 3.0 (`joaocarmo/vcard-creator`) for Monica and phone contacts, Save-as through the File System Access API with a download fallback (`GoogleChromeLabs/browser-fs-access`), and a published JSON Schema for the export format checked by `ajv-validator/ajv` in CI.
7. **Keep the fork escape hatch one file:** `preactjs/preact` + `vitejs/vite` + `richardtallent/vite-plugin-singlefile` preserves ADR-001's single-file release even with a build step.
8. **Avoid or quarantine:** archived `atlassian/react-beautiful-dnd` (use `atlassian/pragmatic-drag-and-drop` or `hello-pangea/dnd`), `hammerjs/hammer.js` (no release since 2016), StreamSaver's default relay page (breaks zero egress), any analytics inside the app, and on-device ML (out of charter).

## Methodology & Limitations

- **Scope.** The request named no project, so the list targets Winnow and its documented gaps, trade-offs and post-1.0 roadmap: richer reordering and ranking, more export importers, Unicode edge cases, re-triage diffing, vCard handoff, accessibility automation, release provenance, and fork paths under ADR-001's reopen clause.
- **Discovery.** Two extended research passes (August 25 and November 16, 2026) across web search, GitHub topics, awesome lists, npm and CRAN package pages and academic papers, plus an earlier 106-repository index. 216 candidates were checked and curated to 200 for relevance; fork lineages, legacy wrappers, ports to other languages and stale or archived lists were cut.
- **Live check.** Every repository below was confirmed to exist with a git read of its default branch (`git ls-remote`). Three candidates failed: two no longer exist and were dropped, and one had the wrong owner and was corrected (VitePress lives at `vuejs/vitepress`). Moved repositories are listed under their canonical owner. A re-check on November 19 found `microsoft/onnxruntime` unreachable (it was live the day before; the cause is unknown), so `tensorflow/tfjs` replaces it. The Winnow repo's `scripts/verify-repo-links.mjs` repeats this check with no token.
- **Metadata.** Stars, primary language, licence, archive status and last push come from the ecosyste.ms index of GitHub, synced within days of verification, because GitHub's own API was not reachable from the verification environment. Where GitHub reported a non-standard or missing licence, the actual LICENSE, DESCRIPTION or package.json files were read through shallow partial clones (49 repositories). Languages that GitHub misdetects because of docs or demo files were checked against source trees and are marked "GitHub detects …". 3 repositories have no index entry, so their stars show as unknown.
- **Flags.** *Archived*; *Dormant* means no push in two or more years; *Copyleft* (GPL/AGPL) and *Weak copyleft* (LGPL/MPL) mean tool or reference use only, never code copied into the MIT file; *No licence* means all rights reserved, so read only; *Fork-only* and *React-only* mean the project requires leaving ADR-001's single file. *Unmaintained*, *Defunct service*, *Encumbered*, *Docs-site only*, *CI-only* and *Egress caveat* appear where they apply.
- **Limitations.** Star counts drift. Several useful finds are brand new and tiny (for example the Bradley-Terry package, bsky-unpack and the LinkedIn toolkit), so read and adapt them rather than depend on them. Licence summaries are informational, not legal advice. Platform export formats change without notice, so treat third-party parsers as fixtures, not specifications.

## Contents

- [1. Core Frameworks & Fork Migration Paths](#1-core-frameworks--fork-migration-paths) (4)
- [2. Single-File & No-Build Tooling](#2-single-file--no-build-tooling) (5)
- [3. Drag-and-Drop & Reorder](#3-drag-and-drop--reorder) (9)
- [4. Gestures & Swipe Cards](#4-gestures--swipe-cards) (6)
- [5. Ranking, Rating & Pairwise Inference](#5-ranking-rating--pairwise-inference) (11)
- [6. Comparison-Efficient Sorting References](#6-comparison-efficient-sorting-references) (2)
- [7. Sorter, Picker & Pairwise-Survey Prior Art](#7-sorter-picker--pairwise-survey-prior-art) (5)
- [8. Parsing & Validation: CSV, JSON & Encoding](#8-parsing--validation-csv-json--encoding) (8)
- [9. Parsing: ZIP, TAR & DOCX](#9-parsing-zip-tar--docx) (6)
- [10. Platform Export Parsers & Viewers](#10-platform-export-parsers--viewers) (12)
- [11. Protocol Clients, CAR/CBOR & Data Portability](#11-protocol-clients-carcbor--data-portability) (8)
- [12. Unicode, Homoglyph & Text Normalization](#12-unicode-homoglyph--text-normalization) (4)
- [13. Diffing for a Re-Triage Mode](#13-diffing-for-a-re-triage-mode) (3)
- [14. File Saving & Export Formats (vCard)](#14-file-saving--export-formats-vcard) (5)
- [15. Data Layer: IndexedDB & Local Persistence](#15-data-layer-indexeddb--local-persistence) (4)
- [16. PWA & Service Worker Tooling](#16-pwa--service-worker-tooling) (4)
- [17. Local-First & Client-Side Reference Architectures](#17-local-first--client-side-reference-architectures) (4)
- [18. UI/UX: Virtualization, Search & State](#18-uiux-virtualization-search--state) (8)
- [19. Accessibility: Specs, Libraries & Auditing](#19-accessibility-specs-libraries--auditing) (9)
- [20. Accessibility: Screen-Reader Automation](#20-accessibility-screen-reader-automation) (5)
- [21. Testing: Unit, Property-Based, Mutation, E2E & Visual](#21-testing-unit-property-based-mutation-e2e--visual) (12)
- [22. Code Quality, Types & Linting](#22-code-quality-types--linting) (6)
- [23. Performance & Budgets](#23-performance--budgets) (6)
- [24. Security, Privacy & Supply Chain](#24-security-privacy--supply-chain) (14)
- [25. DevOps, CI/CD & Deployment](#25-devops-cicd--deployment) (9)
- [26. Monitoring (Zero-Egress-Compatible)](#26-monitoring-zero-egress-compatible) (4)
- [27. Documentation, ADRs & Community Health](#27-documentation-adrs--community-health) (10)
- [28. Licensing & Compliance](#28-licensing--compliance) (3)
- [29. Personal CRM Handoff Targets](#29-personal-crm-handoff-targets) (2)
- [30. Internationalization & Localization](#30-internationalization--localization) (4)
- [31. Graph Visualization (Optional Expansion)](#31-graph-visualization-optional-expansion) (3)
- [32. On-Device ML (Fork-Only, Out of Charter Section 1.7)](#32-on-device-ml-fork-only-out-of-charter-section-17) (2)
- [33. Awesome Lists & Discovery Hubs](#33-awesome-lists--discovery-hubs) (3)

---

## 1. Core Frameworks & Fork Migration Paths

*Only for forks that invoke ADR-001's reopen clause; nothing in this section belongs in the shipped file.*

- **[github.com/preactjs/preact](https://github.com/preactjs/preact)** — Fast 3 kB alternative to React with the same modern API.
  - Stars ≈39k · JavaScript · MIT · last push 2026-11
  - **Relevance:** Smallest component model if a fork leaves the single file; pairs with vite-plugin-singlefile to keep a one-file release.
  - **Flags:** Fork-only
- **[github.com/vitejs/vite](https://github.com/vitejs/vite)** — Native-ESM dev server and production bundler.
  - Stars ≈83.9k · TypeScript · MIT · last push 2026-11
  - **Relevance:** The standard build step for forks; required by vite-plugin-singlefile and vite-plugin-pwa below.
  - **Flags:** Fork-only
- **[github.com/sveltejs/svelte](https://github.com/sveltejs/svelte)** — Compiler-first UI framework that ships minimal runtime code.
  - Stars ≈89k · JavaScript · MIT · last push 2026-11
  - **Relevance:** Alternative fork path with tiny output; built-in transitions suit the set-aside drift animation.
  - **Flags:** Fork-only
- **[github.com/evanw/esbuild](https://github.com/evanw/esbuild)** — Extremely fast JavaScript bundler and minifier written in Go.
  - Stars ≈40.1k · Go · MIT · last push 2026-08
  - **Relevance:** Runs a minify-and-syntax check on the inline script in CI without adding a build to the shipped file.

## 2. Single-File & No-Build Tooling

- **[github.com/richardtallent/vite-plugin-singlefile](https://github.com/richardtallent/vite-plugin-singlefile)** — Vite plugin that inlines all JavaScript and CSS into a single index.html.
  - Stars ≈1.2k · TypeScript · MIT · last push 2026-10
  - **Relevance:** Lets a fork with a build step keep ADR-001's one-file release artifact.
- **[github.com/TiddlyWiki/TiddlyWiki5](https://github.com/TiddlyWiki/TiddlyWiki5)** — Self-contained single-file wiki and non-linear notebook.
  - Stars ≈8.7k · JavaScript · BSD-style · last push 2026-11
  - **Relevance:** Two-decade proof that a single-HTML app can sustain an open-source community; study its save-to-self and plugin patterns.
- **[github.com/gildas-lormeau/SingleFile](https://github.com/gildas-lormeau/SingleFile)** — Browser extension and CLI that saves a complete web page as one HTML file.
  - Stars ≈22.9k · JavaScript · AGPL-3.0-or-later · last push 2026-11
  - **Relevance:** Packaging reference for turning a page into one self-contained file; use it as a tool, never as embedded code.
  - **Flags:** Copyleft (AGPL-3.0-or-later)
- **[github.com/terser/html-minifier-terser](https://github.com/terser/html-minifier-terser)** — Configurable HTML minifier that also minifies inline JS and CSS.
  - Stars ≈481 · JavaScript · MIT · last push 2026-11
  - **Relevance:** Optional minified mirror of a release; keep the readable file canonical so the privacy audit stays a read.
- **[github.com/Y2Z/monolith](https://github.com/Y2Z/monolith)** — CLI that bundles a web page and its assets into a single HTML file.
  - Stars ≈15.6k · Rust · 0BSD · last push 2026-11
  - **Relevance:** Alternative packager to SingleFile.

## 3. Drag-and-Drop & Reorder

- **[github.com/SortableJS/Sortable](https://github.com/SortableJS/Sortable)** — Framework-free reorderable drag-and-drop lists with touch support.
  - Stars ≈31.2k · JavaScript · MIT · last push 2026-03
  - **Relevance:** Lowest-friction richer-drag upgrade; the vanilla API matches Winnow's style, though the keyboard layer stays custom.
- **[github.com/atlassian/pragmatic-drag-and-drop](https://github.com/atlassian/pragmatic-drag-and-drop)** — Low-level, framework-agnostic drag-and-drop toolchain built on the native DnD API.
  - Stars ≈12.8k · TypeScript · Apache-2.0 · last push 2026-11
  - **Relevance:** Atlassian's successor to react-beautiful-dnd; its accessibility guidance and live-region helpers are worth reading for ADR-002.
- **[github.com/clauderic/dnd-kit](https://github.com/clauderic/dnd-kit)** — Modular, lightweight, accessible drag-and-drop toolkit for React.
  - Stars ≈17.8k · TypeScript · MIT · last push 2026-10
  - **Relevance:** Its keyboard sensor and screen-reader announcement model are worth copying even outside React.
  - **Flags:** React-only
- **[github.com/taye/interact.js](https://github.com/taye/interact.js)** — Drag-and-drop, resizing and multi-touch gestures with inertia and snapping.
  - Stars ≈12.9k · TypeScript · MIT · last push 2026-08
  - **Relevance:** Pointer-physics reference (inertia, snapping) for smoother card throws.
- **[github.com/PuruVJ/neodrag](https://github.com/PuruVJ/neodrag)** — Tiny, multi-framework draggable library.
  - Stars ≈2.5k · TypeScript · MIT · last push 2026-08
  - **Relevance:** Lightweight drag primitive for Svelte or vanilla forks.
- **[github.com/formkit/drag-and-drop](https://github.com/formkit/drag-and-drop)** — Small, data-first drag-and-drop library with a vanilla API and framework adapters.
  - Stars ≈2k · TypeScript (GitHub detects HTML) · MIT · last push 2026-11
  - **Relevance:** Sorting within and transferring between lists maps onto moving people between tiers in a fork.
- **[github.com/hello-pangea/dnd](https://github.com/hello-pangea/dnd)** — Community-maintained fork of react-beautiful-dnd.
  - Stars ≈4k · TypeScript · Apache-2.0 · last push 2026-11
  - **Relevance:** Drop-in for React forks that want rbd's polished screen-reader announcements without the archived package.
  - **Flags:** React-only
- **[github.com/atlassian/react-beautiful-dnd](https://github.com/atlassian/react-beautiful-dnd)** — Accessible drag-and-drop for lists with React, long the accessibility benchmark.
  - Stars ≈33.9k · JavaScript · Apache-2.0 · last push 2025-08
  - **Relevance:** Keep only as a reference for announcement wording; use pragmatic-drag-and-drop or hello-pangea/dnd instead.
  - **Flags:** Archived
- **[github.com/schne324/dragon-drop](https://github.com/schne324/dragon-drop)** — Keyboard-accessible drag-and-drop reorderable lists with live-region announcements.
  - Stars ≈406 · JavaScript · MIT · last push 2023-03
  - **Relevance:** Closest small vanilla reference to ADR-002's grab, move, drop and Escape idiom.
  - **Flags:** Dormant

## 4. Gestures & Swipe Cards

- **[github.com/pmndrs/use-gesture](https://github.com/pmndrs/use-gesture)** — Binds mouse, touch and wheel gestures to components or vanilla elements.
  - Stars ≈9.6k · TypeScript · MIT · last push 2024-07
  - **Relevance:** Velocity and threshold logic to borrow for swipe-commit decisions.
  - **Flags:** Dormant
- **[github.com/nolimits4web/swiper](https://github.com/nolimits4web/swiper)** — Mobile touch slider with hardware-accelerated transitions, including a cards effect.
  - Stars ≈41.9k · TypeScript · MIT · last push 2026-10
  - **Relevance:** Battle-tested iOS Safari touch edge cases to compare against Winnow's Pointer Events layer.
- **[github.com/gajus/swing](https://github.com/gajus/swing)** — Swipeable card interface in the style of Tinder.
  - Stars ≈2.6k · JavaScript · BSD-3-Clause · last push 2023-09
  - **Relevance:** Direct prior art for card-at-a-time triage physics.
  - **Flags:** Dormant
- **[github.com/3DJakob/react-tinder-card](https://github.com/3DJakob/react-tinder-card)** — React and React Native swipe-card component with direction callbacks.
  - Stars ≈407 · JavaScript · MIT · last push 2024-06
  - **Relevance:** Prior art for mapping four swipe directions to four tiers.
  - **Flags:** Dormant · React-only
- **[github.com/hammerjs/hammer.js](https://github.com/hammerjs/hammer.js)** — Classic multi-touch gesture recognizer for the web.
  - Stars ≈24.3k · JavaScript · MIT · last push 2026-11
  - **Relevance:** Its last npm release was v2.0.8 in April 2016. Native Pointer Events, Winnow's current approach, is the right call.
  - **Flags:** Unmaintained
- **[github.com/zingchart/zingtouch](https://github.com/zingchart/zingtouch)** — Gesture-detection library for touch, mouse and pointer events.
  - Stars ≈2.1k · JavaScript · MIT · last push 2025-09
  - **Relevance:** Small alternative recognizer for forks.

## 5. Ranking, Rating & Pairwise Inference

- **[github.com/philihp/openskill.js](https://github.com/philihp/openskill.js)** — Weng-Lin Bayesian rating with Plackett-Luce, Bradley-Terry and Thurstone-Mosteller models.
  - Stars ≈260 · TypeScript · MIT · last push 2026-10
  - **Relevance:** ADR-003's named upgrade path; MIT and free of TrueSkill's patent and trademark constraints.
- **[github.com/Calbona/decentralized-bradley-terry-rating](https://github.com/Calbona/decentralized-bradley-terry-rating)** — Pure-function Bradley-Terry rating updates from one comparison at a time, implemented in TypeScript and C#.
  - Stars ≈1 · TypeScript and C# · MIT · last push 2026-11
  - **Relevance:** Closest find to a JS-family Bradley-Terry library: a single-comparison update maps onto a 'who's closer?' duel. Brand new and tiny, so adapt it rather than depend on it.
- **[github.com/lucasmaystre/choix](https://github.com/lucasmaystre/choix)** — Python inference for Bradley-Terry, Plackett-Luce and related models (MM, ILSR, LSR).
  - Stars ≈207 · Python (GitHub detects Jupyter Notebook) · MIT · last push 2025-09
  - **Relevance:** Ground-truth oracle: fit offline to validate a hand-ported JavaScript Bradley-Terry fit.
- **[github.com/hturner/PlackettLuce](https://github.com/hturner/PlackettLuce)** — R package for Plackett-Luce models that handles ties and partial rankings.
  - Stars ≈27 · R (GitHub detects HTML) · GPL-3.0 · last push 2026-03
  - **Relevance:** Reference for scoring partial orders, which is what an early-stopped duel run produces; read rather than port verbatim.
  - **Flags:** Copyleft (GPL-3.0)
- **[github.com/EllaKaye/BradleyTerryScalable](https://github.com/EllaKaye/BradleyTerryScalable)** — R package for Bradley-Terry on large, sparse comparison graphs (MLE and MAP).
  - Stars ≈24 · R · GPL-3.0 · last push 2022-09
  - **Relevance:** Covers the sparse or disconnected comparison graphs a top-K pass leaves behind; read rather than port verbatim.
  - **Flags:** Dormant · Copyleft (GPL-3.0)
- **[github.com/Toloka/crowd-kit](https://github.com/Toloka/crowd-kit)** — Python toolkit for aggregating crowdsourced labels, including pairwise-comparison aggregation.
  - Stars ≈255 · Python · Apache-2.0 · last push 2025-12
  - **Relevance:** Reference for modeling an inconsistent human comparator: the user changing their mind mid-run.
- **[github.com/mmai/glicko2js](https://github.com/mmai/glicko2js)** — Glicko-2 rating system in plain JavaScript.
  - Stars ≈160 · JavaScript · MIT · last push 2026-10
  - **Relevance:** A rating plus deviation could show per-position confidence after a duel run.
- **[github.com/dmamills/elo-rank](https://github.com/dmamills/elo-rank)** — Minimal Elo rating implementation.
  - Stars ≈81 · JavaScript · MIT (package.json) · last push 2022-12
  - **Relevance:** Simplest rating fallback; results depend on comparison order, so it is weaker than Bradley-Terry for small tiers.
  - **Flags:** Dormant
- **[github.com/sublee/trueskill](https://github.com/sublee/trueskill)** — Python implementation of the TrueSkill rating system.
  - Stars ≈803 · Python · BSD (TrueSkill brand restricted by Microsoft) · last push 2023-08
  - **Relevance:** Reference only: TrueSkill is patent- and trademark-encumbered by Microsoft, which is why ADR-003 avoids ts-trueskill.
  - **Flags:** Encumbered · Dormant
- **[github.com/max-niederman/fullrank](https://github.com/max-niederman/fullrank)** — Interactive CLI and Python library for Bayesian inference of list rankings from noisy pairwise comparisons.
  - Stars ≈7 · Python · None · last push 2025-07
  - **Relevance:** Prior art for choosing the most informative next pair and for knowing when to stop comparing.
  - **Flags:** No licence: read, don't copy
- **[github.com/hturner/BradleyTerry2](https://github.com/hturner/BradleyTerry2)** — R package for Bradley-Terry models with covariates.
  - Stars ≈27 · R · GPL-2.0-or-later · last push 2026-09
  - **Relevance:** Statistical reference for Bradley-Terry models with covariates; read rather than port verbatim.
  - **Flags:** Copyleft (GPL-2.0-or-later)

> Thin spot: no maintained, browser-ready JavaScript library fits a full Bradley-Terry or Plackett-Luce model over all comparisons at once. Hand-write the classic iterative (MM/Zermelo) fit in about 30 lines and validate it against choix. Search: `topic:bradley-terry`, `topic:plackett-luce`, `topic:pairwise-comparison language:TypeScript`.

## 6. Comparison-Efficient Sorting References

- **[github.com/decidedlyso/merge-insertion-sort](https://github.com/decidedlyso/merge-insertion-sort)** — Clojure implementation of the comparison-efficient merge-insertion (Ford-Johnson) sort.
  - Stars ≈48 · Clojure · None · last push 2026-02
  - **Relevance:** Reference for tightening the duel estimate; Ford-Johnson saves roughly 5-8% of worst-case comparisons over binary insertion.
  - **Flags:** No licence: read, don't copy
- **[github.com/PunkChameleon/ford-johnson-merge-insertion-sort](https://github.com/PunkChameleon/ford-johnson-merge-insertion-sort)** — Python implementation of the Ford-Johnson merge-insertion sort.
  - Stars ≈50 · Python · MIT · last push 2026-03
  - **Relevance:** Second implementation for cross-checking the plan's Section 7.2 comparison table.

## 7. Sorter, Picker & Pairwise-Survey Prior Art

- **[github.com/allourideas/allourideas.org](https://github.com/allourideas/allourideas.org)** — All Our Ideas, the pairwise 'wiki survey' web app (Salganik & Levy, PLOS ONE 2015).
  - Stars ≈161 · Ruby · BSD-3-Clause · last push 2024-04
  - **Relevance:** Canonical academic prior art for pairwise preference elicitation; worth citing in the research paper.
  - **Flags:** Dormant
- **[github.com/allourideas/pairwise-api](https://github.com/allourideas/pairwise-api)** — The API behind All Our Ideas, including its adaptive pair selection.
  - Stars ≈47 · Ruby · BSD-3-Clause · last push 2021-11
  - **Relevance:** Pair-selection heuristics for the 16-50 duel mode.
  - **Flags:** Dormant
- **[github.com/execfera/charasort](https://github.com/execfera/charasort)** — Browser-based character sorter that ranks by manual pairwise merge sort.
  - Stars ≈160 · JavaScript · MIT · last push 2025-11
  - **Relevance:** The most-forked fan sorter; UX prior art for undo and save-state in duels.
- **[github.com/antialiasis/favorite-picker](https://github.com/antialiasis/favorite-picker)** — Finds favorites by repeatedly choosing from small groups.
  - Stars ≈137 · JavaScript · MIT · last push 2022-12
  - **Relevance:** Alternative to strict binary duels (choose-from-k), relevant to top-K.
  - **Flags:** Dormant
- **[github.com/brickfrog/resorter.py](https://github.com/brickfrog/resorter.py)** — Python port of Gwern's Resorter for Bradley-Terry-based interactive re-ranking.
  - Stars ≈1 · Python · CC0-1.0 · last push 2026-03
  - **Relevance:** Closest conceptual sibling: noisy personal-list ranking with anytime stopping.

## 8. Parsing & Validation: CSV, JSON & Encoding

- **[github.com/mholt/PapaParse](https://github.com/mholt/PapaParse)** — Fast, robust in-browser CSV parser with streaming, workers and delimiter detection.
  - Stars ≈13.6k · JavaScript · MIT · last push 2026-11
  - **Relevance:** Reference for quoted newlines and delimiter sniffing in a CSV column-mapping helper.
- **[github.com/leeoniya/uDSV](https://github.com/leeoniya/uDSV)** — Very fast CSV parser in about 5 KB minified.
  - Stars ≈758 · JavaScript · MIT · last push 2025-07
  - **Relevance:** The most compact high-quality parser to study before hardening the hand-rolled one.
- **[github.com/adaltas/node-csv](https://github.com/adaltas/node-csv)** — Full CSV suite for Node (parse, stringify, transform), home of csv-parse.
  - Stars ≈4.3k · JavaScript · MIT · last push 2026-11
  - **Relevance:** Reference behavior for RFC 4180 edge cases in Winnow's CSV exports.
- **[github.com/d3/d3-dsv](https://github.com/d3/d3-dsv)** — Tiny parser and formatter for delimiter-separated values.
  - Stars ≈446 · JavaScript · ISC · last push 2026-11
  - **Relevance:** Minimal, readable implementation to port.
- **[github.com/max-mapper/csv-spectrum](https://github.com/max-mapper/csv-spectrum)** — Test suite of tricky CSV edge cases with expected JSON output.
  - Stars ≈144 · JavaScript · BSD-2-Clause (package.json) · last push 2024-07
  - **Relevance:** Drop-in fixtures for the CSV-parser tests in the 88-test suite.
  - **Flags:** Dormant
- **[github.com/uhop/stream-json](https://github.com/uhop/stream-json)** — Micro-library of stream components for building custom JSON processing pipelines.
  - Stars ≈1.2k · JavaScript · BSD-3-Clause · last push 2026-11
  - **Relevance:** Pattern for parsing very large exports incrementally.
- **[github.com/ajv-validator/ajv](https://github.com/ajv-validator/ajv)** — Fast JSON Schema validator.
  - Stars ≈14.9k · TypeScript · MIT · last push 2026-09
  - **Relevance:** Publish a JSON Schema for the export format and validate exports and re-imports in CI, as a dev dependency only.
- **[github.com/aadsm/jschardet](https://github.com/aadsm/jschardet)** — JavaScript port of Python's chardet character-encoding detector.
  - Stars ≈747 · TypeScript · 0BSD · last push 2026-10
  - **Relevance:** Encoding-detection reference for non-UTF-8 CSVs; permissively licensed, though TextDecoder with a fallback usually suffices.

## 9. Parsing: ZIP, TAR & DOCX

- **[github.com/101arrowz/fflate](https://github.com/101arrowz/fflate)** — Fast, tiny pure-JS compression library (DEFLATE, GZIP, ZIP).
  - Stars ≈3.1k · TypeScript · MIT · last push 2026-05
  - **Relevance:** Fallback where DecompressionStream is missing; also inflates Mastodon's .tar.gz archives.
- **[github.com/Stuk/jszip](https://github.com/Stuk/jszip)** — The most widely used JavaScript ZIP library.
  - Stars ≈10.4k · JavaScript · MIT or GPL-3.0-or-later (dual) · last push 2026-09
  - **Relevance:** Test oracle for Winnow's hand-rolled ZIP reader; dual-licensed, so choose MIT.
- **[github.com/gildas-lormeau/zip.js](https://github.com/gildas-lormeau/zip.js)** — Streaming ZIP library with Web Streams, Zip64 and encryption support.
  - Stars ≈3.9k · JavaScript · BSD-3-Clause · last push 2026-11
  - **Relevance:** Reference for Zip64 and data-descriptor handling in very large Instagram exports.
- **[github.com/greggman/unzipit](https://github.com/greggman/unzipit)** — Random-access unzip that reads the central directory first and inflates lazily.
  - Stars ≈165 · JavaScript · MIT · last push 2026-09
  - **Relevance:** Closest design to Winnow's own reader.
- **[github.com/mafintosh/tar-stream](https://github.com/mafintosh/tar-stream)** — Streaming tar parser and generator.
  - Stars ≈437 · JavaScript · MIT · last push 2026-10
  - **Relevance:** Reference for the ~40-line tar walker a Mastodon importer needs after gunzip.
- **[github.com/mwilliamson/mammoth.js](https://github.com/mwilliamson/mammoth.js)** — Converts .docx documents to HTML or plain text.
  - Stars ≈6.3k · JavaScript · BSD-2-Clause · last push 2026-10
  - **Relevance:** Reference for robust word/document.xml text extraction (runs, tabs, breaks).

## 10. Platform Export Parsers & Viewers

*Instagram, Mastodon, X/Twitter, LinkedIn and Bluesky. Treat these as fixture sources and format notes, not specifications: platforms change their exports without notice.*

- **[github.com/harsh-choudhary3110/true-followers](https://github.com/harsh-choudhary3110/true-followers)** — Client-side Instagram follower analyzer built with React, Vite and TypeScript.
  - Stars ≈0 · TypeScript · None · last push 2026-09
  - **Relevance:** Closest small competitor; a second reading of the followers_*.json and following.json layout.
  - **Flags:** No licence: read, don't copy
- **[github.com/Jonathan-Kambukwe/instagram-unfollowers-checker](https://github.com/Jonathan-Kambukwe/instagram-unfollowers-checker)** — No-login Instagram 'who doesn't follow back' checker built as one HTML page and one script.
  - Stars ≈0 · JavaScript (GitHub detects CSS) · None · last push 2026-02
  - **Relevance:** Same no-build stack as Winnow; extra fixture variety for schema-drift tests.
  - **Flags:** No licence: read, don't copy
- **[github.com/Nitros64/instagram-follow-analyzer](https://github.com/Nitros64/instagram-follow-analyzer)** — Python analyzer for Instagram exports that handles split followers_1/2/3.json files.
  - Stars ≈0 · Python · None · last push 2026-09
  - **Relevance:** Documents export-versus-app count discrepancies, good material for honest UX copy.
  - **Flags:** No licence: read, don't copy
- **[github.com/ridwaanhall/instagram-following-followers](https://github.com/ridwaanhall/instagram-following-followers)** — Python script that analyzes Instagram's followers and following export data.
  - Stars ≈3 · Python · MIT · last push 2026-04
  - **Relevance:** Independent confirmation of the string_list_data value/href/timestamp schema behind FR-1.
- **[github.com/zero-mstd/mav-z](https://github.com/zero-mstd/mav-z)** — Offline web page (one HTML file plus local scripts) for viewing a Mastodon archive.
  - Stars ≈130 · JavaScript · MIT · last push 2025-01
  - **Relevance:** Closest architectural match for a Mastodon importer: offline, serverless and browser-only.
- **[github.com/rollecode/tweets](https://github.com/rollecode/tweets)** — X/Twitter archive viewer shipped as a single index.html.
  - Stars ≈8 · HTML · None · last push 2026-08
  - **Relevance:** Reference for unwrapping the window.YTD.* JS-wrapped JSON in X archives.
  - **Flags:** No licence: read, don't copy
- **[github.com/cobanov/almanak](https://github.com/cobanov/almanak)** — Local-only X/Twitter archive reader with timeline, gallery, search and analysis.
  - Stars ≈5 · TypeScript · MIT · last push 2026-10
  - **Relevance:** Local-processing precedent that ships real-export fixtures and format notes for an X importer.
- **[github.com/timhutton/twitter-archive-parser](https://github.com/timhutton/twitter-archive-parser)** — Converts an X/Twitter archive into Markdown and HTML, including follower and following lists.
  - Stars ≈2.4k · Python · GPL-3.0 · last push 2022-11
  - **Relevance:** Documents the follower.js and following.js structure; read rather than copy.
  - **Flags:** Dormant · Copyleft (GPL-3.0)
- **[github.com/flashesofbrilliance/linkedin-connections-toolkit](https://github.com/flashesofbrilliance/linkedin-connections-toolkit)** — Dependency-free parser and analyzer for LinkedIn's Connections.csv export.
  - Stars ≈0 · Python · MIT · last push 2026-08
  - **Relevance:** Field map for the top-priority post-1.0 importer; watch for the 'Notes:' preamble and the BOM.
- **[github.com/dannyward630/bsky-unpack](https://github.com/dannyward630/bsky-unpack)** — Zero-dependency single-file Bluesky CAR unpacker.
  - Stars ≈0 · Python · MIT · last push 2026-10
  - **Relevance:** Same zero-dependency philosophy; its CAR notes help a JavaScript port.
- **[github.com/lucahammer/fedifinder](https://github.com/lucahammer/fedifinder)** — Found fediverse handles among Twitter follows and exported a Mastodon-import CSV.
  - Stars ≈253 · JavaScript · MIT · last push 2023-12
  - **Relevance:** The service died with its X API access; its handle-extraction patterns remain useful.
  - **Flags:** Defunct service · Dormant
- **[github.com/pruvisto/debirdify](https://github.com/pruvisto/debirdify)** — Found Mastodon handles in the profiles of accounts followed on Twitter.
  - Stars ≈167 · Python · BSD-3-Clause · last push 2025-01
  - **Relevance:** Prior art for follower-migration CSVs.
  - **Flags:** Defunct service

> Thin spot: no maintained open-source local parser surfaced for TikTok or Facebook friend-list exports. Search: `"your_friends" facebook export json`, `"user_data_tiktok.json"`, `topic:gdpr-export`, `topic:data-export`.

## 11. Protocol Clients, CAR/CBOR & Data Portability

*The app stays offline under its CSP; these are schema and format references for importers.*

- **[github.com/bluesky-social/atproto](https://github.com/bluesky-social/atproto)** — Reference AT Protocol implementation and TypeScript SDK.
  - Stars ≈9.7k · TypeScript · MIT or Apache-2.0 (dual) · last push 2026-11
  - **Relevance:** Lexicon definitions for app.bsky.graph.follow records inside CAR exports.
- **[github.com/ipld/js-car](https://github.com/ipld/js-car)** — Content Addressable aRchive (CAR) reader and writer for JavaScript.
  - Stars ≈53 · JavaScript · Apache-2.0 or MIT (dual) · last push 2026-11
  - **Relevance:** CAR is the Bluesky repo-export format; reference for a minimal in-file CAR walker.
- **[github.com/ipld/js-dag-cbor](https://github.com/ipld/js-dag-cbor)** — DAG-CBOR codec for JavaScript.
  - Stars ≈36 · JavaScript · Apache-2.0 or MIT (dual) · last push 2026-11
  - **Relevance:** Decodes the CBOR records inside a Bluesky CAR; port only the subset needed.
- **[github.com/mary-ext/atcute](https://github.com/mary-ext/atcute)** — Lightweight, modular AT Protocol packages for TypeScript, including CAR and CBOR utilities.
  - Stars ≈523 · TypeScript · 0BSD · last push 2026-11
  - **Relevance:** Smallest-footprint ATProto tooling found, the closest fit to Winnow's size discipline.
- **[github.com/MarshalX/atproto](https://github.com/MarshalX/atproto)** — AT Protocol (Bluesky) SDK for Python.
  - Stars ≈662 · Python · MIT · last push 2026-11
  - **Relevance:** Offline CAR-decoding reference with readable source.
- **[github.com/neet/masto.js](https://github.com/neet/masto.js)** — Universal Mastodon API client for JavaScript.
  - Stars ≈784 · TypeScript · MIT · last push 2026-11
  - **Relevance:** Account field schemas for a Mastodon importer.
- **[github.com/h3poteto/megalodon](https://github.com/h3poteto/megalodon)** — Unified client for Mastodon, Pleroma, Friendica and Firefish.
  - Stars ≈274 · TypeScript · MIT · last push 2026-11
  - **Relevance:** Reference for mapping account fields across fediverse servers.
- **[github.com/dtinit/data-transfer-project](https://github.com/dtinit/data-transfer-project)** — Framework for direct, service-to-service portability of user data.
  - Stars ≈3.6k · Java · Apache-2.0 · last push 2026-11
  - **Relevance:** Data-model vocabulary for portable social-graph types; frames Winnow's export format in the research paper.

## 12. Unicode, Homoglyph & Text Normalization

*For the fixture spec's edge cases: look-alike usernames, RTL text and normalization. `String.prototype.normalize('NFKC')` and `dir="auto"` cover the basics natively.*

- **[github.com/codebox/homoglyph](https://github.com/codebox/homoglyph)** — Large list of homoglyphs plus detection code.
  - Stars ≈640 · JavaScript · MIT · last push 2026-08
  - **Relevance:** Data source for flagging look-alike usernames (Cyrillic 'а' versus Latin 'a').
- **[github.com/null8626/decancer](https://github.com/null8626/decancer)** — Rust library, with JavaScript (WASM) bindings on npm, that detects and filters common Unicode confusables and homoglyphs.
  - Stars ≈133 · Rust · MIT · last push 2026-11
  - **Relevance:** Strong confusable folding; port its tables rather than ship the WASM build.
- **[github.com/bysages/typography](https://github.com/bysages/typography)** — TypeScript toolkit for Unicode confusables detection and string normalization.
  - Stars ≈0 · TypeScript · MIT · last push 2026-10
  - **Relevance:** A confusable-pair check is exactly the duplicate-candidate test imports need; brand new, so adapt rather than depend.
- **[github.com/sindresorhus/transliterate](https://github.com/sindresorhus/transliterate)** — Converts Unicode characters to Latin approximations.
  - Stars ≈324 · JavaScript · MIT · last push 2026-11
  - **Relevance:** Character folding for the top-K fuzzy filter, combined with normalize('NFKC').

## 13. Diffing for a Re-Triage Mode

- **[github.com/benjamine/jsondiffpatch](https://github.com/benjamine/jsondiffpatch)** — JSON diff and patch with array move detection.
  - Stars ≈5.4k · TypeScript · MIT · last push 2026-10
  - **Relevance:** Diffs a fresh export against a saved session: new, departed and renamed accounts.
- **[github.com/AsyncBanana/microdiff](https://github.com/AsyncBanana/microdiff)** — Tiny, zero-dependency object and array diffing.
  - Stars ≈3.9k · JavaScript · MIT · last push 2026-08
  - **Relevance:** Small enough to inline for a re-triage mode.
- **[github.com/kpdecker/jsdiff](https://github.com/kpdecker/jsdiff)** — Text, line and word diff implementation in JavaScript.
  - Stars ≈9.2k · JavaScript · BSD-3-Clause · last push 2026-11
  - **Relevance:** Human-readable 'what changed since your last export' reports.

> A set difference keyed on normalized usernames is about 20 lines and may beat any library here.

## 14. File Saving & Export Formats (vCard)

- **[github.com/GoogleChromeLabs/browser-fs-access](https://github.com/GoogleChromeLabs/browser-fs-access)** — File System Access API with transparent legacy fallbacks.
  - Stars ≈1.6k · JavaScript · Apache-2.0 · last push 2026-06
  - **Relevance:** Pattern for 'Save as...' exports with an <a download> fallback.
- **[github.com/eligrey/FileSaver.js](https://github.com/eligrey/FileSaver.js)** — Client-side saveAs() for Blobs.
  - Stars ≈22k · JavaScript · MIT · last push 2023-03
  - **Relevance:** Reference for legacy download quirks, especially on iOS Safari.
  - **Flags:** Dormant
- **[github.com/jimmywarting/StreamSaver.js](https://github.com/jimmywarting/StreamSaver.js)** — Streams large files straight to disk through a service worker.
  - Stars ≈4.4k · JavaScript · MIT · last push 2026-07
  - **Relevance:** Only for huge exports: its default relay page breaks zero egress unless self-hosted.
  - **Flags:** Egress caveat
- **[github.com/kelseykm/vcard4](https://github.com/kelseykm/vcard4)** — RFC 6350 vCard 4.0 generator and parser, plus xCard and jCard.
  - Stars ≈68 · JavaScript · ISC · last push 2026-02
  - **Relevance:** Standards-complete per-tier vCard export.
- **[github.com/joaocarmo/vcard-creator](https://github.com/joaocarmo/vcard-creator)** — vCard 3.0 creator for Node and the browser with multi-contact output.
  - Stars ≈47 · TypeScript · MIT · last push 2026-11
  - **Relevance:** vCard 3.0 imports most widely (iOS, Google, Outlook): one .vcf per tier.

## 15. Data Layer: IndexedDB & Local Persistence

- **[github.com/jakearchibald/idb](https://github.com/jakearchibald/idb)** — Tiny promise wrapper that mirrors the IndexedDB API.
  - Stars ≈7.4k · TypeScript · ISC · last push 2026-10
  - **Relevance:** Closest to Winnow's hand-rolled save/resume; reference for transaction-lifetime pitfalls.
- **[github.com/jakearchibald/idb-keyval](https://github.com/jakearchibald/idb-keyval)** — Super-simple promise-based key-value store on IndexedDB.
  - Stars ≈3.3k · TypeScript · Apache-2.0 · last push 2026-07
  - **Relevance:** One session under one key matches opt-in save and one-tap wipe.
- **[github.com/dexie/Dexie.js](https://github.com/dexie/Dexie.js)** — Full-featured IndexedDB wrapper with live queries and schema versioning.
  - Stars ≈14.7k · TypeScript · Apache-2.0 · last push 2026-11
  - **Relevance:** Fork option for richer storage; its cloud sync stays out of charter.
- **[github.com/localForage/localForage](https://github.com/localForage/localForage)** — localStorage-like async API over IndexedDB.
  - Stars ≈25.8k · JavaScript · Apache-2.0 · last push 2024-07
  - **Relevance:** Mature, but in maintenance mode.
  - **Flags:** Dormant

## 16. PWA & Service Worker Tooling

- **[github.com/GoogleChrome/workbox](https://github.com/GoogleChrome/workbox)** — Libraries for service-worker caching and offline support.
  - Stars ≈13k · JavaScript · MIT · last push 2026-10
  - **Relevance:** Reference caching strategies and update flows for sw.js.
- **[github.com/vite-pwa/vite-plugin-pwa](https://github.com/vite-pwa/vite-plugin-pwa)** — Zero-config PWA plugin for Vite.
  - Stars ≈4.3k · TypeScript · MIT · last push 2026-10
  - **Relevance:** For forks with a build step that want generated service workers.
- **[github.com/elegantapp/pwa-asset-generator](https://github.com/elegantapp/pwa-asset-generator)** — Generates PWA icons and splash screens plus manifest entries.
  - Stars ≈3k · TypeScript · MIT · last push 2026-10
  - **Relevance:** Produces the full icon and splash set from icon.svg for iOS install polish.
- **[github.com/pwa-builder/PWABuilder](https://github.com/pwa-builder/PWABuilder)** — Tooling to package progressive web apps for app stores.
  - Stars ≈3.8k · TypeScript · MIT · last push 2026-10
  - **Relevance:** A path to store listings without changing the web artifact; app stores are out of scope this cycle.

## 17. Local-First & Client-Side Reference Architectures

*Sync and collaboration are out of charter; these are reference implementations of the files-never-leave-the-device model.*

- **[github.com/GoogleChromeLabs/squoosh](https://github.com/GoogleChromeLabs/squoosh)** — Client-side image-compression PWA where files never leave the device.
  - Stars ≈26.2k · TypeScript · Apache-2.0 · last push 2026-10
  - **Relevance:** Reference for 'processing happens locally' messaging and an offline-first PWA.
- **[github.com/jakearchibald/svgomg](https://github.com/jakearchibald/svgomg)** — Offline-capable web GUI for SVGO.
  - Stars ≈6.2k · JavaScript · MIT · last push 2025-09
  - **Relevance:** Service-worker and offline pattern for a single-purpose tool.
- **[github.com/excalidraw/excalidraw](https://github.com/excalidraw/excalidraw)** — Local-first virtual whiteboard with optional end-to-end-encrypted collaboration.
  - Stars ≈136k · TypeScript · MIT · last push 2026-11
  - **Relevance:** Shows how to keep a local mode honest when optional networking exists.
- **[github.com/tinyplex/tinybase](https://github.com/tinyplex/tinybase)** — Reactive local data store with persisters and optional sync.
  - Stars ≈5.2k · TypeScript · MIT · last push 2026-10
  - **Relevance:** Clean IndexedDB persister abstraction to study; sync stays out of charter.

## 18. UI/UX: Virtualization, Search & State

- **[github.com/TanStack/virtual](https://github.com/TanStack/virtual)** — Headless virtualization for long lists and grids.
  - Stars ≈7.2k · TypeScript · MIT · last push 2026-11
  - **Relevance:** Algorithm reference for rendering 100+ entry tier lists.
- **[github.com/inokawa/virtua](https://github.com/inokawa/virtua)** — Zero-config virtual list for React, Vue, Solid and Svelte.
  - Stars ≈3.8k · TypeScript · MIT · last push 2026-11
  - **Relevance:** Modern fork option for virtualized tiers.
- **[github.com/NeXTs/Clusterize.js](https://github.com/NeXTs/Clusterize.js)** — Vanilla-JS plugin that displays large data sets by rendering clusters.
  - Stars ≈7.3k · JavaScript · MIT · last push 2026-06
  - **Relevance:** Simplest vanilla virtualization pattern to copy into the single file.
- **[github.com/krisk/Fuse](https://github.com/krisk/Fuse)** — Lightweight fuzzy-search library with zero dependencies.
  - Stars ≈20.5k · JavaScript · Apache-2.0 · last push 2026-08
  - **Relevance:** Candidate engine for the top-K pool filter.
- **[github.com/leeoniya/uFuzzy](https://github.com/leeoniya/uFuzzy)** — Tiny, efficient fuzzy search tuned for short strings.
  - Stars ≈3k · JavaScript · MIT · last push 2026-09
  - **Relevance:** Best fit for usernames; small enough to inline.
- **[github.com/immerjs/immer](https://github.com/immerjs/immer)** — Immutable state updates by mutating a draft.
  - Stars ≈29k · JavaScript · MIT · last push 2026-11
  - **Relevance:** Pattern reference for structural-sharing undo stacks.
- **[github.com/statelyai/xstate](https://github.com/statelyai/xstate)** — State machines and statecharts for JavaScript.
  - Stars ≈30.4k · TypeScript · MIT · last push 2026-11
  - **Relevance:** Formalizes the import, triage, rank and export flow; its visualizer could document it in the plan.
- **[github.com/bvaughn/react-window](https://github.com/bvaughn/react-window)** — React components for efficiently rendering large lists and grids.
  - Stars ≈17.2k · TypeScript · MIT · last push 2026-11
  - **Relevance:** Virtualization for React forks.
  - **Flags:** React-only

## 19. Accessibility: Specs, Libraries & Auditing

- **[github.com/w3c/aria-practices](https://github.com/w3c/aria-practices)** — Source of the WAI-ARIA Authoring Practices Guide, including the rearrangeable listbox example.
  - Stars ≈1.4k · HTML · W3C Software and Document License · last push 2026-11
  - **Relevance:** Primary standards reference for ADR-002's reorder idiom and its announcements.
- **[github.com/w3c/aria](https://github.com/w3c/aria)** — WAI-ARIA specification source.
  - Stars ≈757 · HTML · W3C Document License · last push 2026-11
  - **Relevance:** Normative roles and states for the reorder and duel widgets.
- **[github.com/dequelabs/axe-core](https://github.com/dequelabs/axe-core)** — Accessibility rules engine for automated testing.
  - Stars ≈7.8k · JavaScript (GitHub detects HTML) · MPL-2.0 · last push 2026-11
  - **Relevance:** Gate CI on axe violations; MPL-2.0 is fine for test-only use.
  - **Flags:** Weak copyleft (MPL-2.0)
- **[github.com/dequelabs/axe-core-npm](https://github.com/dequelabs/axe-core-npm)** — Official axe integrations, including @axe-core/playwright.
  - Stars ≈737 · JavaScript · MPL-2.0 · last push 2026-11
  - **Relevance:** Drops into the existing Playwright smoke tests; MPL-2.0 is fine for test-only use.
  - **Flags:** Weak copyleft (MPL-2.0)
- **[github.com/abhinaba-ghosh/axe-playwright](https://github.com/abhinaba-ghosh/axe-playwright)** — Community axe-core helper for Playwright with reporting.
  - Stars ≈233 · TypeScript · MIT · last push 2025-09
  - **Relevance:** Alternative reporter for the same gate.
- **[github.com/pa11y/pa11y](https://github.com/pa11y/pa11y)** — Command-line accessibility tester with HTML_CodeSniffer and axe runners.
  - Stars ≈4.6k · JavaScript · LGPL-3.0 · last push 2026-11
  - **Relevance:** Second-opinion audit with a different ruleset; LGPL is fine for CI tooling.
  - **Flags:** Weak copyleft (LGPL-3.0)
- **[github.com/microsoft/accessibility-insights-web](https://github.com/microsoft/accessibility-insights-web)** — Browser extension for guided WCAG assessments.
  - Stars ≈963 · TypeScript · MIT · last push 2026-11
  - **Relevance:** Structured walkthrough for the human-run accessibility gate.
- **[github.com/focus-trap/focus-trap](https://github.com/focus-trap/focus-trap)** — Traps keyboard focus within a DOM node.
  - Stars ≈1.6k · JavaScript · MIT · last push 2026-11
  - **Relevance:** Reference for modal focus handling (cost notice, wipe confirmation).
- **[github.com/jamiebuilds/tinykeys](https://github.com/jamiebuilds/tinykeys)** — Tiny keybinding library (~650 B).
  - Stars ≈4.1k · TypeScript · MIT · last push 2026-09
  - **Relevance:** Pattern for key sequences if shortcuts grow beyond arrows, Space, Z and S.

## 20. Accessibility: Screen-Reader Automation

*These catch regressions between the human-run NVDA and VoiceOver gate passes; they do not replace them.*

- **[github.com/guidepup/guidepup](https://github.com/guidepup/guidepup)** — Screen-reader driver for test automation on VoiceOver and NVDA.
  - Stars ≈598 · TypeScript · MIT · last push 2026-11
  - **Relevance:** Automates part of the human-run screen-reader gate.
- **[github.com/guidepup/guidepup-playwright](https://github.com/guidepup/guidepup-playwright)** — Playwright integration for driving real screen readers.
  - Stars ≈86 · TypeScript · MIT · last push 2026-10
  - **Relevance:** Runs reorder and duel announcement checks inside the existing Playwright suite.
- **[github.com/guidepup/virtual-screen-reader](https://github.com/guidepup/virtual-screen-reader)** — Simulated screen reader for unit tests.
  - Stars ≈159 · TypeScript · MIT · last push 2026-11
  - **Relevance:** Asserts live-region output in CI without NVDA or VoiceOver.
- **[github.com/guidepup/setup](https://github.com/guidepup/setup)** — Prepares CI environments for screen-reader automation.
  - Stars ≈12 · TypeScript · MIT · last push 2026-10
  - **Relevance:** Needed to run guidepup on GitHub runners.
- **[github.com/nvaccess/nvda](https://github.com/nvaccess/nvda)** — NVDA, the free and open-source screen reader for Windows.
  - Stars ≈2.7k · Python · GPL-2.0-or-later (with exceptions) · last push 2026-11
  - **Relevance:** The reference screen reader for the human gate; its GPL licence doesn't matter because it is used, not linked.
  - **Flags:** Copyleft (GPL-2.0-or-later)

## 21. Testing: Unit, Property-Based, Mutation, E2E & Visual

- **[github.com/microsoft/playwright](https://github.com/microsoft/playwright)** — Cross-browser automation for Chromium, Firefox and WebKit.
  - Stars ≈100k · TypeScript · Apache-2.0 · last push 2026-11
  - **Relevance:** Already in use; extend it to WebKit and mobile emulation for the device matrix.
- **[github.com/dubzzz/fast-check](https://github.com/dubzzz/fast-check)** — Property-based testing framework for JavaScript and TypeScript.
  - Stars ≈5.3k · TypeScript · MIT · last push 2026-11
  - **Relevance:** Generalizes the anytime-stop property test to random comparators and username fuzzing.
- **[github.com/lukeed/uvu](https://github.com/lukeed/uvu)** — Extremely fast, lightweight test runner.
  - Stars ≈3k · JavaScript · MIT · last push 2026-09
  - **Relevance:** Lightest step up if the hand-written harness outgrows itself.
- **[github.com/vitest-dev/vitest](https://github.com/vitest-dev/vitest)** — Vite-native testing framework.
  - Stars ≈17.4k · TypeScript · MIT · last push 2026-11
  - **Relevance:** The zero-dependency Node suite suits the main repo better.
  - **Flags:** Fork-only
- **[github.com/stryker-mutator/stryker-js](https://github.com/stryker-mutator/stryker-js)** — Mutation testing for JavaScript and TypeScript.
  - Stars ≈3.4k · TypeScript · Apache-2.0 · last push 2026-11
  - **Relevance:** Measures whether the 88 tests actually catch injected logic bugs.
- **[github.com/bcoe/c8](https://github.com/bcoe/c8)** — Native V8 code coverage for Node.
  - Stars ≈2.1k · JavaScript · ISC · last push 2026-11
  - **Relevance:** Coverage for the extracted-CORE suite with no instrumentation.
- **[github.com/tinylibs/tinybench](https://github.com/tinylibs/tinybench)** — Tiny, simple benchmarking library.
  - Stars ≈2.4k · TypeScript · MIT · last push 2026-11
  - **Relevance:** Benchmarks parsing of 10,000+ follower exports.
- **[github.com/faker-js/faker](https://github.com/faker-js/faker)** — Generates large amounts of realistic fake data across locales.
  - Stars ≈15.6k · TypeScript · MIT · last push 2026-11
  - **Relevance:** Richer synthetic fixtures (names, scripts, diacritics) for the Appendix C generator.
- **[github.com/garris/BackstopJS](https://github.com/garris/BackstopJS)** — Visual regression testing for web apps.
  - Stars ≈7.2k · JavaScript · MIT · last push 2026-10
  - **Relevance:** Covers the visual-regression gate item; Playwright's toHaveScreenshot is the lighter path.
- **[github.com/jsdom/jsdom](https://github.com/jsdom/jsdom)** — Pure-JavaScript implementation of the DOM and other web standards for Node.
  - Stars ≈21.8k · JavaScript · MIT · last push 2026-11
  - **Relevance:** Runs DOM-touching UI code in Node tests.
- **[github.com/webdriverio/webdriverio](https://github.com/webdriverio/webdriverio)** — WebDriver and WebDriver BiDi automation framework.
  - Stars ≈9.9k · TypeScript · MIT · last push 2026-11
  - **Relevance:** Reaches real-device clouds for the iOS Safari gesture matrix.
- **[github.com/capricorn86/happy-dom](https://github.com/capricorn86/happy-dom)** — Fast JavaScript implementation of a web browser without a GUI.
  - Stars ≈4.7k · TypeScript · MIT · last push 2026-11
  - **Relevance:** Faster DOM shim than jsdom for UI tests.

## 22. Code Quality, Types & Linting

- **[github.com/microsoft/TypeScript](https://github.com/microsoft/TypeScript)** — TypeScript compiler; checkJs type-checks JSDoc-annotated plain JavaScript.
  - Stars ≈112k · Go · Apache-2.0 · last push 2026-11
  - **Relevance:** Static types with zero build step, in the editor and CI only.
- **[github.com/biomejs/biome](https://github.com/biomejs/biome)** — Fast Rust-based linter and formatter for web projects.
  - Stars ≈26.1k · Rust · Apache-2.0 · last push 2026-11
  - **Relevance:** One binary for lint and format in CI; confirm its inline-script support first.
- **[github.com/eslint/eslint](https://github.com/eslint/eslint)** — Pluggable JavaScript linter.
  - Stars ≈27.6k · JavaScript · MIT · last push 2026-11
  - **Relevance:** With eslint-plugin-html, lints the single file's inline script.
- **[github.com/BenoitZugmeyer/eslint-plugin-html](https://github.com/BenoitZugmeyer/eslint-plugin-html)** — ESLint plugin that lints scripts inside HTML files.
  - Stars ≈460 · JavaScript · ISC · last push 2026-10
  - **Relevance:** Makes ESLint see Winnow's only script.
- **[github.com/prettier/prettier](https://github.com/prettier/prettier)** — Opinionated code formatter.
  - Stars ≈52.4k · JavaScript · MIT · last push 2026-11
  - **Relevance:** Formats HTML with embedded JS and CSS consistently.
- **[github.com/validator/validator](https://github.com/validator/validator)** — The Nu HTML Checker, the engine behind the W3C validator.
  - Stars ≈2k · Java · MIT · last push 2026-11
  - **Relevance:** Validates the single HTML file in CI.

## 23. Performance & Budgets

- **[github.com/GoogleChrome/lighthouse](https://github.com/GoogleChrome/lighthouse)** — Automated audits for performance, accessibility, PWA and best practices.
  - Stars ≈31.1k · JavaScript · Apache-2.0 · last push 2026-11
  - **Relevance:** Scores installability and offline behavior.
- **[github.com/GoogleChrome/lighthouse-ci](https://github.com/GoogleChrome/lighthouse-ci)** — Runs Lighthouse in CI with assertions and budgets.
  - Stars ≈7.1k · JavaScript · Apache-2.0 · last push 2026-11
  - **Relevance:** Fails PRs when scores or byte budgets regress.
- **[github.com/treosh/lighthouse-ci-action](https://github.com/treosh/lighthouse-ci-action)** — GitHub Action for Lighthouse CI.
  - Stars ≈1.3k · JavaScript · MIT · last push 2026-03
  - **Relevance:** Easiest wiring for the above.
- **[github.com/GoogleChrome/web-vitals](https://github.com/GoogleChrome/web-vitals)** — Library for measuring Core Web Vitals.
  - Stars ≈8.7k · JavaScript · Apache-2.0 · last push 2026-11
  - **Relevance:** Local and CI measurement only: reporting from users would break zero egress (NFR-1).
  - **Flags:** CI-only
- **[github.com/ai/size-limit](https://github.com/ai/size-limit)** — Performance-budget tool for JavaScript.
  - Stars ≈7k · JavaScript · MIT · last push 2026-11
  - **Relevance:** Enforces the ~90 KB single-file budget.
- **[github.com/andresz1/size-limit-action](https://github.com/andresz1/size-limit-action)** — GitHub Action that comments size-limit results on pull requests.
  - Stars ≈470 · TypeScript · ISC · last push 2024-06
  - **Relevance:** Byte-delta visibility on every PR.
  - **Flags:** Dormant

## 24. Security, Privacy & Supply Chain

- **[github.com/google/csp-evaluator](https://github.com/google/csp-evaluator)** — Evaluates Content Security Policies for bypasses and weaknesses.
  - Stars ≈406 · TypeScript · Apache-2.0 · last push 2026-05
  - **Relevance:** Checks the default-src 'none' meta policy in CI.
- **[github.com/w3c/trusted-types](https://github.com/w3c/trusted-types)** — Trusted Types specification and polyfill.
  - Stars ≈666 · JavaScript · W3C Software and Document License · last push 2026-11
  - **Relevance:** Adding require-trusted-types-for 'script' to the CSP hardens any innerHTML use.
- **[github.com/cure53/DOMPurify](https://github.com/cure53/DOMPurify)** — DOM-only XSS sanitizer for HTML, MathML and SVG.
  - Stars ≈17.5k · JavaScript · MPL-2.0 or Apache-2.0 (dual) · last push 2026-11
  - **Relevance:** Only needed if imported names are ever rendered as HTML; prefer textContent.
- **[github.com/npm/ssri](https://github.com/npm/ssri)** — Subresource Integrity string utilities.
  - Stars ≈59 · JavaScript · ISC · last push 2026-06
  - **Relevance:** Computes the release file's SHA-384 to publish so users can verify what they run.
- **[github.com/ossf/scorecard](https://github.com/ossf/scorecard)** — Automated security-posture checks for open-source projects.
  - Stars ≈5.8k · Go · Apache-2.0 · last push 2026-11
  - **Relevance:** A public trust signal for a project whose main claim is privacy.
- **[github.com/ossf/scorecard-action](https://github.com/ossf/scorecard-action)** — Runs OpenSSF Scorecard as a GitHub Action.
  - Stars ≈428 · Go · Apache-2.0 · last push 2026-11
  - **Relevance:** Weekly badge and SARIF report.
- **[github.com/actions/attest-build-provenance](https://github.com/actions/attest-build-provenance)** — Generates signed build-provenance attestations for artifacts.
  - Stars ≈1.1k · YAML (composite action) · MIT · last push 2026-08
  - **Relevance:** Attests the exact released HTML; users verify with gh attestation verify.
- **[github.com/sigstore/cosign](https://github.com/sigstore/cosign)** — Keyless signing and verification of software artifacts.
  - Stars ≈6.4k · Go · Apache-2.0 · last push 2026-11
  - **Relevance:** Alternative signature for the single-file release.
- **[github.com/github/codeql-action](https://github.com/github/codeql-action)** — Runs CodeQL static analysis in GitHub Actions.
  - Stars ≈1.7k · TypeScript · MIT · last push 2026-11
  - **Relevance:** Free static analysis of an extracted copy of the inline script.
- **[github.com/semgrep/semgrep](https://github.com/semgrep/semgrep)** — Lightweight, pattern-based static analysis.
  - Stars ≈17.8k · OCaml (GitHub detects C) · LGPL-2.1 · last push 2026-11
  - **Relevance:** A custom rule can forbid fetch, XMLHttpRequest, WebSocket and sendBeacon in the app file; LGPL is fine for CI tooling.
  - **Flags:** Weak copyleft (LGPL-2.1)
- **[github.com/gitleaks/gitleaks](https://github.com/gitleaks/gitleaks)** — Secret scanning for git repositories.
  - Stars ≈30.9k · Go · MIT · last push 2026-10
  - **Relevance:** Pre-release hygiene.
- **[github.com/renovatebot/renovate](https://github.com/renovatebot/renovate)** — Automated dependency-update bot.
  - Stars ≈23.1k · TypeScript · AGPL-3.0 · last push 2026-11
  - **Relevance:** Keeps dev dependencies and Actions pinned; the hosted app avoids running its AGPL code yourself.
  - **Flags:** Copyleft (AGPL-3.0)
- **[github.com/google/osv-scanner](https://github.com/google/osv-scanner)** — Vulnerability scanner backed by the OSV.dev database.
  - Stars ≈11.5k · Go · Apache-2.0 · last push 2026-11
  - **Relevance:** Scans dev dependencies such as Playwright; the shipped file has none.
- **[github.com/slsa-framework/slsa-github-generator](https://github.com/slsa-framework/slsa-github-generator)** — Generators for SLSA Level 3 provenance on GitHub Actions.
  - Stars ≈609 · Go · Apache-2.0 · last push 2026-08
  - **Relevance:** Stronger provenance than attest-build-provenance.

## 25. DevOps, CI/CD & Deployment

- **[github.com/actions/deploy-pages](https://github.com/actions/deploy-pages)** — Official GitHub Action for deploying to GitHub Pages.
  - Stars ≈967 · JavaScript · MIT · last push 2026-09
  - **Relevance:** Artifact-based, OIDC Pages deploys for the single file.
- **[github.com/actions/upload-pages-artifact](https://github.com/actions/upload-pages-artifact)** — Packages a site as a GitHub Pages artifact.
  - Stars ≈523 · Shell · MIT · last push 2026-10
  - **Relevance:** Pairs with deploy-pages.
- **[github.com/peaceiris/actions-gh-pages](https://github.com/peaceiris/actions-gh-pages)** — Branch-based GitHub Pages deployment action.
  - Stars ≈5.4k · TypeScript · MIT · last push 2026-11
  - **Relevance:** Alternative that can also deploy a separate docs site.
- **[github.com/googleapis/release-please](https://github.com/googleapis/release-please)** — Automates release PRs and changelogs from Conventional Commits.
  - Stars ≈7.7k · TypeScript · Apache-2.0 · last push 2026-11
  - **Relevance:** Version bumps toward 1.0.0; configure it for Keep a Changelog headings.
- **[github.com/changesets/changesets](https://github.com/changesets/changesets)** — Changeset-based versioning and changelog management.
  - Stars ≈12.6k · TypeScript · MIT · last push 2026-11
  - **Relevance:** Human-written entries, the closest fit to Keep a Changelog.
- **[github.com/release-drafter/release-drafter](https://github.com/release-drafter/release-drafter)** — Drafts release notes as pull requests merge.
  - Stars ≈4k · TypeScript · ISC · last push 2026-11
  - **Relevance:** Lightweight fit for the RC-to-1.0 cadence.
- **[github.com/olivierlacan/keep-a-changelog](https://github.com/olivierlacan/keep-a-changelog)** — The Keep a Changelog convention and website.
  - Stars ≈6.7k · Haml (site) · MIT · last push 2026-09
  - **Relevance:** The convention Winnow's CHANGELOG already follows.
- **[github.com/nektos/act](https://github.com/nektos/act)** — Runs GitHub Actions workflows locally.
  - Stars ≈72.5k · Go · MIT · last push 2026-10
  - **Relevance:** Tests the Pages and release workflows before pushing.
- **[github.com/JamesIves/github-pages-deploy-action](https://github.com/JamesIves/github-pages-deploy-action)** — GitHub Action that deploys projects to GitHub Pages.
  - Stars ≈4.6k · TypeScript · MIT · last push 2026-11
  - **Relevance:** Branch-based alternative to the official action.

> Non-GitHub note: Codeberg Pages (codeberg.org/Codeberg/pages-server, being succeeded by codeberg.org/git-pages/git-pages) is the main alternative static host. It lives off GitHub, so it is not counted here.

## 26. Monitoring (Zero-Egress-Compatible)

*Nothing in this section may run inside the app (NFR-1). Uptime checks run from outside; analytics belong only on a separate docs or marketing site.*

- **[github.com/upptime/upptime](https://github.com/upptime/upptime)** — Uptime monitor and status page powered entirely by GitHub Actions.
  - Stars ≈17.2k · Markdown (template repo) · MIT · last push 2026-11
  - **Relevance:** Watches the Pages site from outside and adds nothing to the app.
- **[github.com/plausible/analytics](https://github.com/plausible/analytics)** — Privacy-friendly, lightweight web analytics.
  - Stars ≈29.8k · Elixir · AGPL-3.0 · last push 2026-11
  - **Relevance:** Docs or marketing site only, never inside the app (NFR-1).
  - **Flags:** Copyleft (AGPL-3.0) · Docs-site only
- **[github.com/umami-software/umami](https://github.com/umami-software/umami)** — Privacy-focused web analytics.
  - Stars ≈40.1k · TypeScript · MIT · last push 2026-11
  - **Relevance:** Docs or marketing site only, never inside the app (NFR-1).
  - **Flags:** Docs-site only
- **[github.com/louislam/uptime-kuma](https://github.com/louislam/uptime-kuma)** — Self-hosted uptime monitoring tool.
  - Stars ≈94.5k · JavaScript · MIT · last push 2026-11
  - **Relevance:** Alternative to Upptime if a self-hosted monitor is preferred.

> Thin by design: zero egress rules out in-app telemetry entirely.

## 27. Documentation, ADRs & Community Health

- **[github.com/docsifyjs/docsify](https://github.com/docsifyjs/docsify)** — Generates a documentation site from Markdown on the fly, with no build step.
  - Stars ≈31.6k · JavaScript · MIT · last push 2026-11
  - **Relevance:** Matches the no-build ethos for a docs site served from a separate origin.
- **[github.com/vuejs/vitepress](https://github.com/vuejs/vitepress)** — Vite-powered static site generator for documentation.
  - Stars ≈18.5k · TypeScript · MIT · last push 2026-11
  - **Relevance:** Option if the docs adopt a build.
- **[github.com/adr/madr](https://github.com/adr/madr)** — Markdown Architectural Decision Records template.
  - Stars ≈2.6k · Markdown · MIT or CC0-1.0 (dual) · last push 2026-08
  - **Relevance:** Template for the existing docs/adr folder.
- **[github.com/thomvaill/log4brains](https://github.com/thomvaill/log4brains)** — ADR management with a static knowledge-base site.
  - Stars ≈1.6k · TypeScript · Apache-2.0 · last push 2024-12
  - **Relevance:** Publishes docs/adr as browsable docs.
- **[github.com/npryce/adr-tools](https://github.com/npryce/adr-tools)** — Command-line tools for working with architecture decision records.
  - Stars ≈5.8k · Shell · GPL-3.0-or-later · last push 2024-04
  - **Relevance:** Use as a command-line tool only.
  - **Flags:** Dormant · Copyleft (GPL-3.0-or-later)
- **[github.com/joelparkerhenderson/architecture-decision-record](https://github.com/joelparkerhenderson/architecture-decision-record)** — Collection of ADR examples and templates.
  - Stars unknown · Markdown · CC BY-NC-SA 4.0 · last push unknown
  - **Relevance:** Reference corpus for ADR wording; its non-commercial licence means don't copy text into the MIT repo.
  - **Flags:** Non-commercial licence
- **[github.com/all-contributors/all-contributors](https://github.com/all-contributors/all-contributors)** — The all-contributors specification and website for recognizing every kind of contribution; the bot and CLI live in sibling repos.
  - Stars unknown · TypeScript (site) · MIT · last push unknown
  - **Relevance:** Credits testers, translators and screen-reader testers, not just coders.
- **[github.com/EthicalSource/contributor_covenant](https://github.com/EthicalSource/contributor_covenant)** — The Contributor Covenant code of conduct and its website.
  - Stars ≈2.3k · HTML · Hippocratic License 3.0 · last push 2026-10
  - **Relevance:** Source for the planned CODE_OF_CONDUCT.md; the repo itself is under the Hippocratic License, so check the covenant text's own terms before copying.
  - **Flags:** Non-OSI licence
- **[github.com/facebook/docusaurus](https://github.com/facebook/docusaurus)** — React-based documentation site framework.
  - Stars unknown · TypeScript · MIT (docs CC BY 4.0) · last push unknown
  - **Relevance:** Heavier docs option with versioning and i18n.
- **[github.com/squidfunk/mkdocs-material](https://github.com/squidfunk/mkdocs-material)** — Documentation framework built on MkDocs.
  - Stars ≈27.6k · Python · MIT · last push 2026-11
  - **Relevance:** Popular Python docs option.

## 28. Licensing & Compliance

- **[github.com/fsfe/reuse-tool](https://github.com/fsfe/reuse-tool)** — GitHub mirror of the FSFE REUSE tool, which checks and applies SPDX licensing best practices.
  - Stars ≈596 · Python · GPL-3.0-or-later · last push 2026-11
  - **Relevance:** Adds SPDX headers to the single HTML file; the tool's licence doesn't affect its output.
  - **Flags:** Copyleft (GPL-3.0-or-later)
- **[github.com/licensee/licensee](https://github.com/licensee/licensee)** — Detects which licence a project uses; powers GitHub's licence detection.
  - Stars ≈923 · Ruby · MIT · last push 2026-11
  - **Relevance:** Confirms GitHub reads Winnow as MIT.
- **[github.com/github/choosealicense.com](https://github.com/github/choosealicense.com)** — GitHub's licence-chooser site, with licence texts and comparisons.
  - Stars ≈4.2k · HTML · MIT · last push 2026-10
  - **Relevance:** Licence texts and compatibility notes when vetting dependencies for forks.

> Thin spot. Search: `topic:spdx`, `topic:license-compliance`, `topic:reuse`.

## 29. Personal CRM Handoff Targets

*Interoperate through exported files only (vCard or CSV). Never copy code from these AGPL projects into the MIT file.*

- **[github.com/monicahq/monica](https://github.com/monicahq/monica)** — Open-source personal CRM.
  - Stars ≈25.8k · PHP · AGPL-3.0 · last push 2026-10
  - **Relevance:** Primary vCard export target.
  - **Flags:** Copyleft (AGPL-3.0)
- **[github.com/twentyhq/twenty](https://github.com/twentyhq/twenty)** — Open-source CRM positioned as an alternative to Salesforce.
  - Stars ≈60.9k · TypeScript · AGPL-3.0 (some files commercial) · last push 2026-11
  - **Relevance:** CSV-import target for professional-mode tiers.
  - **Flags:** Copyleft (AGPL-3.0)

> Thin spot: few open-source personal CRMs exist. Search: `topic:personal-crm`, `topic:prm`, `"personal relationship manager"`.

## 30. Internationalization & Localization

*For a zero-dependency file, `Intl.PluralRules`, `Intl.ListFormat` and `dir="auto"` cover most needs natively.*

- **[github.com/projectfluent/fluent.js](https://github.com/projectfluent/fluent.js)** — JavaScript implementation of Project Fluent.
  - Stars ≈1k · JavaScript · Apache-2.0 · last push 2026-05
  - **Relevance:** Best plural and gender handling for copy like 'N people set aside'.
- **[github.com/i18next/i18next](https://github.com/i18next/i18next)** — Full-featured internationalization framework.
  - Stars ≈8.7k · JavaScript · MIT · last push 2026-11
  - **Relevance:** Fork option; heavy for one file.
- **[github.com/formatjs/formatjs](https://github.com/formatjs/formatjs)** — ICU MessageFormat libraries and Intl polyfills.
  - Stars ≈14.8k · TypeScript · Per package (MIT and BSD-3-Clause seen) · last push 2026-11
  - **Relevance:** ICU message syntax if strings outgrow Intl.PluralRules.
- **[github.com/codingcommons/typesafe-i18n](https://github.com/codingcommons/typesafe-i18n)** — Small, fully type-safe localization library.
  - Stars ≈2.5k · TypeScript · MIT · last push 2026-03
  - **Relevance:** Pattern for typed message keys through JSDoc.

## 31. Graph Visualization (Optional Expansion)

- **[github.com/graphology/graphology](https://github.com/graphology/graphology)** — Graph data structure and algorithms library for JavaScript.
  - Stars ≈1.8k · JavaScript · MIT · last push 2026-11
  - **Relevance:** Models tiers and people as a graph for an optional network-map view.
- **[github.com/jacomyal/sigma.js](https://github.com/jacomyal/sigma.js)** — WebGL graph renderer built on graphology.
  - Stars ≈12.2k · TypeScript · MIT · last push 2026-11
  - **Relevance:** Renders large tier graphs fully offline.
- **[github.com/cytoscape/cytoscape.js](https://github.com/cytoscape/cytoscape.js)** — Graph theory and visualization library.
  - Stars ≈11.3k · JavaScript · MIT · last push 2026-11
  - **Relevance:** Single-script option for an expansion fork.

## 32. On-Device ML (Fork-Only, Out of Charter Section 1.7)

*Automated tier suggestions and ML ranking of people are explicitly out of scope. Downloading model weights breaks zero egress; bundling them breaks the ~90 KB budget.*

- **[github.com/huggingface/transformers.js](https://github.com/huggingface/transformers.js)** — Runs Transformers models directly in the browser.
  - Stars ≈16.4k · JavaScript · Apache-2.0 · last push 2026-11
  - **Relevance:** Fetches models from the Hub by default, which breaks the CSP and zero egress.
  - **Flags:** Fork-only
- **[github.com/tensorflow/tfjs](https://github.com/tensorflow/tfjs)** — JavaScript library for training and running machine-learning models in the browser and Node.js, with WebGL, WebGPU and WASM backends.
  - Stars ≈19.2k · TypeScript · Apache-2.0 · last push 2026-06
  - **Relevance:** General in-browser inference runtime if a fork ever adds on-device classification; same egress and size caveats as above.
  - **Flags:** Fork-only

> `microsoft/onnxruntime` (ONNX Runtime, including its Web/WASM build) was listed here until November 19, 2026, when git could no longer reach it; it was live the day before and the cause is unknown. Re-check it before relying on it. Its npm package, `onnxruntime-web`, was still available on November 19.

## 33. Awesome Lists & Discovery Hubs

*For continued discovery and, where noted, as listing targets at launch.*

- **[github.com/hueyy/awesome-mastodon](https://github.com/hueyy/awesome-mastodon)** — Curated list of Mastodon tools, including archive viewers.
  - Stars ≈144 · Markdown (list) · CC0-1.0 · last push 2024-10
  - **Relevance:** More archive viewers to mine for the Mastodon importer.
  - **Flags:** Dormant
- **[github.com/pluja/awesome-privacy](https://github.com/pluja/awesome-privacy)** — Curated list of privacy-respecting services and alternatives.
  - Stars ≈20.3k · TypeScript · CC0-1.0 · last push 2026-11
  - **Relevance:** Launch listing target for a verifiably zero-egress tool.
- **[github.com/brunopulis/awesome-a11y](https://github.com/brunopulis/awesome-a11y)** — Curated list of accessibility tools and resources.
  - Stars ≈2k · Markdown (list) · CC0-1.0 · last push 2026-08
  - **Relevance:** Further accessibility tooling and patterns.

> More topics to browse: `topic:local-first`, `topic:single-file`, `topic:data-portability`, `topic:swipe-cards`, `topic:accessible-drag-and-drop`, `topic:confusables`, `topic:vcard`. The two AT Protocol directories found (`beeman/awesome-atproto`, `bluesky-social/atproto-ecosystem`) are archived, so they are omitted.

---

*Verified November 17–18, 2026; re-checked November 19. 200 repositories. Patience pays. 🦞*

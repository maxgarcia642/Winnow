# ADR-001: UI stack — CONFIRMED: zero-dependency vanilla JS, single-file

**Status:** Accepted (supersedes the "Preact + Vite + TS proposed" position of PM plan v1.1 §6.1, via the falsifier that plan attached).

*Updated 2026-12-23. Three of the points below changed when Winnow learned to connect accounts ([ADR-004](ADR-004-connector.md)):*

- *Point 2, zero egress: still true of `index.html`. The second page, `connect.html`, does go online.*
- *Point 4, "copy a file": publish the whole folder. The connector, offline use and installing need the other files. `index.html` on its own still sorts, ranks and exports.*
- *Point 6, the size: both pages are bigger now. The plan sets the 150 KB budget after gzip (NFR-2). Both pages together stay under it, and the test suite checks that.*

**Context:** The plan proposed Preact + Vite + TypeScript, to be confirmed at engine start, with an explicit escape hatch: "if the gesture spike shows the framework complicating Pointer Events handling, drop to vanilla TS for the interaction layer."

**Decision:** Go further: the entire application is one hand-written HTML file with zero dependencies and no build step.

**Why:** (1) *Auditability is the product.* For a tool whose thesis is verifiable privacy, "read this one file" is a categorically stronger audit story than "audit this dependency tree and trust this build pipeline." (2) The CSP meta tag makes zero-egress browser-enforced. (3) Supply-chain risks R6/R7 collapse to zero. (4) GitHub Pages deployment = copy a file. (5) The Pointer Events gesture layer is cleaner without synthetic events — the falsifier's exact concern. (6) The 150 KB budget is met by construction (~90 KB total).

**Trade-offs accepted:** no static types (mitigated by the extracted-CORE test suite running the shipped code verbatim); no component framework (mitigated by a 10-line `el()` helper and disciplined screen sections).

**Reopen if:** the app grows past what one file can carry legibly (~5k lines), or a contributor base demands a conventional toolchain — in which case fork freely; MIT means it.

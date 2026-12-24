# What's in this folder

| File | What it is |
|---|---|
| `Winnow-The-Overgrown-Feed.docx` | The research paper: why follower lists grow wild, and what's known about it |
| `Winnow-Project-Management-Plan.docx` | The plan: requirements, risks, tests, launch |
| `Winnow-Build-Guide.docx` | How to build Winnow step by step, written against 1.0.0-rc.2 |
| `REPO_REFERENCE.md` | 200 GitHub repositories worth knowing for the roadmap and for forks |
| `RELEASING.md` | The checklist for a release, and what to look after between releases |
| `adr/` | The decisions, one per file |
| `demo.gif` | The moving picture in the main README, recorded from the app itself with its made-up people |

## Where the app isn't what the documents say

The three Word documents and the reference list are from before 1.1.0. Where they and a decision record disagree, the record counts.

| The documents say | Winnow does | Why |
|---|---|---|
| It never signs in to a platform or changes anything there (plan 1.7, guide 1.5) | A second window can do both, once you ask it to. The main page still can't. | [ADR-004](adr/ADR-004-connector.md) |
| Followers on Mastodon and Bluesky are out of reach, because no export has them (guide 24.1) | The connector asks the platform for both lists | [ADR-004](adr/ADR-004-connector.md) |
| Preact, TypeScript and a build step (plan 6.1) | Plain HTML, CSS and JavaScript in files you can read | [ADR-001](adr/ADR-001-stack.md) |
| Playwright runs the browser tests (plan 9.1) | `tests/browser.mjs` drives the browser itself | Nothing to install |
| `main` publishes itself when the tests pass (plan 6.7) | It doesn't. Publishing is a switch in the repository's settings. | Going public is a decision, not a side effect |
| Files are read in a web worker (plan 6.5) | They're read on the page | Reading 20,000 people takes under a fifth of a second, so there is nothing to wait for |
| Each swipe is kept with its time and method (plan 6.3) | Only the result and a total are kept | Less to know about how you treat people |
| With reduced motion, cards fade (plan 6.5) | They change at once | Nothing moves at all |
| 300 demo people (plan 6.8) | 120, as the plan's own Appendix C has it | Enough to try everything, in two minutes |
| A vCard export, a JSON Schema and Trusted Types are worth adding (guide 15.6 and 18) | Not built | The first two can wait until someone needs them. The third would add little: the policy already refuses every script but Winnow's own. |
| A type checker, a linter, Lighthouse and signed builds, all on GitHub (reference list, points 1 and 2) | The tests in `tests/`, plus axe-core | They check the policy, the size, that the main page has no code that goes online, and a whole session. The release notes carry the fingerprint of both pages, so anyone can compare. |
| A simulated screen reader in the tests (reference list, point 3) | `tests/browser.mjs` checks what the browser gives a screen reader to say | Nothing to install. How it sounds is for a person to hear, before each release. |
| An optional confidence score for rankings (reference list, point 4) | Not built | Duels ask about each pair once at most, so there's nothing to work a confidence out from. [ADR-003](adr/ADR-003-duel.md) names a library for it, if someone ever wants one. |
| Reading Mastodon's and Bluesky's archive files, and a check for look-alike names (reference list, point 5) | Connecting gets both lists. Look-alikes stay two people, and nothing points them out. | Connecting brings more: no archive says who follows you. A warning can wait until someone needs it. |
| "Save as" through the system's own window (reference list, point 6) | An ordinary download | It works in every browser |

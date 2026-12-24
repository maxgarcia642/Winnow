# Releasing and looking after Winnow

## Before every release

- [ ] `node tests/run-tests.mjs` and `node tests/browser.mjs` pass, and so do the checks on GitHub.
- [ ] If the logic changed a lot: break it on purpose in a few places and see that the tests notice.
- [ ] The moving picture in the README still looks like the app.
- [ ] The version is the same in `index.html` (`WINNOW_VERSION`), `sw.js` (`VERSION`) and `CHANGELOG.md`.
- [ ] If saved sessions changed: one saved by the last release still opens, or people are told before anything is lost.
- [ ] Someone who has never seen it follows the README on a clean computer and gets it running.
- [ ] The three checks below are done, or the release notes say which ones aren't.
- [ ] The release notes give the fingerprint of both pages, so anyone can tell that the file they read is the file they run:

  ```
  node scripts/csp-hash.mjs --files
  ```

- [ ] Once it's online: open it, install it, turn the internet off and open it again.

## The three checks only people can do

A check nobody wrote down can't be looked up later. Add a row each time: no names of testers, but what they used, what went wrong and what was done about it.

| Date | Version | Check | On what | Result |
|---|---|---|---|---|
| | | | | |

**1. The first ten cards.** Two people who have never seen Winnow sort ten cards. Say nothing, and ask them to think aloud. Every hesitation is something to fix on the screen, not in them.

**2. The devices.**

| Device | With | Try |
|---|---|---|
| Windows, Chrome or Edge | NVDA | Import, sort with the keyboard, drag an order (grab, move, drop, cancel), duels, top picks, export |
| Windows, Chrome or Edge | JAWS | The same |
| Windows, Firefox | | The same, by mouse and by keyboard; the copy buttons |
| Mac, Safari | VoiceOver | The same |
| iPhone, Safari | VoiceOver on, then off | Swiping with every pile in view, three taps to set aside, dragging an order, turning it sideways (nothing hides behind the notch), installing, using it in airplane mode |
| Android, Chrome | TalkBack on, then off | The same |
| Any | Keyboard only | A whole session |

**3. Thirty minutes.** 1,000 people at an honest pace, reading every name. Three runs, at least one on a phone. It passes if the middle one takes under 30 minutes. The results screen shows the time.

## Before the first public release

These are switches and decisions only the owner of the repository can make.

- [ ] The name is clear: trademark, app stores, domains.
- [ ] A real account has been connected on Bluesky, Mastodon and GitHub, with one small change made and undone. The tests use make-believe servers.
- [ ] **Pages** is on (Settings → Pages → [Deploy from a branch](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)), with HTTPS enforced.
- [ ] **Private vulnerability reporting** is on ([how](https://docs.github.com/en/code-security/security-advisories/working-with-repository-security-advisories/configuring-private-vulnerability-reporting-for-a-repository)). `CONTRIBUTING.md` sends people there.
- [ ] **Discussions** is on, for questions.
- [ ] The labels `parser-break` and `good first issue` exist. The form for broken exports uses the first one.

## Looking after it

| How often | What |
|---|---|
| About once a week | Read new issues and pull requests. Anything labelled `parser-break` goes first, and gets fixed within a week. |
| Every month | Update the pinned versions in `.github/workflows/checks.yml` on purpose, never automatically. Winnow itself has nothing to update. |
| Every three months, and when someone reports it | Go through the export formats below. |
| Every release that touches sorting, ranking or import | Repeat check 3. |

### Export formats

Platforms change their exports without telling anyone. Ask for a fresh one, load it, and compare the number of people with what the platform says. Write down the date. Keep the file off GitHub. Until then a format rests on descriptions and made-up test files.

| Format | Last loaded from a real export |
|---|---|
| Instagram, JSON | not on record |
| Instagram, HTML | never |
| X archive | never |
| TikTok, JSON | never |
| LinkedIn, Connections.csv | never |
| Facebook, JSON | never |
| YouTube, subscriptions.csv | never |
| Mastodon, following CSV | never |
| Post times for "When do you post?", all seven platforms | never |

The steps under "Where do I get the file?" change as well. So do the buttons Winnow tells people to press on each platform (`PLATFORMS` in `index.html`): the ones for TikTok, Threads and LinkedIn were compared with the platforms' own help pages in December 2026, and the ones for Facebook, YouTube, Reddit and Twitch haven't been checked.

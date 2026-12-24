# Winnow with Maxfolio

**Keep the signal. Let the noise settle — gently.** Load the people you follow and the people who follow you, and go through them one card at a time: right to keep, left to let go. Then Winnow makes the changes on your account, or walks you through them where only you can press the button. Nothing changes until you've seen the full list and said so.

Want more than keep or let go? Sort people into circles you name yourself, and rank them if you like.

*Patience pays. 🦞*

![Sorting made-up people one card at a time, with a finger or the arrow keys, and the list that comes out at the end](docs/demo.gif)

## Try it in 10 seconds

Open `index.html`. That's the install. Click **"try the demo"** for 120 fictional people and take the full loop for a spin. Or flip the **Maxfolio** switch in the title bar and practise on people who don't exist.

## What it can do on each platform

| Platform | Get your people in | After you swipe |
|---|---|---|
| **Bluesky** | Connect | Winnow unfollows and follows back |
| **Mastodon** | Connect, or the CSV from your settings | Winnow unfollows, removes followers and follows back |
| **GitHub** | Connect | Winnow unfollows and follows back |
| **Instagram** | Export ZIP, JSON or HTML | You press, Winnow guides: unfollow, and remove followers if your account is private |
| **X** | Archive ZIP | You press, Winnow guides: unfollow, remove followers |
| **TikTok** | Export JSON | You press, Winnow guides: unfollow, remove followers |
| **LinkedIn** | Connections CSV | You press, Winnow guides: remove connections |
| **Facebook** | Export JSON | You press, Winnow guides: unfriend |
| **YouTube** | Subscriptions CSV from Takeout | You press, Winnow guides: unsubscribe |
| **Threads, Reddit, Twitch** | Paste a list | You press, Winnow guides |

"Guides" means Winnow opens each profile, copies the name, tells you which button to press, keeps count, and suggests a break every 25. Winnow isn't connected to those platforms, and it won't fake it by scripting their sites: X [permanently bans](https://docs.x.com/developer-guidelines) accounts for that and Instagram [restricts](https://help.instagram.com/740480200552298/) them. [ADR-004](docs/adr/ADR-004-connector.md) says why each platform is where it is.

Bluesky and GitHub have no way for an app to remove a follower, so Winnow says so instead of offering it.

## Connecting an account

Press Bluesky, Mastodon or GitHub on the start screen. A second window opens.

1. **Load.** Type your handle. These lists are normally public, so this needs no sign-in.
2. **Swipe** in the main window. Nothing is sent anywhere while you do.
3. **Sign in**, once you've chosen what to change:
   - *Mastodon*: approve Winnow on your own server.
   - *GitHub*: a link opens GitHub's token form, already filled in. The token can only change who you follow and lasts one day.
   - *Bluesky*: one click if Winnow is on a web address. From a file on your computer, use an app password, which can do more than change follows, so delete it afterwards.
4. **Check the list** and press the button. Changes go out one at a time, at the pace the platform allows. You can stop at any point, carry on, and undo follows and unfollows.
5. **Disconnect.** Sign-ins are only ever held in memory. Closing the window forgets them.

## Maxfolio: practise on people who don't exist

The switch in the title bar turns Winnow into Maxfolio, a parody of a professional network from an older web. Same cards, same keys, nobody real. Connect, pass, take their job, or post about how humbled you were to meet them.

Most of what they're called, what they say and what they're paid comes from the original Maxfolio's lists: more than 400 lines, some of them shortened. Some swipes get an answer. A job comes with its first task. A post gets one stranger's reply, or nobody sees it. And some of the people you connect with turn out to be a match, who will never write.

It uses eight tricks that real networks use, such as streaks, bait and a list with no end. When one catches you, Maxfolio stops and tells you what it was, how it works, what's fair to say against that, and which research it comes from. After that, every card that plays the same trick says so. The **Normalcy Meter** keeps count. It counts tricks in a parody app; it isn't a diagnosis of anything.

One part is about you. **When do you post?** takes your export from Instagram, X, Facebook, TikTok, LinkedIn, Reddit or Mastodon and shows the hours and years you post. It uses the times, never the words, and keeps nothing.

Flip the switch back and you're on the card you left. Your own list is never touched, and nothing in Maxfolio is saved.

## Why “Winnow”

Winnowing is the ancient act of tossing threshed grain into the wind: the chaff blows aside, the grain falls back — nothing burned, only separated. That is this app, with one deliberate inversion the interface states outright: **people are never the chaff.** The noise being separated is *attention*, and every person set aside is kept whole, restorable, and never deleted. The kept-category is named “Set Aside,” not “Trash,” and binned cards drift up on the wind rather than dropping into a can — the metaphor is in the pixels, not just the name. (The name itself remains a working title pending trademark/collision clearance; see the project plan’s launch gate.)

That still holds now that Winnow can act on your account. Letting someone go keeps them on your list, and an unfollow can be undone. Removing a follower can't be undone from your side, so it's off until you tick it.

## The privacy claim, and how to check it yourself

There are two pages, and only one can go online.

- **`index.html` is the app.** It can't send or fetch anything. A `Content-Security-Policy` at the top of the file *forbids* the browser from doing it, so this isn't a promise, it's enforced by your own browser.
- **`connect.html` is the connector.** It opens only when you press a platform's button. Once it knows which account you mean, it locks itself to that account's servers and names them at the bottom of the window.

If you never connect an account, Winnow is what it always was: one HTML file that sorts an exported follower list into circles you name, and nothing you load leaves the browser.

Check it:

1. Open `index.html`, then your browser's DevTools → **Network** tab.
2. Use the app end to end: import, swipe, rank, export. After the first load, **no request ever fires**.
3. Connect an account and open DevTools in the second window too. Every request goes to the servers it names.

There is no Winnow server, so there is nobody in the middle. Links to people's profiles open in a new tab when you click them.

If you opt in to saving, your session is stored in this browser's local database **on your device only** (IndexedDB). One tap wipes it. Sign-ins are never saved. The files you download hold your sorted list, ranks included, so look after them like any other private file. One thing to know if you host this on GitHub Pages: all your projects there share one address as far as the browser is concerned, so another of your own pages could read a saved session.

## What it does

- **Import**: connect an account, or load an export: Instagram, X, TikTok, LinkedIn, Facebook, YouTube, Mastodon, any CSV, a DOCX, or plain pasted text. ZIPs work as they are. Malformed lines are *reported*, never silently dropped. A structure-seeking detector survives modest export-format drift and degrades with a clear message when it can't.
- **Swipe**: one card at a time, by finger, mouse, arrow keys or the buttons underneath. The quick sweep has four piles: keep, let go, follow back, not sure. Or sort into four circles you name, with an optional rough sweep first. Undo, skip, live pace and projected finish. With both lists loaded you can go through only the people who don't follow you back.
- **Apply**: tick what you want done, leave anyone out, and let the connector or the guide do it. Come back later and it remembers what's done.
- **Rank (optional)**: after sorting into circles, order the people within any tier. Small tiers: drag, press ↑ ↓, or type a position (with a complete keyboard path). Mid tiers: drag, or quick "who's closer?" duels with the honest count shown up front and a stop-anytime exit that keeps a valid partial order. Big tiers: pick-and-order a top 10 — the rest stay comfortably unranked. You can switch between the three and keep the people you've placed, and undo any order from the results screen. The bin is never rankable. **Rankings are private, reversible, and entirely optional — a triage-only session is a complete session.**
- **Modes**: personal tiers (Dunbar-legible defaults, or the Family / Greatest Friends / Genuine Buddies / Circumstantial preset) or professional networking (Strategic / Active / Bridging-Dormant / Aspirational + contact-cadence hints in the export).
- **Export**: CSV and JSON with a per-entry `rank` field (empty = unranked), for everyone or for one pile. Re-importing a Winnow JSON restores everything, rankings included. A CSV can't bring back piles and order. Contact managers have no field for a rank, so map it to a numeric custom field or a tag such as `rank-01`.
- **PWA**: served over HTTPS with the companion `sw.js` + `manifest.webmanifest`, it installs and works fully offline (connecting needs the internet, of course).

## Known limitations

- Winnow makes the changes itself on Bluesky, Mastodon and GitHub only. Everywhere else you press the buttons.
- An export is a snapshot. Someone who followed you after you asked for it isn't in it.
- X leaves names out of its archive, so those cards show an account number and a link.
- A saved session lives in one browser on one device, and clearing that browser's data clears it too. Download the JSON if it matters: it's the one format that brings everything back.
- In the CSV, a name that looks like a formula gets a `'` in front so a spreadsheet won't run it. Some spreadsheets drop the `'` when you save the file again.
- It's only in English.

## Keyboard reference

| Key | Quick sweep | Circles | Maxfolio |
|---|---|---|---|
| → | keep | tier 3 | connect |
| ← | let go | tier 1 | pass |
| ↑ | follow back | tier 2 | take their job |
| ↓ | not sure | tier 4 | post about it |
| Space | let go | set aside (kept) | pass |

**Z** undoes, **S** skips to the end (in Maxfolio it asks for someone else), **Esc** closes a notice. In ranking lists: Tab to a ⇅ handle, Space to grab, ↑↓ to move, Space to drop, Esc to cancel, or use a row's ↑ ↓ buttons or its "move to" box. In duels: ← left card, → right card, Z undo. The ? in the title bar explains the rest.

## Deploy your own

It's a static folder. GitHub Pages: push it, enable Pages, done. No build step exists.

Bluesky's one-click sign-in identifies an app by the web address of `client-metadata.json`. The file in this repository is for `https://maxgarcia642.github.io/Winnow/`. If you host Winnow anywhere else, change the addresses in it to yours. Without that, Bluesky still works with an app password.

After editing the script or the styles in either page, run `node scripts/csp-hash.mjs --write`. Each page allows exactly one script and one style sheet, by their hashes, so an edited page won't work until you do.

## Tests

```
node tests/run-tests.mjs
node tests/browser.mjs
```

Both need nothing but Node.js 22 or newer; the second also needs Chrome, Edge or Chromium. GitHub runs them on every pull request.

**The first** extracts the logic **verbatim from `index.html` and `connect.html`**, so it exercises exactly what ships. It covers the parsers (including malformed-input accounting), the session engine (undo/skip/bin/restore, two-pass, serialize/restore), the ranking mathematics against the documented worst-case table, duel bounds at n=12/30/50, the **anytime-stop consistency property at every possible stop point**, estimate accuracy (±10%), tier-size routing, export fidelity (rank column, tier-then-rank ordering, bin always null), and lossless JSON re-import. Maxfolio's people, what a swipe on them gets back, its meter and the post times from seven platforms are covered too. The connector runs against make-believe Bluesky, Mastodon and GitHub servers that check signatures, expire sign-ins, ask for pauses and refuse the wrong person.

**The second** opens the pages in a real browser, sorts, ranks and exports 120 people, and counts every request on the way, the service worker's included. It fails if there is even one during the session. Then it connects a made-up account, makes two changes and takes them back, with the test itself playing GitHub, and loads files from two exports at once. It also checks that the browser refuses outside requests and foreign scripts, that everything on the screens it comes to has a name a screen reader can say, that a screen reader is told where a person went, who is next and every step of ordering by keyboard, that all the piles fit on two small phones, even under a long name, that in Maxfolio they fit under the longest card it can deal and what a swipe gets back is in front of none of them, and that Winnow opens with the server gone. On GitHub, axe-core's accessibility rules run on those screens as well, in light and in dark.

Re-check that every repository in the reference list still exists (needs only git, no token):

```
node scripts/verify-repo-links.mjs
```

## What still needs a human

Automated checks pass; these need live people, devices and accounts, and remain open by design. [The release checklist](docs/RELEASING.md) says how to do each one and where to write down the result.

- Connect a real account on each of Bluesky, Mastodon and GitHub, and apply one small change. The tests use make-believe servers.
- Load a real export from each platform. The tests only use made-up files. Least certain are Facebook, YouTube Takeout, Mastodon, Instagram's web-page version, and the post times behind "When do you post?".
- First-ten-cards protocol with two first-time users (zero instruction)
- Device matrix pass (iOS Safari gestures, Android, VoiceOver + NVDA + JAWS on the reorder flow)
- The 30-minute benchmark on a real 1,000-entry export, at least one run on mobile

## Contributing

New export formats, translations and reports from devices nobody has tried are the most welcome. [CONTRIBUTING.md](CONTRIBUTING.md) has the setup, which takes a minute, and what won't be merged. If an export won't load, [say so here](https://github.com/maxgarcia642/Winnow/issues/new?template=broken-export.yml), with every name changed.

## Design provenance

This tool is the artifact of a 57-page research paper and a 56-page project management plan (both in `docs/`, next to `docs/REPO_REFERENCE.md`, a verified list of 200 GitHub repositories for the roadmap and for forks). `docs/Winnow-Build-Guide.docx` explains how to build the app step by step, with tested fixes for twelve findings in rc.2. Those documents predate the connector; where they say Winnow never signs in to a platform, ADR-004 is the current decision. [docs/README.md](docs/README.md) lists where the app went another way than its plan, and why.

Architecture decisions are recorded in `docs/adr/`. Four worth knowing: the app has **no dependencies and no build step** so the privacy claim stays auditable by reading (ADR-001), the duel flow is binary insertion with a human comparator, bounded by the comparison mathematics in the plan's Section 7.2 (ADR-003), everything that goes online lives in its own page (ADR-004), and Maxfolio is a switch inside the app, not a second one (ADR-005).

## Credits

[Maxfolio](https://github.com/maxgarcia642/maxfolio-networking-parody) began as an app of its own, and there's a lot more in it than fits here. Its look in this version is inspired by [98.css](https://github.com/jdan/98.css) and [7.css](https://github.com/khang-nd/7.css), both MIT. The styles themselves are written from scratch.

## License

MIT. Fork freely — that's the point.

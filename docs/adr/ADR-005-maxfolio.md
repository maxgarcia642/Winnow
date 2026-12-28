# ADR-005: Maxfolio is a switch inside Winnow, not a second app

**Status:** Accepted, 2026-12-23. Point 6 was added the day after.

**Context:** [Maxfolio](https://github.com/maxgarcia642/maxfolio-networking-parody) is the maintainer's parody of a professional network: made-up people, made-up jobs, a look from an older web. On its own it needs Next.js and a database. Winnow asks for hundreds of small decisions about real people. Its demo shows you the controls, but nothing in it says how the feed got so full. The maintainer asked for Maxfolio to live inside Winnow as a mode.

**Decision:**

1. A switch in the title bar, on every screen. On, the same cards deal people who don't exist. Off, you're back exactly where you were.
2. Same engine, separate session. Your own list is parked while the switch is on. Nothing in Maxfolio can change it, and it's the only one that is ever saved. If the connector window finishes a change in the meantime, your own list records it.
3. Made-up people have no platform, no link and no account, so no swipe on them can reach one.
4. Maxfolio is honest about itself. It uses eight tricks that real networks use. When one catches you it stops, names it, explains it, says what's fair to hold against the explanation, and gives the source. Until then the Normalcy Meter lists it by name only: Maxfolio's own research says a trick explained in advance teaches less than one you've just walked into. After that, every card that plays it is labelled. The visit counter is the only streak, and it's there to be caught by. The Meter counts tricks in a parody app. It isn't a diagnosis, and the screen says so.
5. "When do you post?" is the one part that's about you. It uses the times in an export, never the words, and keeps nothing.
6. Some swipes get an answer, and it's dealt with the person: a first task for the job you take, one stranger's reply to a post or none, a species and a wish for about three in ten of the people you connect with. Nine lines in ten are the original's, from its job board, matchmaker, opinions and replies, some of them shortened. Names that looked like a real company's were left out. Because the answer is dealt and not rolled when you swipe, one seed tells one story, and the tests can read it. The answer stays up about as long as it takes to read: 60 ms a letter, and never under 2.6 seconds. A tap or Esc sends it away sooner. If the swipe is the one a trick is named for, the answer waits until that has been read. Undo takes a swipe back with its job and its answer. On a phone the answer lies across the top edge of the next card, never in front of a pile or of the next name.
7. Accounts, saved profiles, and a job board or a feed that other people write to need a server, so they stay in the original. The market graph, the songs and the video reviews stay there too, to keep Winnow small. The weekly reminders Maxfolio's guide plans for tricks you've met are left out because nothing is kept between visits.

**Why not a page of its own:** the connector got one because it needs different permissions ([ADR-004](ADR-004-connector.md)). Maxfolio needs none, and practising on the same cards is the point.

**Trade-offs accepted:**

- **Size.** Maxfolio and the new look added 21 KB to `index.html`, 9 KB of it after gzip. The original's lists and the answers added another 15 KB, 7 KB after gzip. The plan's budget is 150 KB gzipped, and both pages together use 88 KB of it.
- **A short phone.** With a job taken, the line above the card can run to three lines. When a card needs the room, that line is cut to one line first and the card's own note after it, so that every pile stays on the screen. A screen reader still gets the whole line. The tests try it on two small phones with the longest card Maxfolio can deal.
- **Sources.** Each trick names the research behind it. The abstracts or records of Maertens et al. (2021), Rajkumar et al. (2022) and Monge Roffarello et al. (2023) were checked for this change. The other references come from Maxfolio's own notes and still need a second look.
- **No evidence yet that it helps.** Nobody has tested whether practising here makes anyone better at spotting these tricks elsewhere. The screen says that too.

**Reopen if:** Maxfolio needs to remember something between visits, or the file gets too long to read in one sitting ([ADR-001](ADR-001-stack.md) draws that line at about 5,000 lines; it's at 2,700). The answer then is a page of its own.

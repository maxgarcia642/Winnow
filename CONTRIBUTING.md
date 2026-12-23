# Contributing to Winnow

Winnow is two hand-written pages with no dependencies and no build step. There's little to set up, and you can read all of it.

## Set up

1. Clone the repository and open `index.html` in a browser. That's the app, running.
2. For the tests you need [Node.js](https://nodejs.org) 22 or newer. One of them also needs Chrome, Edge or Chromium.
3. To try installing it, or using it offline, serve the folder (`python3 -m http.server`) and open `http://localhost:8000`.

| Where | What |
|---|---|
| `index.html` | The app. It can't go online. |
| `connect.html` | The connector, the only page that can. |
| `sw.js`, `manifest.webmanifest`, `icon*` | Installing and working offline |
| `tests/` | The tests |
| `docs/adr/` | Why things are the way they are. Read these before changing how something works. |

In both pages, the logic that needs no screen sits between two comments (`CORE-START` and `CORE-END`, `CONNECT-CORE-START` and `CONNECT-CORE-END`). The tests cut that part out and run it as it is, so keep `document` and `window` out of it.

## Make a change

Each page only accepts the one script and the one style sheet whose hashes are written at its top. After editing either, update the hashes, then run the tests:

```
node scripts/csp-hash.mjs --write
node tests/run-tests.mjs
node tests/browser.mjs
```

GitHub runs both tests on every pull request, and adds [axe-core](https://github.com/dequelabs/axe-core)'s accessibility rules.

## What a pull request needs

- **One purpose.** Two small ones are easier to say yes to than one big one.
- **A test** that fails without your change.
- **The keyboard.** Anything you can do with a finger or a mouse also works with keys, and says what it did to a screen reader.
- **A line in `CHANGELOG.md`**, written for the people who use Winnow.
- **A decision record** in `docs/adr/`, if you're changing a decision. Add a new one instead of rewriting the old.

### Adding an export format

These are the most welcome changes of all, along with translations and reports from devices nobody has tried yet.

- Put the parser in the CORE part and write its tests before any buttons.
- Account for every line. Each one becomes a person or is reported with a reason. Nothing disappears silently.
- Make up the names in your test data. **Never commit a real export**, not even your own: it's a list of other people.

## What won't be merged

These are decisions, not oversights. The licence is MIT, so if you see it differently, a fork is a fine answer.

- A server, an account with Winnow, sync, or any kind of tracking
- Anything that lets `index.html` go online, or `connect.html` talk to anyone but the account you connected
- Scripts that press the buttons on a platform's own site ([ADR-004](docs/adr/ADR-004-connector.md) has the reasons)
- Suggestions of who to keep or drop, scores for people, or rankings made by a machine
- Sharing or comparing rankings between people

## Security problems

If you've found a way to get at someone's list or their sign-in, please don't put the details in a public issue. Use **Report a vulnerability** on the repository's [Security tab](https://github.com/maxgarcia642/Winnow/security). If that button isn't there, open an issue that only says you've found a security problem, and the maintainer will find a private way to talk.

## When you'll hear back

One person looks after Winnow, about once a week. Exports that stopped loading go first, and the aim is to fix those within a week.

Everyone here is expected to follow the [code of conduct](CODE_OF_CONDUCT.md).

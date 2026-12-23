# Winnow: rules for coding agents

Winnow sorts the people you follow. What it sells is a privacy promise anyone can check by reading two files, so every change has to leave that promise true. The background is in `docs/Winnow-Build-Guide.docx`, chapters 1 and 25; decisions are in `docs/adr/`.

## Five rules

1. **Files you can read.** `index.html` and `connect.html` are written by hand: no dependencies, no build step, no generated or minified code (ADR-001).
2. **Nothing leaves the device unless the user sends it.** `index.html` never goes online. Only `connect.html` can, only to the servers of the account the user named, and only after they press the button (ADR-000, ADR-004).
3. **Nobody is deleted.** Letting go of someone keeps them on the list, and every decision can be undone. Where a platform can't undo something, say so before it happens.
4. **Say what things cost.** Show how many choices a ranking takes before it starts. Never make a number up.
5. **Everything works from the keyboard,** and a screen reader hears what happened.

## After every change

```
node scripts/csp-hash.mjs --write   # after editing the script or the styles in either page, or they won't load
node tests/run-tests.mjs
node tests/browser.mjs              # needs Chrome, Edge or Chromium
```

Show the output. Don't say something works because it should.

## Where things go

- Logic that needs no screen goes between `CORE-START` and `CORE-END` in `index.html`, or `CONNECT-CORE-START` and `CONNECT-CORE-END` in `connect.html`. No `document` or `window` in there: the tests run that part in Node.
- A new function the tests need must also be added to the list at the top of `tests/run-tests.mjs` or `tests/connector.mjs`.
- `sw.js` keeps copies of the app's own files. A new file the app needs goes into its `ASSETS`, and a new version changes its `VERSION`.
- Maxfolio is a parody inside the same app (ADR-005). While it's on, the user's own session is put aside, and nothing in Maxfolio may touch or save it.

## Never

- Loosen a `Content-Security-Policy`. If one really has to change, stop and ask.
- Use `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon` or `RTCPeerConnection` in `index.html`, or `innerHTML` with anything but an empty string anywhere. Text from files and platforms goes in as text.
- Drop a line of an import silently. Each one becomes a person or is reported with a reason.
- Leave a function that does nothing, or a comment that describes something the code doesn't do.
- Script a platform's own website, or say Winnow did something it only guided the user to do.
- Put a real person's name, handle or export into the repository. Test data is made up.
- Log a sign-in, save it, or send it to `index.html`.

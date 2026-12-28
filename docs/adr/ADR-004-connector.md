# ADR-004: Connecting accounts and applying changes, in a separate window

**Status:** Accepted, 2026-12-23. Replaces one clause of ADR-000: "export-reading only (no platform write actions, ever)". The rest of ADR-000 stands: no server, no Winnow accounts, MIT, public.

**Context:** Winnow ended where the work began. You sorted a thousand people, exported a file, and then had to unfollow them by hand. ADR-000 ruled out doing it for you, because an app that signs in to platforms is harder to trust. The maintainer has now asked for it: connect, even temporarily, and apply the swipes.

**Decision:**

1. `index.html` still can't go online. Its Content-Security-Policy hasn't loosened: no `connect-src`, no outside scripts.
2. A second page, `connect.html`, is the only part that can. It opens in its own window when you press a platform's button, loads your lists, signs you in, shows every change it is about to make, and makes them one at a time.
3. The two pages talk by `postMessage`. Each listens only to the window it opened or was opened by. On a web address it also checks that the message comes from the same site; files opened from disk have no address to check. Each checks every field it receives. The connector never sends a sign-in to the main page.
4. Once the connector knows which account you mean, it adds a stricter policy that allows only that account's servers, and lists them at the bottom of the window. Browsers only ever let a policy get tighter, so this can't be undone while the window is open.
5. Sign-ins live in memory only. Closing the window forgets them. "Disconnect" also cancels them at Bluesky and Mastodon, and a GitHub token can be revoked from the window.
6. It asks for the least the platform offers. Bluesky: create and delete follow records. Mastodon: read your own account, change follows. GitHub: a token limited to "Followers", valid for one day.
7. Where a platform gives a web page no way to change follows, Winnow doesn't fake one. It opens each profile, says which button to press, and keeps count. It never scripts a platform's website ([X](https://docs.x.com/developer-guidelines) bans accounts for it, [Instagram](https://help.instagram.com/740480200552298/) restricts them) and never asks for a platform's main password.

| Platform | Loads your lists | Makes the changes | Why |
|---|---|---|---|
| Bluesky | yes | unfollow, follow | [permissions](https://atproto.com/specs/permission) can be limited to follows; removing a follower isn't offered |
| Mastodon | yes | unfollow, remove follower, follow | [accounts API](https://docs.joinmastodon.org/methods/accounts/) |
| GitHub | yes | unfollow, follow | [followers API](https://docs.github.com/en/rest/users/followers); removing a follower isn't offered |
| Instagram | from your export | guided | its [API](https://developers.facebook.com/documentation/instagram-platform/overview) covers posts, comments and messages, not follows |
| X | from your archive | guided | [paid per action](https://docs.x.com/x-api/getting-started/pricing), needs your own developer app, and refuses calls from a web page |
| TikTok, Threads, LinkedIn, Facebook, YouTube, Reddit, Twitch | from your export or a pasted list | guided | not connected |

**Why a second page and not a second mode:** a policy covers a whole page. If `index.html` could reach one platform, "this page can't send your list anywhere" would stop being something your browser enforces and become something we promise.

**Trade-offs accepted:**

- Two files to audit instead of one. Each stands alone and can be read top to bottom.
- `connect.html` starts with `connect-src https:`, because Mastodon and Bluesky accounts can live on any server. The lock in point 4 closes that as soon as the account is known.
- On GitHub Pages, all of one person's projects share one origin. Another project on the same `github.io` address could read a session that you chose to save, though not a sign-in, because those are never stored. A custom domain or running the file locally avoids it.
- Bluesky's one-click sign-in needs a public address with `client-metadata.json` next to the page. From a file on disk it falls back to an app password, which can do more than change follows. The window says so.
- The Project Management Plan and the Build Guide in `docs/` were written before this. Where they say Winnow never signs in to a platform, this record is the current decision.

**Reopen if:** a platform changes what a web page may do (either way), or the connector needs a server to keep working. A server would break ADR-000, so the answer then is to drop that platform back to the guide.

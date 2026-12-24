/* The connector's logic, extracted verbatim from connect.html and run against make-believe servers.
   Nothing here touches the network. Called by run-tests.mjs. */
import fs from "node:fs";
import { createHash } from "node:crypto";
import { compileFunction } from "node:vm";

const html = fs.readFileSync(new URL("../connect.html", import.meta.url), "utf8");
const block = /\/\* ===CONNECT-CORE-START===[\s\S]*?\*\/([\s\S]*?)\/\* ===CONNECT-CORE-END=== \*\//.exec(html);
export const C = compileFunction(block[1] + `
  return { CONNECT_VERSION, clean, htmlToText, waitFor, nextLink, sha256url, newDpopKey, dpopSend, bskyHandle, didDocUrl, bskyClient, bskyAllows,
           makeBluesky, mastoHandle, makeMastodon, ghLogin, makeGitHub, GH_NEW_TOKEN, BSKY_SCOPE, checkPlan, undoItems, Runner };`,
  [], { filename: "connect.html", lineOffset: html.slice(0, html.indexOf(block[1])).split("\n").length - 1 })();      // so an error names the page's own line

const reply = (status, body, headers) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers });
/* routes: "METHOD host/path" → (request) => Response. A request to anywhere else fails like a dead connection. */
function server(routes){
  const log = [];
  return { log, net: async (url, init) => {
    const u = new URL(url), key = ((init && init.method) || "GET") + " " + u.host + u.pathname; log.push(key);
    if (!routes[key]) throw new TypeError("no route: " + key);
    return routes[key]({ url: u, q: u.searchParams, headers: new Headers(init && init.headers), body: init && init.body });
  } };
}
const fails = async (fn, re) => { try { await fn(); return false; } catch (e){ return re.test(e.message); } };
const json = (rq) => JSON.parse(rq.body);

/* a Bluesky server that insists on everything the real one does: proof signatures, nonces, PKCE, token expiry */
function fakeBluesky(){
  const ME = "did:plc:aaaaaaaaaaaaaaaaaaaaaaaa", st = { ME, token: "", expired: false, revoked: [], sub: ME, scope: C.BSKY_SCOPE, deleted: [], created: [], badProofs: 0, challenge: "", refreshes: 0, seen: new Set() };
  const dec = (x) => JSON.parse(Buffer.from(x, "base64url").toString());
  const proofOk = async (rq, method, nonce, token) => {
    const [h, b, s] = (rq.headers.get("DPoP") || "..").split("."), head = dec(h), body = dec(b);
    const key = await crypto.subtle.importKey("jwk", head.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    const good = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, Buffer.from(s, "base64url"), new TextEncoder().encode(h + "." + b));
    const fine = good && head.typ === "dpop+jwt" && head.alg === "ES256" && !head.jwk.d && body.htm === method && body.htu === rq.url.origin + rq.url.pathname && Math.abs(body.iat - Date.now() / 1000) < 5
      && body.ath === (token ? createHash("sha256").update(token).digest("base64url") : undefined) && !st.seen.has(body.jti);
    st.seen.add(body.jti); if (!fine) st.badProofs++;
    return fine && body.nonce === nonce;
  };
  const auth = (fn) => async (rq) => await proofOk(rq, "POST", "auth-nonce") ? fn(rq) : reply(400, { error: "use_dpop_nonce" }, { "DPoP-Nonce": "auth-nonce" });
  const repo = (fn) => async (rq) => {
    const t = (rq.headers.get("Authorization") || "").replace(/^DPoP /, "");
    if (!await proofOk(rq, "POST", "pds-nonce", t)) return reply(401, { error: "use_dpop_nonce" }, { "DPoP-Nonce": "pds-nonce" });
    return t !== st.token || st.expired ? reply(401, { error: "invalid_token", message: "expired" }) : fn(json(rq));
  };
  const tokens = () => { st.token = "access-" + (++st.refreshes); st.expired = false; return reply(200, { access_token: st.token, refresh_token: "refresh-" + st.refreshes, sub: st.sub, scope: st.scope, expires_in: 1800 }); };
  const person = (n) => ({ did: "did:plc:" + n.repeat(24), handle: n + ".example", displayName: n.toUpperCase(), description: "about\n" + n });
  const follows = [["b", "r1"], ["c", "r2"], ["b", "r3"]];              // following the same person twice does happen
  const X = "public.api.bsky.app/xrpc/", P = "pds.example/xrpc/com.atproto.repo.";
  return Object.assign(st, server({
    ["GET " + X + "com.atproto.identity.resolveHandle"]: (rq) => rq.q.get("handle") === "fern.example" ? reply(200, { did: ME }) : reply(400, { error: "InvalidRequest" }),
    ["GET plc.directory/" + ME]: () => reply(200, { service: [{ id: "#atproto_pds", type: "AtprotoPersonalDataServer", serviceEndpoint: "https://pds.example" }] }),
    ["GET " + X + "app.bsky.actor.getProfile"]: () => reply(200, { handle: "fern.example", followsCount: 2, followersCount: 1 }),
    "GET pds.example/.well-known/oauth-protected-resource": () => reply(200, { authorization_servers: ["https://auth.example"] }),
    "GET auth.example/.well-known/oauth-authorization-server": () => reply(200, { issuer: "https://auth.example", pushed_authorization_request_endpoint: "https://auth.example/par", authorization_endpoint: "https://auth.example/authorize",
      token_endpoint: "https://auth.example/token", revocation_endpoint: "https://auth.example/revoke", client_id_metadata_document_supported: true }),
    ["GET " + X + "app.bsky.graph.getFollows"]: (rq) => rq.q.get("cursor") ? reply(200, { follows: [person("c")] }) : reply(200, { follows: [person("b")], cursor: "2" }),
    "POST auth.example/par": auth((rq) => { st.challenge = rq.body.get("code_challenge"); st.par = Object.fromEntries(rq.body); return reply(201, { request_uri: "urn:req:1" }); }),
    "POST auth.example/token": auth((rq) => rq.body.get("grant_type") === "refresh_token" ? (rq.body.get("refresh_token") === "refresh-" + st.refreshes ? tokens() : reply(400, { error: "invalid_grant" }))
      : rq.body.get("code") === "good" && createHash("sha256").update(rq.body.get("code_verifier")).digest("base64url") === st.challenge ? tokens() : reply(400, { error: "invalid_grant" })),
    "POST auth.example/revoke": auth((rq) => { st.revoked.push(rq.body.get("token")); return reply(200, {}); }),
    ["GET " + P + "listRecords"]: () => reply(200, { records: follows.map(([n, k]) => ({ uri: "at://" + ME + "/app.bsky.graph.follow/" + k, value: { subject: "did:plc:" + n.repeat(24) } })) }),
    ["POST " + P + "deleteRecord"]: repo((d) => { st.deleted.push(d.rkey); return reply(200, {}); }),
    ["POST " + P + "createRecord"]: repo((d) => { st.created.push(d.record.subject); return reply(200, { uri: "at://" + ME + "/app.bsky.graph.follow/new1" }); }),
  }));
}

export async function connectorTests(ok, section){
  section("Connector: reading what people type and what servers send");
  {
    ok(C.bskyHandle("@Fern") === "fern.bsky.social" && C.bskyHandle("https://bsky.app/profile/fern.example/post/1") === "fern.example" && C.bskyHandle("no spaces allowed") === "", "Bluesky handles, with or without @, link or domain");
    const m = C.mastoHandle("@fern@social.example"), l = C.mastoHandle("https://social.example/@fern");
    ok(m.user === "fern" && m.server === "social.example" && l.user === "fern" && l.server === "social.example" && !C.mastoHandle("fern") && !C.mastoHandle("fern@localhost"), "Mastodon addresses and links; a bare name or local host is refused");
    ok(C.ghLogin("https://github.com/fern-glade?tab=x") === "fern-glade" && C.ghLogin("bad--name") === "" && C.ghLogin("../user") === "", "GitHub usernames can't smuggle in a path");
    ok(C.didDocUrl("did:plc:aaaaaaaaaaaaaaaaaaaaaaaa").startsWith("https://plc.directory/") && C.didDocUrl("did:web:fern.example") === "https://fern.example/.well-known/did.json" && C.didDocUrl("did:web:localhost%3A8080") === "", "account addresses resolve to https only");
    ok(C.clean("a\u202eb\u0000 c\n\nd") === "ab c d" && C.clean("x".repeat(300)).length === 200, "hidden and direction-flipping characters are stripped, long text is cut");
    ok(C.htmlToText("<p>Hi <b>you</b></p><p>&lt;script&gt; &amp; co</p>") === "Hi you <script> & co", "profile HTML becomes plain text");
    const t0 = performance.now(), junk = C.htmlToText("Hi <b" + "<".repeat(1e5));
    ok(junk === "Hi" && performance.now() - t0 < 2000, "a profile full of broken tags can't freeze the page");
    const H = (o) => new Headers(o), now = 1700000000000;
    ok(C.waitFor(H({ "retry-after": "30" }), now) === 30000 && C.waitFor(H({ "ratelimit-reset": String(now / 1000 + 90) }), now) === 90000 && C.waitFor(H({ "x-ratelimit-reset": new Date(now + 5000).toISOString() }), now) === 5000 && C.waitFor(H({}), now) === 60000, "wait times read in all three styles, a minute when unsaid");
    ok(C.nextLink('<https://a.example/2>; rel="next", <https://a.example/0>; rel="prev"', "https://a.example") === "https://a.example/2" && C.nextLink('<https://evil.example/2>; rel="next"', "https://a.example") === "", "next-page links are followed only on the same server");
    ok(await C.sha256url("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk") === "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM", "PKCE matches the worked example in RFC 7636");
  }

  section("Connector: Bluesky");
  {
    const page = "https://me.example/Winnow/", client = { id: page + "client-metadata.json", redirect: page + "connect.html" };
    ok(C.bskyClient(new URL(page), { client_id: client.id, redirect_uris: [client.redirect] }).id === client.id && C.bskyClient(new URL(page), { client_id: "https://other.example/x", redirect_uris: [] }) === null, "one-click sign-in only when the metadata file is for this address");
    ok(C.bskyClient(new URL("http://127.0.0.1:8080/index.html")).id.startsWith("http://localhost?redirect_uri=http%3A%2F%2F127.0.0.1") && C.bskyClient(new URL("http://localhost:8080/")) === null, "and on 127.0.0.1 while developing");
    const own = JSON.parse(fs.readFileSync(new URL("../client-metadata.json", import.meta.url), "utf8"));
    ok(C.bskyClient(new URL(own.client_uri), own).id === own.client_id && own.scope === C.BSKY_SCOPE && own.token_endpoint_auth_method === "none" && own.dpop_bound_access_tokens === true, "the metadata file in this repository fits its own address and asks for the same permission as the app");

    const s = fakeBluesky(), a = C.makeBluesky(s.net, { client });
    ok(await fails(() => a.find("nobody.example"), /doesn't know/), "an unknown handle gets a plain answer");
    const acct = await a.find("fern.example"), list = await a.list("following", {});
    ok(acct.id === s.ME && list.length === 2 && list[1].username === "c.example" && list[0].bio === "about b", "account found, both pages loaded, bios flattened");
    ok(["https://public.api.bsky.app", "https://plc.directory", "https://pds.example", "https://auth.example"].every((h) => a.hosts.includes(h)) && a.hosts.length === 4, "it knows exactly which servers it needs");

    ok(await fails(() => a.passwordSignIn("hunter2 is my password"), /isn't an app password/) && !s.log.some((x) => /createSession/.test(x)), "a main password is refused without being sent");
    const go = await a.oauthStart();
    ok(s.par.scope === C.BSKY_SCOPE && s.par.response_mode === "fragment" && /action=create&action=delete$/.test(C.BSKY_SCOPE), "asks only to create and delete follows");
    ok(new URL(go.url).searchParams.get("request_uri") === "urn:req:1" && !/challenge|scope/.test(go.url), "the sign-in link carries a reference, not the details");
    ok(await fails(() => a.oauthFinish({ state: "someone-else", code: "good", iss: "https://auth.example" }), /wasn't started here/), "a reply this window didn't ask for is ignored");
    const g2 = await a.oauthStart();
    ok(await fails(() => a.oauthFinish({ state: g2.state, code: "good", iss: "https://evil.example" }), /different server/), "a reply from another server is refused");
    s.sub = "did:plc:zzzzzzzzzzzzzzzzzzzzzzzz"; const g3 = await a.oauthStart();
    ok(await fails(() => a.oauthFinish({ state: g3.state, code: "good", iss: "https://auth.example" }), /different account/) && s.revoked.length === 1 && !a.signedIn, "signing in as someone else stops, and that sign-in is cancelled");
    s.sub = s.ME; let refused = 0;
    for (const scope of ["atproto", "atproto repo:app.bsky.graph.follow?action=create", ""]){ s.scope = scope; const g = await a.oauthStart(); if (await fails(() => a.oauthFinish({ state: g.state, code: "good", iss: "https://auth.example" }), /didn't give permission/) && !a.signedIn) refused++; }
    ok(refused === 3 && s.revoked.length === 4, "a sign-in that comes back without the permission is refused and cancelled");
    const F = "repo:app.bsky.graph.follow", both = "action=create&action=delete";
    ok([F + "?" + both, F, "repo:*", "repo:*?" + both, "repo?collection=app.bsky.graph.follow&" + both, "repo?collection=app.bsky.feed.like&collection=app.bsky.graph.follow&" + both, F + "?action=create " + F + "?action=delete", "transition:generic"].every((x) => C.bskyAllows("atproto " + x))
      && ![F + "?action=delete", F + "?action=create&action=update", "repo:app.bsky.feed.post", "repo:app.bsky.feed.post?" + both, "rpc:*", "transition:email"].some((x) => C.bskyAllows("atproto " + x)) && !C.bskyAllows(F) && !C.bskyAllows(null), "every way of writing the permission is understood, and half of it isn't enough");
    s.scope = C.BSKY_SCOPE; const g4 = await a.oauthStart(); await a.oauthFinish({ state: g4.state, code: "good", iss: "https://auth.example" });
    ok(a.signedIn && s.badProofs === 0, "signed in; every signature checked out");

    await a.prepare([], {});
    const B = { kind: "unfollow", username: "b.example", rid: "did:plc:" + "b".repeat(24) };
    ok((await a.act(B)).status === "done" && s.deleted.join() === "r1,r3", "unfollowing removes both records when someone was followed twice");
    ok((await a.act(B)).status === "already" && s.deleted.length === 2, "doing it again changes nothing");
    s.expired = true; const before = s.refreshes;
    ok((await a.act(Object.assign({}, B, { kind: "follow" }))).status === "done" && s.refreshes === before + 1 && s.created.length === 1, "expired access is renewed mid-run and the change still goes through once");
    ok((await a.act(Object.assign({}, B, { kind: "follow" }))).status === "already", "following twice doesn't make a second record");
    ok((await a.act({ kind: "remove", rid: B.rid })).status === "failed", "removing a follower is refused, since Bluesky can't");
    ok((await a.act({ kind: "follow", username: B.rid })).status === "already" && await fails(() => a.act({ kind: "follow", username: "nobody.example" }), /can't find this handle/), "someone known only by account number is still found, and a missing handle isn't called deleted");
    ok(await a.signOut() && s.revoked.length === 5 && !a.signedIn, "disconnecting cancels the sign-in at Bluesky");
  }

  section("Connector: Mastodon");
  {
    const st = { calls: [], revoked: 0, busy: 0 }, B = "social.example/api/v1/", who = (id, acct) => ({ id, acct, username: acct, display_name: acct, note: "<p>hi</p>", url: "https://social.example/@" + acct, last_status_at: "2024-03-01" });
    const s = server({
      ["GET " + B + "accounts/lookup"]: (rq) => rq.q.get("acct") === "fern" ? reply(200, Object.assign(who("1", "fern"), { following_count: 2, followers_count: 0 })) : reply(404, { error: "Record not found" }),
      ["GET " + B + "accounts/1/following"]: (rq) => rq.q.get("max_id") ? reply(200, [who("3", "wren@else.example")]) : reply(200, [who("2", "moss")], { Link: '<https://social.example/api/v1/accounts/1/following?max_id=9>; rel="next"' }),
      ["POST " + B + "apps"]: (rq) => { st.app = Object.fromEntries(rq.body); return reply(200, { client_id: "cid", client_secret: "sec" }); },
      "POST social.example/oauth/token": (rq) => ["good", "other"].includes(rq.body.get("code")) && rq.body.get("code_verifier") ? reply(200, { access_token: rq.body.get("code") === "good" ? "tok" : "tok-other" }) : reply(400, { error: "invalid_grant" }),
      ["GET " + B + "accounts/verify_credentials"]: (rq) => rq.headers.get("Authorization") === "Bearer tok" ? reply(200, who("1", "fern")) : rq.headers.get("Authorization") === "Bearer tok-other" ? reply(200, who("7", "moss")) : reply(401, {}),
      ["POST " + B + "accounts/2/unfollow"]: () => st.busy-- > 0 ? reply(429, { error: "Too many" }, { "Retry-After": "90" }) : (st.calls.push("unfollow 2"), reply(200, { following: false })),
      ["POST " + B + "accounts/3/remove_from_followers"]: () => (st.calls.push("remove 3"), reply(200, { followed_by: false })),
      ["POST " + B + "accounts/6/follow"]: () => (st.calls.push("follow 6"), reply(200, { following: false, requested: true })),
      ["POST " + B + "accounts/6/unfollow"]: () => (st.calls.push("unfollow 6"), reply(200, { following: false })),
      ["POST " + B + "accounts/7/unfollow"]: () => (st.calls.push("unfollow 7"), reply(200, { following: false })),
      ["POST " + B + "accounts/5/unfollow"]: () => reply(200, { following: true }),
      ["POST " + B + "accounts/4/unfollow"]: () => reply(404, { error: "Record not found" }),
      ["POST " + B + "accounts/4/remove_from_followers"]: () => reply(404, { error: "Not Found" }),
      "POST social.example/oauth/revoke": () => { st.revoked++; return reply(200, {}); },
    });
    const a = C.makeMastodon(s.net, { redirect: "" });
    ok(await fails(() => a.find("@fern@dead.example"), /Couldn't reach dead\.example.*paste its link/), "a dead address suggests pasting the profile link");
    await a.find("@fern@social.example");
    const l = await a.list("following", {});
    ok(l.length === 2 && l[0].username === "moss@social.example" && l[1].username === "wren@else.example" && l[0].last === "2024-03-01" && l[0].bio === "hi", "lists page through, and local names get their server");
    const g0 = await a.oauthStart();
    ok(await fails(() => a.oauthFinish({ state: "someone-else", code: "good" }), /wasn't started here/), "a reply this window didn't ask for is ignored");
    ok(await fails(() => a.oauthFinish({ state: g0.state, code: "other" }), /signed in as @moss, not @fern/) && !a.signedIn && st.revoked === 1, "signing in as someone else stops, and that sign-in is cancelled");
    const g = await a.oauthStart();
    ok(st.app.scopes === "read:accounts write:follows" && g.typed && new URL(g.url).searchParams.get("code_challenge_method") === "S256", "asks for follows only, and for a typed code when there's no web address");
    ok(await fails(() => a.oauthFinish({ state: g.state, code: "typo" }), /didn't work/), "a mistyped code can be tried again");
    await a.oauthFinish({ state: g.state, code: " good " });
    ok(a.signedIn, "signed in as the right account");
    st.busy = 1; let waited = 0;
    const r = new C.Runner([{ key: "a", kind: "unfollow", rid: "social.example/2", username: "moss@social.example" }, { key: "b", kind: "remove", rid: "social.example/3", username: "wren@else.example" }, { key: "c", kind: "follow", rid: "social.example/6", username: "w" }, { key: "d", kind: "unfollow", rid: "social.example/4", username: "x" }, { key: "e", kind: "remove", rid: "social.example/4", username: "x" }], a, { sleep: async (ms) => { waited += ms; }, now: () => 0 });
    let read = 0; await a.prepare(r.items, { onCount: (n) => { read = n; } }); const how = await r.run();
    ok(read === 2 && how === "finished" && st.calls.join() === "unfollow 2,remove 3,follow 6" && waited === 90000 + 4 * 1100, "waits exactly as long as the server asks, and keeps its own pace in between");
    ok(r.results.map((x) => x.status).join() === "done,done,done,gone,failed" && /approve/.test(r.results[2].why) && /too old/.test(r.results[4].why), "pending requests, vanished accounts and old servers are each told apart");
    ok((await a.act({ kind: "unfollow", rid: "social.example/5", username: "y" })).status === "failed", "a server that says yes but changes nothing isn't believed");
    const act = async (kind, id) => (await a.act({ kind, rid: "social.example/" + id, username: "z" })).status;
    ok(await act("follow", 3) === "already" && !st.calls.includes("follow 3"), "someone you follow already isn't followed again, and Undo won't unfollow them");
    const seven = await a.act({ kind: "unfollow", rid: "social.example/7", username: "z" });
    ok(seven.status === "already" && /taken back/.test(seven.why) && st.calls.includes("unfollow 7"), "someone you don't follow counts as already done. A request they haven't answered is taken back, and it says so");
    ok(await act("unfollow", 6) === "done" && await act("unfollow", 6) === "already", "a request made in this run can be undone, once");
    let sent = null; a.leave((u, b) => { sent = [u, b.get("token")]; });
    ok(sent && sent[0] === "https://social.example/oauth/revoke" && sent[1] === "tok", "closing the window still cancels the sign-in");
    ok(await a.signOut() && st.revoked === 2, "so does Disconnect");
  }

  section("Connector: GitHub");
  {
    const st = { put: 0, del: 0, killed: null }, T = "github_pat_" + "a".repeat(30), T2 = "github_pat_" + "c".repeat(30), signed = (rq) => rq.headers.get("Authorization") === "Bearer " + T;
    const s = server({
      "GET api.github.com/users/Fern": () => reply(200, { login: "Fern", following: 1, followers: 0 }),
      "GET api.github.com/users/Fern/following": () => reply(200, [{ login: "Moss" }]),
      "GET api.github.com/user": (rq) => signed(rq) ? reply(200, { login: "Fern" }) : rq.headers.get("Authorization") === "Bearer " + T2 ? reply(200, { login: "Moss" }) : /^Bearer ghp_/.test(rq.headers.get("Authorization")) ? reply(200, { login: "Fern" }, { "X-OAuth-Scopes": "repo" }) : reply(401, { message: "Bad credentials" }),
      "DELETE api.github.com/user/following/Moss": (rq) => { if (signed(rq)) st.del++; return reply(204); },
      "PUT api.github.com/user/following/wren": (rq) => { if (signed(rq)) st.put++; return reply(204); },
      "PUT api.github.com/user/following/heath": () => reply(404, { message: "Not Found" }), "GET api.github.com/users/heath": () => reply(200, { login: "heath" }),
      "PUT api.github.com/user/following/ghost": () => reply(404, { message: "Not Found" }), "GET api.github.com/users/ghost": () => reply(404, { message: "Not Found" }),
      "POST api.github.com/credentials/revoke": (rq) => { st.killed = json(rq).credentials[0]; st.anon = !rq.headers.get("Authorization"); return reply(202, {}); },
    });
    const a = C.makeGitHub(s.net); await a.find("Fern");
    ok(await fails(() => a.tokenSignIn("my password"), /doesn't look like/) && await fails(() => a.tokenSignIn("github_pat_" + "z".repeat(30)), /didn't accept/), "things that aren't tokens, and dead tokens, are refused");
    ok(await fails(() => a.tokenSignIn("ghp_" + "b".repeat(30)), /user:follow/), "a token without the follow permission is caught before the run");
    ok(await fails(() => a.tokenSignIn(T2), /belongs to @Moss, not @Fern/) && !a.signedIn, "so is a token that belongs to someone else");
    await a.tokenSignIn(T); await a.prepare([], {});
    ok((await a.act({ kind: "unfollow", username: "Moss" })).status === "done" && (await a.act({ kind: "unfollow", username: "Moss" })).status === "already" && st.del === 1, "unfollow once, then it's already done");
    ok((await a.act({ kind: "follow", username: "wren" })).status === "done" && (await a.act({ kind: "follow", username: "wren" })).status === "already" && st.put === 1, "follow once, too");
    const no = await a.act({ kind: "follow", username: "heath" }), gone = await a.act({ kind: "follow", username: "ghost" });
    ok(no.status === "failed" && /Followers/.test(no.why) && gone.status === "gone", "a 404 for lack of permission isn't mistaken for a deleted account");
    ok(await a.revoke() && st.killed === T && st.anon && !a.signedIn, "the token can be killed at GitHub from here");
    const u = new URL(C.GH_NEW_TOKEN);
    ok(u.host === "github.com" && u.searchParams.get("followers") === "write" && u.searchParams.get("expires_in") === "1", "the make-a-token link asks for one permission, for one day");
  }

  section("Connector: plan and runner");
  {
    const one = [{ key: "k", kind: "unfollow", username: "a" }];
    ok(C.checkPlan({ platform: "github", session: 17, items: one }).session === 17 && C.checkPlan({ platform: "github", session: "17", items: one }).session === 0, "a plan remembers which list it belongs to, so late results can't land in another one");
    ok(["constructor", "__proto__", "toString"].every((platform) => C.checkPlan({ platform, items: one }) === null), "odd platform names are refused, not looked up");
    const p = C.checkPlan({ platform: "bluesky", account: { id: "x", handle: "h" }, items: [{ key: "k1", kind: "unfollow", username: "a" }, { key: "k1", kind: "unfollow", username: "a" }, { key: "k2", kind: "remove", username: "b" }, { key: "k3", kind: "delete everything", username: "c" }, null, { key: "k4", kind: "follow" }] });
    ok(p.items.length === 1 && p.items[0].key === "k1", "repeats, unknown actions and anything the platform can't do are dropped");
    ok(C.checkPlan({ platform: "instagram", items: [{ key: "k", kind: "unfollow", username: "a" }] }) === null && C.checkPlan(null) === null, "a plan for a platform it can't reach is refused");
    const items = (n, kind) => Array.from({ length: n }, (_, i) => ({ key: "k" + i, kind: kind || "unfollow", username: "u" + i })), quick = { sleep: async () => {}, now: () => 0 };
    const r1 = new C.Runner(items(6), { pace: {}, act: async (it) => { if (it.key === "k2") r1.stop(); return { status: "done" }; } }, quick);
    ok(await r1.run() === "stopped" && r1.left === 3 && await r1.run() === "finished" && r1.results.length === 6, "stop finishes the change in hand; carrying on repeats nobody");
    let signed = false; const r2 = new C.Runner(items(3), { pace: {}, act: async (it) => { if (it.key === "k1" && !signed) throw Object.assign(new Error("ran out"), { signin: true }); return { status: "done" }; } }, quick);
    ok(await r2.run() === "signin" && r2.left === 2 && (signed = true) && await r2.run() === "finished" && r2.tally().done === 3, "an expired sign-in pauses the run and loses nobody");
    const r3 = new C.Runner(items(9), { pace: {}, act: async () => { throw new Error("no"); } }, quick);
    ok(await r3.run() === "trouble" && r3.results.length === 5, "five failures in a row pause the run instead of hammering on");
    let naps = 0; const r4 = new C.Runner(items(2), { pace: {}, act: async () => { throw Object.assign(new Error("slow down"), { wait: 3600000 }); } }, { now: () => 0, sleep: async () => { naps++; r4.stop(); } });
    ok(await r4.run() === "stopped" && r4.results.length === 0 && naps === 1, "stop works during an hour-long pause, and that person isn't marked as failed");
    const back = C.undoItems([{ status: "done", item: { key: "a", kind: "unfollow" } }, { status: "already", item: { key: "b", kind: "unfollow" } }, { status: "done", item: { key: "c", kind: "remove" } }, { status: "done", item: { key: "d", kind: "follow" } }]);
    ok(back.map((x) => x.key + x.kind).join() === "dunfollow,afollow", "undo reverses only what was really changed and can be put back");
  }
}

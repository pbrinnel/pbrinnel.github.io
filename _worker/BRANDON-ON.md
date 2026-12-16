# Brand-On Worker

Backs the IDEAS board in `brand-on.html`. Source: `brandon-on-worker.js`. Nobody
chooses a password: Paul mints each person a random two-word ID like `amber-otter`
(offline) and the Worker only ever stores its SHA-256. The ID is guessable on
purpose (about 22 bits, no login throttle): this is all in good fun.

## Deploy (Cloudflare dashboard, no wrangler)

1. **Storage & Databases → KV → Create namespace**, name `brandon-on`.
2. **Workers & Pages → Create → Worker**, name `brandon-on`, Deploy the hello-world, then **Edit code**, paste all of `brandon-on-worker.js` over it, Deploy.
3. Worker → **Settings → Bindings → Add → KV namespace**: variable name `BRANDON_ON`, namespace `brandon-on`.
4. Worker → **Settings → Variables and Secrets → Add**, type **Secret**: `SESSION_SECRET`, a long random string (`openssl rand -base64 36`). Changing it later signs everyone out; they just log in again.
5. Note the Worker's `https://brandon-on.<account>.workers.dev` URL; the page's `BOARD_URL`-style constant points at it.

Re-pasting new code later needs only step 2.

## Mint a user

```bash
node _worker/brandon-on-mint.js "Handle"
```

It prints the ID (give it to the person; nothing stores it, only its hash goes in KV)
and a KV key + value. In the dashboard: **KV → brandon-on → Add entry**, paste the
key (`user:<64 hex>`) and the value (`{"name":"Handle","made":"..."}`). The person
can sign in straight away. Handles: up to 20 characters, letters, digits, space `. _ ' -`.

- **Revoke** someone: delete their `user:` key. Their token stops working on the next call.
- **Lost ID**: delete the old key, mint a new one.
- The ID is two words from `brandon-on-words.txt` (2048 words); the Worker lowercases and treats any spaces or hyphens as one space.

## Set an idea's status

KV → `brandon-on` → open the entry `idea:<id>` (the ids are listed in the `ideas`
entry; the title is inside each record). Edit the JSON's `"status"` to one of
`OPEN`, `PLANNED`, `DONE`, `NOT NOW` and save. Anything else shows as OPEN.
To remove an idea, delete its `idea:<id>` entry; the list skips ids with no
record (also drop the id from `ideas` to free a slot toward the 200 cap).

## Limits (flat consts at the top of the Worker; the page must mirror them)

| What | Value |
|---|---|
| Title / details / handle | 60 / 400 / 20 characters |
| Games | `BRANDON`, `BRANDON 2`, `BRAND-ON` |
| Ideas stored | 200 (then 409 "board is full") |
| New ideas | 1 per user per minute, 5 per UTC day (429) |
| Login | no throttle; a wrong ID and an unknown one get the same 401 |
| Session | 30 days; every call re-checks the user's KV key |
| Request body | 2048 bytes (413) |
| CORS | `https://paulbrinnel.com`, `https://www.paulbrinnel.com`, `http://localhost:8912`, `:8913`; any other `Origin` gets 403 |

Free-plan note: a board read is one KV read per idea (at most 201), and a vote or
idea is 2-3 writes, far inside the daily KV allowance for a dozen people. KV is
eventually consistent: a vote may take a few seconds to show from another location.

## API

JSON throughout; errors are `{"error":"..."}`. Authed calls send `Authorization: Bearer <token>`.

- `POST /login` `{phrase}` (the two-word ID goes in the field called `phrase`) → `{token, name, exp}` (exp is unix seconds) or 401
- `GET /me` → `{name}`
- `GET /ideas` (token optional, marks `mine`) → `{ideas:[{id,title,body,game,by,votes,mine,status,at}]}`, most votes first, then newest
- `POST /ideas` `{title, body, game}` → 201 + the idea; 400 / 409 / 429
- `POST /ideas/:id/vote` → `{votes, mine}`; toggles, one vote per user per idea

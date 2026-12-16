// Brand-On: the launcher's news / IDEAS board for BRANDON and BRANDON 2.
// Deploy as its own Cloudflare Worker (name it `brandon-on`) with
//   - a KV namespace `brandon-on`, bound as BRANDON_ON
//   - one secret: SESSION_SECRET (a long random string; see BRANDON-ON.md)
// Kept in the repo so the deployed source is not only living in the dashboard.
// Written to also run under Node (WebCrypto, fetch API Response), for tests.
//
// The page (brand-on.html) must keep TITLE_MAX, BODY_MAX, NAME_MAX and GAMES the
// same as below; the server is the authority, the page only mirrors it.
//
//   POST /login            { phrase }                -> { token, name, exp }
//   GET  /me         (auth)                          -> { name }
//   GET  /ideas      (public; Bearer marks `mine`)   -> { ideas: [ ... ] }
//   POST /ideas      (auth) { title, body, game }    -> the idea
//   POST /ideas/:id/vote (auth) toggles the vote     -> { votes, mine }
//
// An idea: { id, title, body, game, by, votes, mine, status, at }.
// Errors are always { error: "short message" } with the right status.
//
// Nobody signs up. Paul mints a user offline (brandon-on-mint.js): a random
// two-word ID like "amber-otter" (generated, never typed or chosen), and a KV
// entry user:<SHA-256(normalised ID)> = {"name","made"}. This is all in good
// fun, so the ID is guessable on purpose: there is no pepper and no login
// throttle. The ID is only ever sent to /login and is never stored or logged. Deleting a user's KV key revokes them, tokens included, because every
// authed call re-checks that the key still exists.
//
// KV keys:
//   user:<uid>   {name, made}                      written by hand only
//   ideas        ["<id>", ...]                     index, newest last
//   idea:<id>    {id,title,body,game,by,uid,status,at,voters:[uid,...]}
//   rate:<uid>   {last, day, n}                    new-idea limiter
// A vote is a uid in the idea's `voters`, so one vote per user per idea holds by
// construction and the count can never drift from the voters. KV is eventually
// consistent and writes are read-modify-write; at a dozen people that is fine.
// Paul sets an idea's status by editing `status` in idea:<id> in the dashboard.

const TITLE_MAX = 60;
const BODY_MAX = 400;
const NAME_MAX = 20;
const IDEAS_MAX = 200;
const GAMES = ['BRANDON', 'BRANDON 2', 'BRAND-ON'];
const STATUSES = ['OPEN', 'PLANNED', 'DONE', 'NOT NOW'];
const BODY_BYTES_MAX = 2048;       // request bodies; a full idea is about 600
const SESSION_DAYS = 30;
const IDEA_GAP_MS = 60 * 1000;     // one new idea per user per minute
const IDEAS_PER_DAY = 5;

const ORIGINS = [
  'https://paulbrinnel.com',
  'https://www.paulbrinnel.com',
  'http://localhost:8912',
  'http://localhost:8913',
];

const enc = new TextEncoder();

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// ---- crypto -----------------------------------------------------------------

const b64url = bytes => {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64url = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const hex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');

const hmacKey = (secret, usage) =>
  crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, usage);
const hmac = async (secret, msg) =>
  crypto.subtle.sign('HMAC', await hmacKey(secret, ['sign']), enc.encode(msg));

// both must match brandon-on-mint.js
const normalise = p => String(p).toLowerCase().trim().split(/[\s-]+/).filter(Boolean).join(' ');

// verify() compares in constant time
async function makeToken(env, uid, exp) {
  const body = b64url(enc.encode(JSON.stringify({ uid, exp })));
  return body + '.' + b64url(await hmac(env.SESSION_SECRET, body));
}
async function readToken(env, token) {
  const [body, sig, extra] = String(token).split('.');
  if (!body || !sig || extra !== undefined) return null;
  try {
    const ok = await crypto.subtle.verify('HMAC', await hmacKey(env.SESSION_SECRET, ['verify']), unb64url(sig), enc.encode(body));
    if (!ok) return null;
    const { uid, exp } = JSON.parse(new TextDecoder().decode(unb64url(body)));
    if (typeof uid !== 'string' || !Number.isFinite(exp) || exp * 1000 < Date.now()) return null;
    return { uid, exp };
  } catch {
    return null;
  }
}

// ---- http -------------------------------------------------------------------

function corsFor(origin) {
  const h = { 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type,Authorization', Vary: 'Origin' };
  if (origin && ORIGINS.includes(origin)) h['Access-Control-Allow-Origin'] = origin;
  return h;
}
const reply = (cors, data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

async function readJson(request) {
  const declared = Number(request.headers.get('Content-Length') || 0);
  if (declared > BODY_BYTES_MAX) throw new HttpError(413, 'Request too big.');
  const text = await request.text();
  if (enc.encode(text).length > BODY_BYTES_MAX) throw new HttpError(413, 'Request too big.');
  try {
    const v = JSON.parse(text);
    if (v && typeof v === 'object' && !Array.isArray(v)) return v;
  } catch {}
  throw new HttpError(400, 'Bad request.');
}

// Text from a person: control characters out, < and > out (the page escapes on
// output as well, this only keeps markup from being stored), spaces collapsed.
const clean = (v, multiline) => {
  let s = String(v ?? '').normalize('NFC').replace(/[<>]/g, '');
  s = multiline ? s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u2028\u2029]/g, '')
                : s.replace(/[\u0000-\u001F\u007F-\u009F\u2028\u2029]/g, ' ');
  return s.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
};

// ---- auth -------------------------------------------------------------------

async function authed(env, request, required) {
  const m = /^Bearer (\S+)$/.exec(request.headers.get('Authorization') || '');
  const t = m && (await readToken(env, m[1]));
  const user = t && (await env.BRANDON_ON.get('user:' + t.uid, 'json'));
  if (!user || typeof user.name !== 'string') {
    if (required) throw new HttpError(401, 'Please sign in again.');
    return null;
  }
  return { uid: t.uid, name: user.name };
}

async function login(env, request) {
  const body = await readJson(request);
  const phrase = typeof body.phrase === 'string' && body.phrase.length <= 200 ? normalise(body.phrase) : '';
  // wrong ID and unknown user are the same lookup and the same answer
  const uid = phrase ? hex(await crypto.subtle.digest('SHA-256', enc.encode(phrase))) : '';
  const user = uid && (await env.BRANDON_ON.get('user:' + uid, 'json'));
  if (!user || typeof user.name !== 'string') throw new HttpError(401, "That ID didn't work.");
  const exp = Math.floor(Date.now() / 1000) + SESSION_DAYS * 86400;
  return { token: await makeToken(env, uid, exp), name: user.name, exp };
}

// ---- ideas ------------------------------------------------------------------

const publicIdea = (i, uid) => ({
  id: i.id, title: i.title, body: i.body, game: i.game, by: i.by,
  votes: i.voters.length, mine: !!uid && i.voters.includes(uid),
  status: STATUSES.includes(i.status) ? i.status : 'OPEN', at: i.at,
});

async function listIdeas(env, uid) {
  const ids = (await env.BRANDON_ON.get('ideas', 'json')) || [];
  const rows = await Promise.all(ids.map(id => env.BRANDON_ON.get('idea:' + id, 'json')));
  return rows
    .filter(i => i && Array.isArray(i.voters))
    .map(i => publicIdea(i, uid))
    .sort((a, b) => b.votes - a.votes || (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
}

async function createIdea(env, request, me) {
  const body = await readJson(request);
  if (typeof body.title !== 'string' || (body.body !== undefined && typeof body.body !== 'string')) {
    throw new HttpError(400, 'Bad request.');
  }
  const title = clean(body.title, false);
  const text = clean(body.body, true);
  if (!title) throw new HttpError(400, 'Give your idea a title.');
  if (title.length > TITLE_MAX) throw new HttpError(400, `Title is over ${TITLE_MAX} characters.`);
  if (text.length > BODY_MAX) throw new HttpError(400, `Details are over ${BODY_MAX} characters.`);
  if (!GAMES.includes(body.game)) throw new HttpError(400, 'Pick a game.');

  const now = Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  const rate = (await env.BRANDON_ON.get('rate:' + me.uid, 'json')) || { last: 0, day, n: 0 };
  if (rate.day !== day) { rate.day = day; rate.n = 0; }
  if (now - rate.last < IDEA_GAP_MS) throw new HttpError(429, 'One idea a minute. Try again shortly.');
  if (rate.n >= IDEAS_PER_DAY) throw new HttpError(429, `That's ${IDEAS_PER_DAY} ideas today. Come back tomorrow.`);

  const ids = (await env.BRANDON_ON.get('ideas', 'json')) || [];
  if (ids.length >= IDEAS_MAX) throw new HttpError(409, 'The board is full for now.');

  const idea = {
    id: hex(crypto.getRandomValues(new Uint8Array(6))), title, body: text, game: body.game,
    by: me.name, uid: me.uid, status: 'OPEN', at: new Date(now).toISOString(), voters: [],
  };
  rate.last = now; rate.n++;
  await env.BRANDON_ON.put('idea:' + idea.id, JSON.stringify(idea));
  await env.BRANDON_ON.put('ideas', JSON.stringify([...ids, idea.id]));
  await env.BRANDON_ON.put('rate:' + me.uid, JSON.stringify(rate), { expirationTtl: 2 * 86400 });
  return publicIdea(idea, me.uid);
}

async function toggleVote(env, id, me) {
  const idea = await env.BRANDON_ON.get('idea:' + id, 'json');
  if (!idea || !Array.isArray(idea.voters)) throw new HttpError(404, 'No such idea.');
  const at = idea.voters.indexOf(me.uid);
  if (at >= 0) idea.voters.splice(at, 1); else idea.voters.push(me.uid);
  await env.BRANDON_ON.put('idea:' + id, JSON.stringify(idea));
  return { votes: idea.voters.length, mine: at < 0 };
}

// ---- entry ------------------------------------------------------------------

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const cors = corsFor(origin);
    try {
      if (origin && !ORIGINS.includes(origin)) throw new HttpError(403, 'Not allowed from here.');
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      if (!env.BRANDON_ON || !env.SESSION_SECRET) throw new HttpError(500, 'Not set up yet.');

      const { pathname } = new URL(request.url);
      const path = pathname.replace(/\/+$/, '') || '/';
      const get = request.method === 'GET', post = request.method === 'POST';

      if (path === '/login' && post) return reply(cors, await login(env, request));
      if (path === '/me' && get) return reply(cors, { name: (await authed(env, request, true)).name });
      if (path === '/ideas' && get) {
        const me = await authed(env, request, false);
        return reply(cors, { ideas: await listIdeas(env, me && me.uid) });
      }
      if (path === '/ideas' && post) {
        const me = await authed(env, request, true);
        return reply(cors, await createIdea(env, request, me), 201);
      }
      const v = /^\/ideas\/([0-9a-f]{1,32})\/vote$/.exec(path);
      if (v && post) return reply(cors, await toggleVote(env, v[1], await authed(env, request, true)));

      throw new HttpError(path === '/login' || path === '/me' || path.startsWith('/ideas') ? 405 : 404, 'Not found.');
    } catch (e) {
      if (e instanceof HttpError) return reply(cors, { error: e.message }, e.status);
      return reply(cors, { error: 'Something went wrong.' }, 500);
    }
  },
};

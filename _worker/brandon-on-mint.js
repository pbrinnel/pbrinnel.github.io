#!/usr/bin/env node
// Mints one Brand-On user. Run it on your own machine, never on the server.
//
//   node _worker/brandon-on-mint.js "Handle"
//
// It draws two random words from brandon-on-words.txt with a CSPRNG (an ID like
// "amber-otter") and prints the ID, to hand to the person, and the KV key and
// value to paste into Workers KV -> brandon-on. The key is user:<SHA-256 of the
// ID>, so the namespace never holds an ID. Deleting the KV key revokes the
// person. The Worker normalises IDs the same way as normalise() below: keep the
// two in step. Guessable on purpose (about 22 bits); this is all in good fun.

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const WORDS_PER_ID = 2;
const NAME_MAX = 20;

const normalise = p => String(p).toLowerCase().trim().split(/[\s-]+/).filter(Boolean).join(' ');

const name = process.argv.slice(2).join(' ').trim();
if (!name || name.length > NAME_MAX || !/^[A-Za-z0-9][A-Za-z0-9 ._'-]*$/.test(name)) {
  console.error(`Usage: node _worker/brandon-on-mint.js "Handle"   (1-${NAME_MAX} chars: letters, digits, space . _ ' -)`);
  process.exit(1);
}

const words = fs.readFileSync(path.join(__dirname, 'brandon-on-words.txt'), 'utf8').split('\n').map(w => w.trim()).filter(Boolean);
if (words.length !== 2048 || new Set(words).size !== 2048) {
  console.error(`brandon-on-words.txt must hold exactly 2048 distinct words (has ${words.length}).`);
  process.exit(1);
}

const phrase = normalise(Array.from({ length: WORDS_PER_ID }, () => words[crypto.randomInt(words.length)]).join(' '));
const uid = crypto.createHash('sha256').update(phrase).digest('hex');
const value = JSON.stringify({ name, made: new Date().toISOString() });

console.log(`
ID for ${name} (not stored anywhere; the KV key is only its hash):

    ${phrase.replace(' ', '-')}

Paste into Cloudflare -> Workers KV -> brandon-on -> Add entry:

  Key:    user:${uid}
  Value:  ${value}
`);

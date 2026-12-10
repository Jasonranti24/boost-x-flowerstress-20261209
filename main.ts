// flowerstress entry for the 9 December 2026 Boost-X round.
// The four posts live in POSTS.json. When the house grades this
// entry it runs this file, which makes sure each address really
// points at one public X post, then hands the file over by copying
// it into the output folder.
//
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const botRoot = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outRoot = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const listName = 'POSTS.json';
const goodHosts = ['x.com', 'twitter.com', 'www.x.com', 'www.twitter.com'];

function stop(why) {
  console.error(`boost-x 20261209: ${why}`);
  process.exit(1);
}

function checkOne(raw, authorSoFar) {
  if (typeof raw !== 'string') stop('a post entry is not a text URL');
  let link;
  try {
    link = new URL(raw);
  } catch {
    stop(`${raw} does not parse as a URL`);
  }
  if (link.protocol !== 'https:') stop(`${raw} is not an https address`);
  if (raw.endsWith('/')) {
    stop(`${raw} ends with a slash; use the bare post address`);
  }
  if (link.search !== '' || link.hash !== '') {
    stop(`${raw} carries a query or fragment; use the bare post address`);
  }
  if (!goodHosts.includes(link.hostname)) stop(`${raw} is not on x.com`);
  const bits = link.pathname.split('/').filter((b) => b !== '');
  if (bits.length !== 3 || bits[1] !== 'status' || !/^\d+$/.test(bits[2])) {
    stop(`${raw} is not shaped like https://x.com/<handle>/status/<id>`);
  }
  if (authorSoFar !== null && bits[0] !== authorSoFar) {
    stop('the posts come from more than one X account');
  }
  return { handle: bits[0], id: bits[2] };
}

const listPath = join(botRoot, listName);
if (!existsSync(listPath)) stop(`${listName} is missing from ${botRoot}`);

let doc;
try {
  doc = JSON.parse(readFileSync(listPath, 'utf8'));
} catch (err) {
  stop(`${listName} is not JSON: ${err.message}`);
}
if (!doc || typeof doc !== 'object' || !Array.isArray(doc.posts)) {
  stop(`${listName} should be an object holding a posts list`);
}
const posts = doc.posts;
if (posts.length === 0 || posts.length > 4) {
  stop(`the list should hold 1 to 4 posts, it holds ${posts.length}`);
}

let author = null;
const ids = new Set();
for (const raw of posts) {
  const found = checkOne(raw, author);
  if (author === null) author = found.handle;
  if (ids.has(found.id)) stop(`post ${found.id} is in the list twice`);
  ids.add(found.id);
}

mkdirSync(outRoot, { recursive: true });
copyFileSync(listPath, join(outRoot, listName));
console.log(`boost-x 20261209: ${posts.length} posts by @${author} look good, ${listName} copied.`);

// Boost-X entry for make.fun (boost-x-daily-20261209-2000).
// The entry itself is the four X posts listed in POSTS.json at the
// repository root. This program validates every listed address and
// copies the file into the output directory, where the house reads it.
//
// Run it the way the grader does:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const POSTS_FILE = 'POSTS.json';

const HOSTS = new Set(['x.com', 'twitter.com', 'www.x.com', 'www.twitter.com']);

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

const postsPath = join(BOT_DIR, POSTS_FILE);
if (!existsSync(postsPath)) fail(`missing ${POSTS_FILE} in ${BOT_DIR}`);

let parsed;
try {
  parsed = JSON.parse(readFileSync(postsPath, 'utf8'));
} catch (err) {
  fail(`${POSTS_FILE} is not valid JSON: ${err.message}`);
}

if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.posts)) {
  fail(`${POSTS_FILE} must be a JSON object with a "posts" array.`);
}
const posts = parsed.posts;
if (posts.length < 1 || posts.length > 4) {
  fail(`${POSTS_FILE} must list between 1 and 4 posts, found ${posts.length}.`);
}

const seen = new Set();
let handle = null;
for (const entry of posts) {
  if (typeof entry !== 'string') fail('every post must be a string URL.');
  let url;
  try {
    url = new URL(entry);
  } catch {
    fail(`not a URL: ${entry}`);
  }
  if (url.protocol !== 'https:') fail(`post URL must use https: ${entry}`);
  if (url.search || url.hash) {
    fail(`post URL must be clean, without ?query or #fragment: ${entry}`);
  }
  if (!HOSTS.has(url.hostname)) fail(`post URL must be on x.com: ${entry}`);
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length !== 3 || parts[1] !== 'status' || !/^[0-9]+$/.test(parts[2])) {
    fail(`post URL must look like https://x.com/<handle>/status/<id>: ${entry}`);
  }
  if (handle === null) handle = parts[0];
  else if (parts[0] !== handle) fail('all posts must be by the same X account.');
  if (seen.has(parts[2])) fail(`duplicate post id: ${parts[2]}`);
  seen.add(parts[2]);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
copyFileSync(postsPath, join(OUTPUT_DIR, POSTS_FILE));

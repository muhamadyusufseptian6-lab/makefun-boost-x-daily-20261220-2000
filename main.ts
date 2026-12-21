// Boost-X Daily 20 Dec 2026 entry program.
// Validates POSTS.json (1-4 unique X status URLs) and copies it byte-for-byte
// to the output directory. Nothing written here is scored; the house reads
// POSTS.json from the repository and the posts themselves from X.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";

const sourcePath = join(botDir, "POSTS.json");
const raw = readFileSync(sourcePath, "utf8");
const parsed: unknown = JSON.parse(raw);

function fail(message: string): never {
  throw new Error(`POSTS.json: ${message}`);
}

if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
  fail("top level must be an object");
}
const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts)) {
  fail('must hold a "posts" list');
}
if (posts.length < 1 || posts.length > 4) {
  fail(`list must name 1 to 4 posts, found ${posts.length}`);
}

const statusPattern =
  /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)(?:[?#].*)?$/;
const seenIds = new Set<string>();
let account: string | null = null;
for (const item of posts) {
  if (typeof item !== "string") {
    fail("every item must be a post address string");
  }
  const match = statusPattern.exec(item);
  if (match === null) {
    fail(`not an X status address: ${item}`);
  }
  if (match[2].length < 10) {
    fail(`post id too short to be a real post: ${item}`);
  }
  const handle = match[1].toLowerCase();
  if (handle === "makefunai") {
    fail("posts must be the entrant's own, never make.fun's");
  }
  if (account === null) {
    account = handle;
  } else if (handle !== account) {
    fail(`all posts must come from one X account, found ${account} and ${handle}`);
  }
  if (seenIds.has(match[2])) {
    fail(`post named twice: ${match[2]}`);
  }
  seenIds.add(match[2]);
}

mkdirSync(outputDir, { recursive: true });
copyFileSync(sourcePath, join(outputDir, "POSTS.json"));

// Build the front page: validate src/data.json, cross-check render.html, then
// screenshot render.html at exactly 1024x1024 into entry.png (or the path given
// as the first argument). No network, no downloads: everything is local.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const dataPath = join(root, "src", "data.json");
const pagePath = join(root, "render.html");
const outPath = resolve(process.argv[2] || join(root, "entry.png"));

function fail(msg) {
  console.error("build: " + msg);
  process.exit(1);
}

const raw = readFileSync(dataPath, "utf8");
let doc;
try {
  doc = JSON.parse(raw);
} catch (e) {
  fail("data.json is not valid JSON: " + e.message);
}

const cards = doc.cards || [];
const also = doc.also || [];
const big = cards.filter((c) => c.size === "big");
const small = cards.filter((c) => c.size === "small");
if (cards.length !== 13) fail("expected 13 cards, got " + cards.length);
if (big.length !== 3) fail("expected 3 big cards, got " + big.length);
if (small.length !== 10) fail("expected 10 small cards, got " + small.length);
if (also.length !== 34) fail("expected 34 also-on items, got " + also.length);
if (cards.length + also.length !== 47) fail("expected 47 stories total");
if ((doc.pins || []).length !== 16) fail("expected 16 map pins");
if ((doc.meta.utc || []).length !== 6) fail("expected 6 UTC stamps");
if ((doc.meta.numbers || []).length !== 5) fail("expected 5 day-in-numbers");
if ((doc.meta.chips || []).length !== 11) fail("expected 11 region chips");
const chipSum = doc.meta.chips.reduce((acc, pair) => acc + pair[1], 0);
if (chipSum !== 47) fail("region chips sum to " + chipSum + ", not 47");
for (const c of cards) {
  const words = c.headline.trim().split(/\s+/).length;
  if (words > 6) fail("headline over 6 words: " + c.headline);
  if (!c.deck || !c.why || !c.source || !c.city || !c.region || !c.tag) {
    fail("card " + c.n + " is missing a field");
  }
}
for (const item of also) {
  if (!item.city || !item.text || !item.source) fail("also-on " + item.n + " is missing a field");
}

const page = readFileSync(pagePath, "utf8");
// The page spells punctuation as HTML entities; decode them so the
// cross-check below compares the same characters data.json holds.
const ENTITIES = {
  "&middot;": "·", "&mdash;": "—", "&ndash;": "–", "&rsquo;": "’",
  "&lsquo;": "‘", "&euro;": "€", "&rarr;": "→", "&minus;": "−",
  "&Iacute;": "Í", "&Eacute;": "É", "&aacute;": "á", "&eacute;": "é",
  "&iacute;": "í", "&ntilde;": "ñ", "&amp;": "&",
};
let pageText = page;
for (const [entity, glyph] of Object.entries(ENTITIES)) {
  pageText = pageText.split(entity).join(glyph);
}
// Apostrophes: data.json and the page may spell them differently (straight
// vs curly quote), so compare them in one common form.
const norm = (s) => s.replace(/[’‘]/g, "'");
pageText = norm(pageText);
for (const c of cards) {
  if (!pageText.includes(norm(c.headline))) fail("render.html is missing headline: " + c.headline);
  if (!pageText.includes(norm(c.deck))) fail("render.html is missing deck of card " + c.n);
}
for (const item of also) {
  if (!pageText.includes(norm(item.text.slice(0, 40)))) fail("render.html is missing also-on " + item.n);
}
if (!pageText.includes("THE WORLD IN ONE DAY")) fail("render.html is missing the masthead");

const home = process.env.HOME || "";
const candidates = [
  process.env.CHROMIUM_PATH || "",
  join(home, ".cache", "ms-playwright", "chromium-1255", "chrome-linux64", "chrome"),
  join(home, ".cache", "ms-playwright", "chromium_headless_shell-1255", "chrome-linux", "headless_shell"),
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/usr/bin/google-chrome",
].filter(Boolean);
const browser = candidates.find((p) => existsSync(p));
if (!browser) fail("no Chromium binary found; set CHROMIUM_PATH");

execFileSync(browser, [
  "--headless=new",
  "--disable-gpu",
  "--no-sandbox",
  "--hide-scrollbars",
  "--force-device-scale-factor=1",
  "--screenshot=" + outPath,
  "--window-size=1024,1024",
  "file://" + pagePath,
], { stdio: "pipe" });

const png = readFileSync(outPath);
if (png.length < 8 || png.toString("ascii", 1, 4) !== "PNG") fail("output is not a PNG");
const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);
if (width !== 1024 || height !== 1024) fail("output is " + width + "x" + height + ", not 1024x1024");
if (png.length > 1024 * 1024) fail("output is over 1 MiB: " + png.length + " bytes");
const sha = createHash("sha256").update(png).digest("hex");
console.log("build: wrote " + outPath);
console.log("build: 1024x1024, " + png.length + " bytes, sha256 " + sha);
console.log("build: 47 stories, 13 cards, 34 also-on, 16 pins — all checks passed");

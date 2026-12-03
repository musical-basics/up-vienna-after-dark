import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The game's code and data revalidate on every visit (no-cache: a 304 when nothing changed, never a mix
// of old and new) instead of being downloaded again every time (no-store). The security headers stay.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8"));
const rule = (source) => vercel.headers.find((h) => h.source === source);
const value = (r, key) => r?.headers.find((h) => h.key.toLowerCase() === key.toLowerCase())?.value;

test("index.html, game.css, js/, data/ and attack/ are served with Cache-Control: no-cache", () => {
  for (const source of ["/(index\\.html|game\\.css)?", "/(js|data|attack)/(.*)"]) {
    const r = rule(source);
    assert.ok(r, `a header rule for ${source}`);
    assert.equal(value(r, "Cache-Control"), "no-cache", `${source} revalidates instead of re-downloading`);
  }
  const all = JSON.stringify(vercel);
  assert.ok(!/no-store/.test(all), "nothing is no-store");
});

test("The security headers are unchanged", () => {
  const r = rule("/(.*)");
  assert.deepEqual(r.headers, [
    { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Strict-Transport-Security", value: "max-age=31536000" },
  ]);
  assert.equal(vercel.outputDirectory, "web");
  assert.equal(vercel.cleanUrls, true);
});

test("The boot fetches revalidate too (no-cache), so the 0.6 MB of level data is not fetched again unchanged", () => {
  const src = fs.readFileSync(path.join(ROOT, "web/js/game.js"), "utf8");
  for (const f of ["attack/partials.json", "data/levels.json"]) assert.match(src, new RegExp(`fetch\\("${f.replace(".", "\\.")}", \\{ cache: "no-cache" \\}\\)`));
  assert.match(src, /const maybe = \(url\) => fetch\(url, \{ cache: "no-cache" \}\)/);
  assert.ok(!/cache: "no-store"/.test(src), "no boot fetch bypasses the cache");
});

// Title demo line test (#2984): computer players see "New: try the 3D Vienna, free"
// under the title linking to https://app.ultimatepianist.com/vienna-demo/; phones & tablets do not.
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const PW = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const { chromium } = await import(PW);

const WEB = path.resolve("web");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" };
const srv = http.createServer((req, res) => {
  const u = new URL(req.url, "http://127.0.0.1");
  const p = u.pathname === "/" ? "/index.html" : u.pathname;
  const f = path.join(WEB, p);
  if (!f.startsWith(WEB) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
  res.end(fs.readFileSync(f));
});
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const BASE = `http://127.0.0.1:${srv.address().port}`;

const browser = await chromium.launch({ headless: true });
try {
  // 1. Computer player -> visible
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(BASE, { waitUntil: "domcontentloaded" });
    await page.waitForSelector('body[data-screen="title"]', { timeout: 15000 });
    const info = await page.evaluate(() => {
      const el = document.getElementById("title-demo");
      const a = el?.querySelector("a");
      return { hidden: el?.hidden, text: a?.textContent?.trim(), href: a?.href };
    });
    assert.equal(info.hidden, false, "computer player must see the 3D Vienna demo line");
    assert.equal(info.text, "New: try the 3D Vienna, free");
    assert.equal(info.href, "https://app.ultimatepianist.com/vienna-demo/");
    await ctx.close();
    console.log("PASS: computer title shows 3D Vienna demo line");
  }

  // 2. Phone player -> hidden
  {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
    });
    const page = await ctx.newPage();
    await page.goto(BASE, { waitUntil: "domcontentloaded" });
    await page.waitForSelector('body[data-screen="title"]', { timeout: 15000 });
    const hidden = await page.evaluate(() => document.getElementById("title-demo")?.hidden);
    assert.equal(hidden, true, "phone player must NOT see the 3D Vienna demo line");
    await ctx.close();
    console.log("PASS: phone title hides 3D Vienna demo line");
  }
} finally {
  await browser.close();
  srv.close();
}

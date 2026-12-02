import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
    srv.on("error", reject);
  });
}

async function startServer(port) {
  const child = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], {
    cwd: WEB,
    stdio: "ignore",
  });
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return { child, url };
    } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  child.kill();
  throw new Error("Static server failed to start");
}

function decodePngPixels(buf) {
  let off = 8, width = 0, height = 0, colorType = 6;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.subarray(off + 4, off + 8).toString("ascii");
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      colorType = data[9];
    } else if (type === "IDAT") {
      idat.push(data);
    } else if (type === "IEND") {
      break;
    }
    off += 12 + len;
  }
  const bpp = colorType === 2 ? 3 : 4;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const px = Buffer.alloc(height * stride);
  const paeth = (a, b, c) => {
    const p = a + b - c;
    const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    const rowStart = y * (stride + 1) + 1;
    const outStart = y * stride;
    for (let x = 0; x < stride; x++) {
      const val = raw[rowStart + x];
      const left = x >= bpp ? px[outStart + x - bpp] : 0;
      const up = y > 0 ? px[outStart - stride + x] : 0;
      const upLeft = y > 0 && x >= bpp ? px[outStart - stride + x - bpp] : 0;
      let decoded = val;
      if (f === 1) decoded = (val + left) & 255;
      else if (f === 2) decoded = (val + up) & 255;
      else if (f === 3) decoded = (val + ((left + up) >> 1)) & 255;
      else if (f === 4) decoded = (val + paeth(left, up, upLeft)) & 255;
      px[outStart + x] = decoded;
    }
  }
  return { width, height, bpp, px };
}

function inspectCenterViewport(pngBuf) {
  const { width, height, bpp, px } = decodePngPixels(pngBuf);
  const unique = new Set();
  let nonBlank = 0, sampled = 0;
  // Sample the middle 3D arena + horizon + ground (avoiding top HUD & bottom piano keys)
  for (let y = Math.floor(height * 0.28); y < Math.floor(height * 0.78); y += 8) {
    for (let x = Math.floor(width * 0.08); x < Math.floor(width * 0.92); x += 12) {
      const i = (y * width + x) * bpp;
      const r = px[i], g = px[i + 1], b = px[i + 2];
      unique.add(`${r >> 3},${g >> 3},${b >> 3}`);
      // Check deviation from blank #05071a backdrop (5, 7, 26)
      if (Math.abs(r - 5) + Math.abs(g - 7) + Math.abs(b - 26) > 16) nonBlank++;
      sampled++;
    }
  }
  return { sampled, nonBlankRatio: nonBlank / Math.max(1, sampled), uniqueBuckets: unique.size };
}

test("All 11 Fur Elise levels and all 15 new Vienna places render non-blank 3D scenes, active enemies, and cards without errors", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });

    // 1. Direct URL load of Fur Elise Level 10 (thornwood) with Madame Holunder + upgrades
    await page.goto(`${url}?campaign=furelise&level=10&wizard=2&cards=force:1,reach:2,blue:1,purple:1,bird:1,star:3,cat:1&staff=2`, {
      waitUntil: "networkidle",
    });
    await page.waitForFunction(() => window.__vad && window.__vad.ready, null, { timeout: 25000 });
    await page.waitForTimeout(450);

    const directStats = inspectCenterViewport(await page.screenshot());
    assert.ok(directStats.nonBlankRatio > 0.7, `Direct L10 thornwood nonBlankRatio=${directStats.nonBlankRatio}`);
    assert.ok(directStats.uniqueBuckets >= 25, `Direct L10 thornwood uniqueBuckets=${directStats.uniqueBuckets}`);

    const directState = await page.evaluate(() => ({
      place: window.__vad.G.place,
      enemies: window.__vad.G.game?.enemies?.length || 0,
      cards: window.__vad.G.cards?.list?.length || 0,
      glSize: [document.getElementById("gl").width, document.getElementById("gl").height],
    }));
    assert.equal(directState.place, "thornwood");
    assert.ok(directState.enemies >= 1, "L10 direct load should spawn active enemies");
    assert.ok(directState.cards >= 1, "L10 direct load should render sheet-music cards");
    assert.ok(directState.glSize[0] > 0 && directState.glSize[1] > 0, "WebGL canvas must be sized");

    // 2. Audit ALL 11 Fur Elise levels (meadow..maestroglade) & ALL 15 new Vienna levels (library..citadel)
    const checks = [
      { campaign: "furelise", levels: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
      { campaign: "vienna", levels: [16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30] },
    ];

    for (const group of checks) {
      await page.evaluate((c) => window.__vad.setCampaign(c), group.campaign);
      for (const n of group.levels) {
        await page.evaluate((lvl) => {
          window.__vad.opt.taught = { r: true, l: true };
          window.__vad.play(lvl);
        }, n);
        if (n === 11 && group.campaign === "furelise") {
          // Wait for intro walk to finish and boss entrance to start, then fast-forward entrance timer
          await page.waitForFunction(() => {
            const g = window.__vad?.G?.game;
            return g?.phase === "fight" && g.enemies?.some((e) => e.boss);
          }, null, { timeout: 6000 });
          await page.evaluate(() => {
            const bo = window.__vad.G.game.enemies.find((e) => e.boss);
            if (bo?.boss) bo.boss.t = 99;
          });
        }
        await page.waitForFunction(() => {
          const g = window.__vad?.G;
          return g?.game?.enemies?.length >= 1 && g?.cards?.list?.length >= 1;
        }, null, { timeout: 6000 });
        await page.waitForTimeout(180);

        const st = await page.evaluate(() => {
          const g = window.__vad.G;
          return {
            level: g.level,
            place: g.place,
            enemies: g.game?.enemies?.length || 0,
            actors: g.stage?.actors?.size || 0,
            cards: g.cards?.list?.length || 0,
          };
        });
        const vp = inspectCenterViewport(await page.screenshot());
        assert.ok(st.enemies >= 1, `${group.campaign} L${n} (${st.place}) has enemies=${st.enemies}`);
        assert.ok(st.actors >= 1, `${group.campaign} L${n} (${st.place}) has actors=${st.actors}`);
        assert.ok(st.cards >= 1, `${group.campaign} L${n} (${st.place}) has cards=${st.cards}`);
        assert.ok(vp.nonBlankRatio > 0.55, `${group.campaign} L${n} (${st.place}) nonBlankRatio=${vp.nonBlankRatio.toFixed(2)}`);
        assert.ok(vp.uniqueBuckets >= 18, `${group.campaign} L${n} (${st.place}) uniqueBuckets=${vp.uniqueBuckets}`);
      }
    }

    // 3. Verify WebGL context loss -> restore recovers cleanly on thornwood
    await page.evaluate(() => {
      window.__vad.setCampaign("furelise");
      window.__vad.play(10);
    });
    await page.waitForTimeout(250);
    const recovered = await page.evaluate(async () => {
      const glEl = document.getElementById("gl");
      const ext = glEl.getContext("webgl2")?.getExtension("WEBGL_lose_context")
        || glEl.getContext("webgl")?.getExtension("WEBGL_lose_context");
      if (!ext) return true;
      const prevArt = window.__vad.G.art;
      ext.loseContext();
      await new Promise((r) => setTimeout(r, 80));
      ext.restoreContext();
      await new Promise((r) => setTimeout(r, 250));
      return window.__vad.G.art !== prevArt && !!window.__vad.G.art;
    });
    assert.ok(recovered, "Art renderer should rebuild cleanly after WebGL context loss/restore");
    const postLossVp = inspectCenterViewport(await page.screenshot());
    assert.ok(postLossVp.nonBlankRatio > 0.65, `Post WebGL restore nonBlankRatio=${postLossVp.nonBlankRatio}`);

    // 4. Verify saved Fur Elise reached === 11 (Maestro Boss unlocked) boots Title attract & enters L1/L3/L10 without throwing
    const savedPage = await context.newPage();
    const savedErrors = [];
    savedPage.on("pageerror", (e) => savedErrors.push(`pageerror: ${e.message}`));
    savedPage.on("console", (m) => { if (m.type() === "error") savedErrors.push(`console.error: ${m.text()}`); });
    await savedPage.goto(url, { waitUntil: "networkidle" });
    await savedPage.evaluate(() => {
      localStorage.setItem("vienna-after-dark-cc", JSON.stringify({
        campaign: "furelise", control: "piano", difficulty: "normal", fire: "each", zoom: 1,
        taught: { r: true, l: true }, moves: { r: "b", l: "c" },
      }));
      localStorage.setItem("vienna-after-dark-furelise-run", JSON.stringify({
        v: 1, seed: 42, reached: 11, won: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], wizard: 2, gold: 450, staff: 2, shoes: 0,
        xp: { level: 17, have: 50 }, cards: { force: 1, reach: 2, blue: 1, purple: 1, bird: 1, star: 3, cat: 1 },
        allies: [{ id: "a1", kind: "swordsman", name: "Bruno", power: 1.4 }],
        nextAlly: 2, fallen: 0, recruited: {}, spent: 0, shop: {}, bought: {},
        bag: { mana: 1, health: 0, revive: 0, grenade: 7 }, ghosts: {}, best: {}, falls: 0, todo: [], offers: {}, picked: [],
      }));
    });
    await savedPage.reload({ waitUntil: "networkidle" });
    await savedPage.waitForFunction(() => window.__vad?.ready && document.getElementById("loading")?.classList.contains("gone"), null, { timeout: 25000 });
    await savedPage.waitForTimeout(300);
    const titleVp = inspectCenterViewport(await savedPage.screenshot());
    assert.ok(titleVp.nonBlankRatio > 0.55, `Title with reached=11 must not blank-screen (nonBlankRatio=${titleVp.nonBlankRatio})`);
    await savedPage.click("#btn-map");
    await savedPage.waitForSelector("#map.show");
    for (const idx of [0, 2, 9]) {
      await savedPage.locator("#map-sheet .pl").nth(idx).click();
      await savedPage.click("#mp-ok");
      await savedPage.waitForFunction((lv) => window.__vad?.G?.screen === "play" && window.__vad?.G?.game?.level === lv, idx + 1);
      await savedPage.waitForTimeout(250);
      const vp = inspectCenterViewport(await savedPage.screenshot());
      assert.ok(vp.nonBlankRatio > 0.65, `Map L${idx + 1} with reached=11 nonBlankRatio=${vp.nonBlankRatio}`);
      await savedPage.click("#btn-pause");
      await savedPage.click("#btn-street");
      await savedPage.waitForSelector("#map.show");
    }
    assert.deepEqual(savedErrors, [], `Saved reached=11 errors: ${savedErrors.join(" | ")}`);
    await savedPage.close();

    assert.deepEqual(errors, [], `Unexpected runtime errors: ${errors.join(" | ")}`);
  } finally {
    await browser.close();
    server.kill();
  }
});

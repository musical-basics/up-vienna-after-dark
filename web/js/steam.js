// THE STEAM STORE ADDRESS. Paste it here to switch both on, the phone and tablet screen and the line under a computer's
// results: "https://store.steampowered.com/app/<id>/". While it is empty, no device sees anything new. (README: "Phones
// and tablets are led to the Steam wishlist".)
export const STEAM_URL = "";

// A phone or a tablet that opens this game is shown, before the game starts, that it is made for a computer with a
// digital piano or MIDI keyboard, and a button to wishlist the new 3D Vienna After Dark on Steam. "Play here anyway",
// small below it, goes on into the game as before, and the screen is not shown again in that tab.
//
// A phone or a tablet: a touch screen and nothing finer to point with (a laptop's touch screen has its trackpad, so a
// laptop never sees it), an iPhone, iPad or Android by name, or an iPad that says it is a Mac.
//
// A computer is shown instead, under the results of every level it wins, one quiet line with a small "Wishlist on
// Steam" button (steamLine, below).
//
// The link carries the tags Steam's UTM report reads, utm_campaign saying where it was pressed: "phone" or "results".
// Analytics (analytics.js, as the game's other events): vad_steam, with `step` "shown", "wishlist" or "anyway", and
// `where` "phone" or "results".

const TAGS = { utm_source: "vienna-browser", utm_medium: "web" };
const STORE = /^https:\/\/store\.steampowered\.com\/app\/\d+\//;
const SEEN = "vad-steam";                                    // sessionStorage: "Play here anyway" was chosen in this tab

// every word on the screen (the game is in English only)
export const WORDS = {
  made: "Made for a computer with a digital piano or MIDI keyboard.",
  coming: "A new 3D Vienna After Dark is coming to Steam.",
  wishlist: "Wishlist on Steam",
  anyway: "Play here anyway",
  results: "The new 3D Vienna After Dark is coming to Steam.",
};

// the address the button opens, or "" when there is none (or it is not a Steam store page)
export function steamLink(url = STEAM_URL, where = "phone") {
  if (!STORE.test(url || "")) return "";
  const u = new URL(url);
  for (const [k, v] of Object.entries({ ...TAGS, utm_campaign: where })) u.searchParams.set(k, v);
  return u.href;
}

export function handheld(nav = navigator, mq = (q) => matchMedia(q).matches) {
  const ua = nav.userAgent || "";
  if (/iPhone|iPad|iPod|Android/.test(ua)) return true;
  if (nav.platform === "MacIntel" && nav.maxTouchPoints > 1) return true;       // an iPad asking for the desktop site
  return mq("(any-pointer: coarse)") && !mq("(any-pointer: fine)");
}

const seen = () => { try { return sessionStorage.getItem(SEEN) === "anyway"; } catch { return false; } };

// Shows the screen when it is wanted. Returns null when it is not (no address yet, a computer, or already passed in
// this tab), else a promise that settles when "Play here anyway" is pressed. `say(step)` is told what happened.
export function steamGate({ say = () => {} } = {}) {
  const href = steamLink();
  if (!href || !handheld() || seen()) return null;
  const box = document.createElement("section");
  box.id = "steam";
  box.className = "dim";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-labelledby", "steam-head");
  box.innerHTML = `<div class="panel">
    <h1 id="steam-head"><span>Vienna</span><em>After Dark</em></h1>
    <p class="lead" id="steam-made"></p>
    <p class="lead" id="steam-coming"></p>
    <div class="go"><a class="big small" id="steam-wish" target="_blank" rel="noopener"></a></div>
    <button type="button" class="link" id="steam-anyway"></button>
  </div>`;
  const $ = (id) => box.querySelector("#" + id);
  $("steam-made").textContent = WORDS.made;
  $("steam-coming").textContent = WORDS.coming;
  $("steam-wish").textContent = WORDS.wishlist;
  $("steam-wish").href = href;
  $("steam-anyway").textContent = WORDS.anyway;
  (document.getElementById("game") || document.body).append(box);
  say("shown");
  $("steam-wish").addEventListener("click", () => say("wishlist"));
  return new Promise((resolve) => {
    $("steam-anyway").addEventListener("click", () => {
      say("anyway");
      try { sessionStorage.setItem(SEEN, "anyway"); } catch { /* private mode */ }
      box.remove();
      resolve(true);
    }, { once: true });
  });
}

// The line under the results (game.js result(), into #res-steam): a computer, a level won, and a store address; else
// it is hidden. Not after a level lost: that screen is for trying again. It sits on the empty left of the results'
// hint row and is never taller than the hint (game.css .res-foot), so the results' buttons stay where they were. The
// button is the mouse's alone: a link, which the menu's highlight never lands on (nav.js takes buttons), off the Tab
// key, and it gives the focus back when clicked, so Enter, Space and the piano's keys go on pressing the results' own
// buttons. `say(step)`: "shown" once a page at most, "wishlist" at every click. Returns whether it is shown.
let told = false;
export function steamLine(el, won, { say = () => {} } = {}) {
  const href = won && !handheld() ? steamLink(STEAM_URL, "results") : "";
  if (!el) return false;
  el.hidden = !href;
  if (!href) return false;
  if (!el.firstChild) {
    el.innerHTML = `<span></span><a class="res-wish" target="_blank" rel="noopener" tabindex="-1"></a>`;
    const a = el.querySelector("a");
    el.querySelector("span").textContent = WORDS.results;
    a.textContent = WORDS.wishlist;
    a.addEventListener("click", () => { say("wishlist"); a.blur(); });
  }
  el.querySelector("a").href = href;
  if (!told) { told = true; say("shown"); }
  return true;
}

// Quiet one-line link under the title pointing computer players to the free 3D
// Vienna demo. Hidden on phones and tablets (handheld() is true).
export const DEMO_URL = "https://app.ultimatepianist.com/vienna-demo/";
let demoTold = false;
export function demoLine(el, { say = () => {} } = {}) {
  if (!el) return false;
  const show = !handheld();
  el.hidden = !show;
  if (!show) return false;
  const a = el.querySelector("a");
  if (a) {
    a.href = DEMO_URL;
    if (!a.dataset.wired) {
      a.dataset.wired = "1";
      a.addEventListener("click", () => { say("click"); a.blur(); });
    }
  }
  if (!demoTold) { demoTold = true; say("shown"); }
  return true;
}

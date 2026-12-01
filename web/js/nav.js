// Every menu from the piano alone: a highlight that the moving keys (or the arrows) move,
// middle C (or Enter) presses, and the menu key (or Escape) leaves. A button may carry a
// note of its own (data-note): playing it presses the button, wherever the highlight is.
// A slider or a list takes left and right for itself while it is highlighted.
export function createNav({ root, onMove, onPress }) {
  let at = null;
  const shown = (el) => { if (el.closest("[hidden]") || el.disabled) return false; const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== "hidden"; };
  const items = () => { const r = root(); return r ? [...r.querySelectorAll("button, input[type=range], select, [data-nav]")].filter((el) => !el.closest("[data-nonav]") && el.dataset.nav !== "no" && shown(el)) : []; };
  const mid = (el) => { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height, l: b.left, r: b.right, t: b.top, b: b.bottom }; };
  function set(el, quiet) {
    if (at === el) return;
    at?.classList.remove("navon");
    at = el;
    if (!el) return;
    el.classList.add("navon");
    el.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    if (el.dataset.nav === "pick" && !quiet) el.dispatchEvent(new CustomEvent("navpick"));
  }
  // the highlight is where it was, if that is still there; else on the first thing to press
  function refresh(el = null) {
    const list = items();
    if (el && list.includes(el)) return set(el, true);
    if (at && list.includes(at)) return;
    set(list.find((x) => x.hasAttribute("data-first")) || list.find((x) => x.classList.contains("big")) || list[0] || null, true);
  }
  const fire = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true }));
  function change(el, d) {
    if (el.tagName === "SELECT") { const n = Math.max(0, Math.min(el.options.length - 1, el.selectedIndex + d)); if (n !== el.selectedIndex) { el.selectedIndex = n; fire(el, "change"); } return true; }
    if (el.type === "range") { const st = +(el.dataset.step || 5); el.value = Math.max(+el.min, Math.min(+el.max, +el.value + d * st)); fire(el, "input"); return true; }
    if (el.dataset.nav === "wheel") { el.dispatchEvent(new CustomEvent("navwheel", { detail: d })); return true; }
    return false;
  }
  function move(dir) {
    refresh();
    if (!at) return;
    const list = items(), side = dir === "left" ? -1 : dir === "right" ? 1 : 0, up = dir === "up" ? -1 : dir === "down" ? 1 : 0;
    if (side && change(at, side)) { onMove?.(at); return; }
    const a = mid(at), pick = at.dataset.nav === "pick";
    let best = null, cost = Infinity;
    for (const el of list) {
      if (el === at) continue;
      const b = mid(el), dx = b.x - a.x, dy = b.y - a.y, along = side ? dx * side : dy * up, over = side ? Math.max(0, Math.max(a.t, b.t) - Math.min(a.b, b.b)) : Math.max(0, Math.max(a.l, b.l) - Math.min(a.r, b.r));
      if (along < 6) continue;
      // sideways within the row (on the map, to the nearest place that way); up and down to the nearest row
      if (side && (pick ? el.dataset.nav !== "pick" || Math.abs(dy) > Math.abs(dx) * 1.8 : over > 0)) continue;
      if (up && pick && el.dataset.nav === "pick" && Math.abs(dx) > Math.abs(dy) * 1.3) continue;
      if (up && !pick && Math.min(a.b, b.b) - Math.max(a.t, b.t) > Math.min(a.h, b.h) * 0.5) continue;
      const c = side ? along + Math.abs(dy) * 0.9 : along + Math.abs(dx) * 0.15 + over * 0.9;
      if (c < cost) { cost = c; best = el; }
    }
    // the end of a row: the next one, in the order one reads, and round again
    if (!best) { const l = [...list].sort((x, y) => { const p = mid(x), q = mid(y); return Math.min(p.b, q.b) - Math.max(p.t, q.t) > Math.min(p.h, q.h) * 0.5 ? p.x - q.x : p.y - q.y; }), k = l.indexOf(at); best = l[(k + (side || up) + l.length) % l.length]; }
    if (best && best !== at) { set(best); onMove?.(best); }
  }
  function press(el = at) {
    refresh();
    el = el || at;
    if (!el) return false;
    set(el, true);
    if (el.type === "range" || el.tagName === "SELECT") return true;
    onPress?.(el);
    if (el.dataset.nav === "wheel" || el.dataset.nav === "pick") el.dispatchEvent(new CustomEvent("navpress")); else el.click();
    return true;
  }
  // the note drawn on a button
  function note(midi) { const el = items().find((x) => x.dataset.note === String(midi)); return el ? press(el) : false; }
  return { move, press, note, refresh, set, items, get at() { return at; }, clear() { set(null); } };
}

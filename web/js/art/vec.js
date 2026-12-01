// A small pen: a figure is told once as a list of shapes, then painted in
// passes (a rim, an outline, the colours), so every outline runs round the whole
// figure and never through it.
export class Pen {
  constructor() { this.s = []; this.m = [1, 0, 0, 1, 0, 0]; this.k = []; }
  clear() { this.s.length = 0; this.m = [1, 0, 0, 1, 0, 0]; this.k.length = 0; return this; }
  save() { this.k.push(this.m); return this; }
  restore() { this.m = this.k.pop(); return this; }
  tr(x, y) { const m = this.m; this.m = [m[0], m[1], m[2], m[3], m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; return this; }
  rot(a) { const m = this.m, c = Math.cos(a), s = Math.sin(a); this.m = [m[0] * c + m[2] * s, m[1] * c + m[3] * s, m[2] * c - m[0] * s, m[3] * c - m[1] * s, m[4], m[5]]; return this; }
  sc(x, y = x) { const m = this.m; this.m = [m[0] * x, m[1] * x, m[2] * y, m[3] * y, m[4], m[5]]; return this; }
  // a filled shape with an outline
  fill(col, fn, o) { const p = new Path2D(); fn(p); this.s.push({ p, col, m: this.m, ...o }); return this; }
  // a thick line (an arm, a leg) with an outline
  line(col, w, fn, o) { const p = new Path2D(); fn(p); this.s.push({ p, col, w, m: this.m, ...o }); return this; }
  // drawn on top of what is there, with no outline
  mark(col, fn, o) { const p = new Path2D(); fn(p); this.s.push({ p, col, m: this.m, d: true, ...o }); return this; }
  pen(col, w, fn, o) { const p = new Path2D(); fn(p); this.s.push({ p, col, w, m: this.m, d: true, ...o }); return this; }
  dot(col, x, y, r, o) { return this.fill(col, (p) => p.arc(x, y, r, 0, 6.2832), o); }
  oval(col, x, y, rx, ry, a = 0, o) { return this.fill(col, (p) => p.ellipse(x, y, rx, ry, a, 0, 6.2832), o); }
  mdot(col, x, y, r, o) { return this.mark(col, (p) => p.arc(x, y, r, 0, 6.2832), o); }
  moval(col, x, y, rx, ry, a = 0, o) { return this.mark(col, (p) => p.ellipse(x, y, rx, ry, a, 0, 6.2832), o); }

  // the silhouette, grown by `by`, in one colour
  hull(c, col, by) {
    c.lineJoin = c.lineCap = "round";
    c.strokeStyle = c.fillStyle = col;
    for (const s of this.s) {
      if (s.d || s.ghost) continue;
      c.save(); c.transform(...s.m);
      c.lineWidth = (s.w || 0) + by * 2;
      c.stroke(s.p);
      if (!s.w) c.fill(s.p);
      c.restore();
    }
  }
  // the colours; ink and inkW: the line inside, between one shape and the next
  ink(c, ink, inkW, tint) {
    c.lineJoin = c.lineCap = "round";
    for (const s of this.s) {
      c.save(); c.transform(...s.m);
      if (s.a != null) c.globalAlpha *= s.a;
      if (s.w) {
        if (!s.d && inkW) { c.strokeStyle = ink; c.lineWidth = s.w + inkW * 2; c.stroke(s.p); }
        c.strokeStyle = tint ? tint(s.col) : s.col; c.lineWidth = s.w; c.stroke(s.p);
      } else {
        if (s.clip) { c.clip(s.clip); }
        c.fillStyle = tint ? tint(s.col) : s.col; c.fill(s.p);
        if (!s.d && inkW && !s.noInk) { c.strokeStyle = ink; c.lineWidth = inkW; c.stroke(s.p); }
      }
      c.restore();
    }
  }
}

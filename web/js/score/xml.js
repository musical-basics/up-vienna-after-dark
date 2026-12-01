// A small XML reader so musicxml.js works in Node (tests) and the browser
// alike. Elements, attributes, text, entities, comments, CDATA, doctype,
// processing instructions. No namespaces, no validation — MusicXML needs
// none of that. Returns { tag, attrs, children, text } trees.

const ENT = { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" };
export function unescape(s) {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|\w+);/g, (m, e) => {
    if (e[0] === "#") return String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return e in ENT ? ENT[e] : m;
  });
}
export const escape = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function parseXml(src) {
  let i = 0;
  const n = src.length;
  const root = { tag: "#root", attrs: {}, children: [], text: "" };
  const stack = [root];
  const top = () => stack[stack.length - 1];
  while (i < n) {
    const lt = src.indexOf("<", i);
    if (lt < 0) { top().text += unescape(src.slice(i)); break; }
    if (lt > i) {
      const t = src.slice(i, lt);
      if (t.trim()) top().text += unescape(t);
      i = lt;
    }
    if (src.startsWith("<!--", i)) { i = src.indexOf("-->", i) + 3; continue; }
    if (src.startsWith("<![CDATA[", i)) {
      const e = src.indexOf("]]>", i);
      top().text += src.slice(i + 9, e);
      i = e + 3;
      continue;
    }
    if (src.startsWith("<?", i)) { i = src.indexOf("?>", i) + 2; continue; }
    if (src.startsWith("<!", i)) {
      // DOCTYPE, possibly with an internal subset in [ ]
      let depth = 0;
      let j = i + 2;
      for (; j < n; j++) {
        if (src[j] === "[") depth++;
        else if (src[j] === "]") depth--;
        else if (src[j] === ">" && depth === 0) break;
      }
      i = j + 1;
      continue;
    }
    if (src.startsWith("</", i)) {
      const e = src.indexOf(">", i);
      stack.pop();
      i = e + 1;
      continue;
    }
    // start tag
    let j = i + 1;
    while (j < n && !/[\s/>]/.test(src[j])) j++;
    const tag = src.slice(i + 1, j);
    const attrs = {};
    for (;;) {
      while (j < n && /\s/.test(src[j])) j++;
      if (src[j] === "/" || src[j] === ">") break;
      let k = j;
      while (k < n && !/[\s=/>]/.test(src[k])) k++;
      const name = src.slice(j, k);
      j = k;
      while (j < n && /\s/.test(src[j])) j++;
      if (src[j] === "=") {
        j++;
        while (j < n && /\s/.test(src[j])) j++;
        const q = src[j];
        if (q === '"' || q === "'") {
          const e = src.indexOf(q, j + 1);
          attrs[name] = unescape(src.slice(j + 1, e));
          j = e + 1;
        } else {
          let e = j;
          while (e < n && !/[\s/>]/.test(src[e])) e++;
          attrs[name] = unescape(src.slice(j, e));
          j = e;
        }
      } else {
        attrs[name] = "";
      }
    }
    const node = { tag, attrs, children: [], text: "" };
    top().children.push(node);
    if (src[j] === "/") { i = src.indexOf(">", j) + 1; continue; }
    i = j + 1;
    stack.push(node);
  }
  return root.children.find((c) => c.tag !== "#text") || root;
}

export const child = (node, tag) => node && node.children.find((c) => c.tag === tag);
export const children = (node, tag) => (node ? node.children.filter((c) => c.tag === tag) : []);
export const textOf = (node, tag) => {
  const c = tag ? child(node, tag) : node;
  return c ? c.text.trim() : "";
};
// "a/b/c" path lookup
export const find = (node, path) => path.split("/").reduce((n, t) => (n ? child(n, t) : null), node);

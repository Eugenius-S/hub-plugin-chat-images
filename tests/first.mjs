// lay() on a fake feed, before any file has arrived: prints "ok" when every case below holds
import fs from "node:fs";
const src = fs.readFileSync(new URL("../main.js", import.meta.url), "utf8");
const body = src.slice(src.indexOf("const PICK"), src.indexOf("function scan"));
const lay = new Function("t", body + "\nreturn lay;")((k) => k);
class Img {
  constructor(n, attrs) {
    this.src = `/api/file?path=${n}`; this.complete = false; this.naturalWidth = 0; this.attrs = attrs || {}; this.on = []; this.style = { setProperty() {} };
    this.c = new Set(); this.row = null;
    this.classList = { add: (x) => this.c.add(x), remove: (x) => this.c.delete(x), contains: (x) => this.c.has(x), toggle: (x, on) => (on ? this.c.add(x) : this.c.delete(x)) };
  }
  getAttribute(k) { return this.attrs[k] ?? null; }
  closest() { return this.row; }
  addEventListener(type, fn) { this.on.push([type, fn]); }
  load(w, h) { this.complete = true; this.naturalWidth = w; this.naturalHeight = h; for (const [t, fn] of this.on.filter(([t]) => t === "load")) fn(); }
}
const feedRow = (imgs) => { const r = { list: imgs, querySelectorAll: (q) => (q.includes("img") ? r.list : []) }; imgs.forEach((i) => (i.row = r)); return r; };
const bad = [];
const is = (name, ok) => { if (!ok) bad.push(name); };
const cls = (img) => [...img.c].sort().join(" ");

// 1. sizes from the hub: ten attachments are previews in the first frame, none hidden
let imgs = Array.from({ length: 10 }, (_, i) => new Img("a" + i, { width: "1400", height: "900" }));
lay(feedRow(imgs));
is("sized: previews at once", imgs.every((i) => cls(i) === "ci-thumb"));

// 2. one small image with sizes from the hub: shown as is in the first frame
imgs = [new Img("b0", { width: "600", height: "400" })];
lay(feedRow(imgs));
is("sized small: full at once", cls(imgs[0]) === "ci-full");

// 3. no sizes at all, ten images: previews at once, nothing hidden
imgs = Array.from({ length: 10 }, (_, i) => new Img("c" + i));
lay(feedRow(imgs));
is("many, unsized: previews at once", imgs.every((i) => cls(i) === "ci-thumb"));

// 4. no sizes, two images: still waiting and hidden until the files arrive
imgs = [new Img("d0"), new Img("d1")];
const two = feedRow(imgs);
lay(two);
is("two, unsized: wait", imgs.every((i) => cls(i) === "ci-wait"));
imgs[0].load(600, 400); imgs[1].load(500, 300);
is("two, unsized: laid out when loaded", imgs.every((i) => cls(i) === "ci-full"));

// 5. the hub rebuilds the row while the files load: the load lays out the row the image is in now, not the old one
imgs = [new Img("e0"), new Img("e1")];
const old = feedRow(imgs);
lay(old);
old.list = [];                 // the hub rebuilt the row: the images moved to a new row node, the old one is empty
feedRow(imgs);
imgs[0].load(600, 400); imgs[1].load(500, 300);
is("rebuilt row: laid out", imgs.every((i) => cls(i) === "ci-full"));

console.log(bad.length ? "FAIL: " + bad.join("; ") : "ok");

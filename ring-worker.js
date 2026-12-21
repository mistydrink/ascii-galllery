self.window = self;
self.document = { createElement: () => new OffscreenCanvas(1, 1) };

const cards = new Map(), tag = self.location.search;
let still = false;

const step = (c) => {
  const now = performance.now();
  c.t += Math.min(0.2, (now - c.last) / 1000);
  c.last = now;
  if (!c.piece) { c.piece = ASCII.pieces[c.id]({ quality: 0.4 }); c.R = new ASCII.SoftRenderer(c.canvas, { ...c.piece.render, glitchUntil: 0 }); }
  const { piece, R } = c;
  if (!R.resize()) return null;
  if (piece.loop && c.t > piece.loop) { c.t = 0; R.born.fill(Infinity); piece.reset?.(); }
  const t = still ? piece.still ?? 6 : c.t;
  R.begin(piece.scale || 1);
  piece.frame(R, t, c.state);
  R.end(t, c.state);
  return createImageBitmap(R.sheet);
};

onmessage = async ({ data: m }) => {
  if (m.type === "init") {
    still = m.still;
    self.devicePixelRatio = m.dpr;
    importScripts(...["ascii.js", ...m.files].map((f) => f + tag));
    for (const id of m.cards) cards.set(id, { id, canvas: { clientWidth: m.w, clientHeight: m.h }, t: 0, last: performance.now(), state: { intro: false, drag: { x: 0, y: 0, vx: 0, vy: 0 }, pointer: { x: 0, y: 0, on: false }, sfx: { loop() {}, hit() {}, close() {} } } });
  } else if (m.type === "size") {
    self.devicePixelRatio = m.dpr;
    for (const c of cards.values()) { c.canvas.clientWidth = m.w; c.canvas.clientHeight = m.h; }
  } else if (m.type === "step") {
    let image = null, failed = false;
    try { image = await step(cards.get(m.id)); } catch (e) { failed = true; console.error(m.id, e); }
    postMessage({ id: m.id, image, failed }, image ? [image] : []);
  }
};

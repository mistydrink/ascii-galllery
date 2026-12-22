self.window = self;
self.document = { createElement: () => new OffscreenCanvas(1, 1) };

const tag = self.location.search;
const quiet = { loop() {}, hit() {}, close() {} };
const cards = new Map();
let still = false, moving = false, timer = 0, stage = null, board = null;

const drawCard = (c) => {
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
  c.drawn = true;
  return createImageBitmap(R.sheet);
};

const turn = async () => {
  timer = 0;
  if (!moving) return;
  const now = performance.now();
  let best = null, late = -Infinity;
  for (const c of cards.values()) {
    if (still && c.drawn) continue;
    const gap = !c.drawn ? 0 : c.f > 0.85 ? 33 : c.f > 0.6 ? 45 : c.f > 0.25 ? 80 : 1e9, l = !c.drawn ? 1e6 * (2 + c.f) : (now - c.last) / gap;
    if (l > late) { late = l; best = c; }
  }
  if (!best) return;
  if (late < 0.95) { timer = setTimeout(turn, 5); return; }
  let image = null;
  try { image = await drawCard(best); } catch (e) { console.error(best.id, e); postMessage({ type: "failed" }); return; }
  if (image) postMessage({ type: "card", id: best.id, image }, [image]);
  if (moving && !timer) timer = setTimeout(turn, 0);
};
const wake = () => { if (moving && !timer) timer = setTimeout(turn, 0); };

const frame = self.requestAnimationFrame ? (f) => requestAnimationFrame(f) : (f) => setTimeout(f, 16);
const play = (m) => {
  if (stage) { stage.on = false; stage.R.dispose(); }
  stage = null;
  const piece = ASCII.pieces[m.id]({ interactive: true, quality: 1 });
  let loops = {}, hits = [];
  const s = stage = {
    on: true, paused: false, piece, t0: performance.now(), last: -1e9, drawn: false,
    R: ASCII.makeRenderer(board, { ...piece.render }),
    state: { intro: true, drag: { x: 0, y: 0, vx: 0, vy: 0, down: false }, pointer: { x: 0, y: 0, on: false }, sfx: { loop(n, o) { loops[n] = o; }, hit(o) { hits.push(o); }, close() {} } },
  };
  postMessage({ type: "ready", key: m.key, volume: piece.volume, wheel: !!piece.wheel });
  const tick = () => {
    if (!s.on) return;
    if (!(still && s.drawn)) frame(tick);
    const now = performance.now(), { R, state } = s;
    if (s.paused || now - s.last < 31 || R.drawing || !R.resize()) return;
    s.last = now;
    let t = (now - s.t0) / 1000;
    if (piece.loop && t > piece.loop) { s.t0 = now; t = 0; R.born.fill(Infinity); piece.reset?.(); }
    if (still) t = piece.still ?? 6;
    const d = state.drag;
    if (!d.down) { d.vx *= 0.92; d.vy *= 0.92; d.x += d.vx; d.y += d.vy; }
    R.begin(piece.scale || 1);
    piece.frame(R, t, state);
    R.end(t, state);
    s.drawn = true;
    postMessage({ type: "sound", key: m.key, loops, hits, ends: piece.ends?.() });
    loops = {}; hits = [];
  };
  tick();
};

onmessage = ({ data: m }) => {
  if (m.type === "init") {
    still = m.still;
    importScripts(...["ascii.js", ...m.files].map((f) => f + tag));
    self.devicePixelRatio = m.dpr;
    for (const id of m.cards || []) cards.set(id, { id, f: 0, canvas: { clientWidth: m.w, clientHeight: m.h }, t: 0, last: performance.now(), state: { intro: false, drag: { x: 0, y: 0, vx: 0, vy: 0 }, pointer: { x: 0, y: 0, on: false }, sfx: quiet } });
  } else if (m.type === "view") {
    moving = m.on;
    for (const id in m.f) if (cards.has(id)) cards.get(id).f = m.f[id];
    wake();
  } else if (m.type === "size") {
    self.devicePixelRatio = m.dpr;
    if (board) { board.clientWidth = m.w; board.clientHeight = m.h; }
    for (const c of cards.values()) { c.canvas.clientWidth = m.w; c.canvas.clientHeight = m.h; c.drawn = false; }
    wake();
  } else if (m.type === "board") {
    board = m.canvas;
    board.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (stage) stage.on = false; stage = null; postMessage({ type: "lost" }); });
  } else if (m.type === "play") {
    self.devicePixelRatio = m.dpr;
    board.clientWidth = m.w; board.clientHeight = m.h;
    try { play(m); } catch (e) { console.error(m.id, e); postMessage({ type: "failed" }); }
  } else if (stage) {
    const s = stage, d = s.state.drag;
    if (m.type === "stop") { s.on = false; s.R.dispose(); stage = null; }
    else if (m.type === "pause") s.paused = m.on;
    else if (m.type === "pointer") Object.assign(s.state.pointer, m.pointer);
    else if (m.type === "drag") { d.down = m.down; d.x += m.dx; d.y += m.dy; if (m.dx || m.dy) { d.vx = m.dx; d.vy = m.dy; } }
    else if (m.type === "click") s.piece.click?.((performance.now() - s.t0) / 1000);
    else if (m.type === "wheel") s.piece.wheel?.(m.dy);
  }
};

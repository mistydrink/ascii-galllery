self.window = self;
self.document = { createElement: () => new OffscreenCanvas(1, 1) };

const cards = new Map();
let still = false, Soft = null, sheet = null, pen = null, pixels = null;
const near = new OffscreenCanvas(1, 1), far = new OffscreenCanvas(1, 1);
const nearPen = near.getContext("2d", { willReadFrequently: true }), farPen = far.getContext("2d", { willReadFrequently: true });

const define = () => {
  Soft = class extends ASCII.Renderer {
    initGL() {}
    sizeGL() {}
    dispose() {}
    uploadAtlas() {
      const { atlas, gw, gh, chars } = this, d = atlas.getContext("2d").getImageData(0, 0, atlas.width, atlas.height).data;
      this.ink = new Uint8Array(atlas.width * gh);
      for (let i = 0; i < this.ink.length; i++) this.ink[i] = d[i * 4 + 3];
      this.cover = chars.map((_, c) => { let s = 0; for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) s += this.ink[y * atlas.width + c * gw + x]; return s / (gw * gh * 255); });
    }
    present() {
      const { cols, rows, dpr, cw, ch, cells, ink, gw, gh, cover } = this, W = this.canvas.width, H = this.canvas.height, AW = this.atlas.width;
      if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = new OffscreenCanvas(W, H); pen = sheet.getContext("2d", { willReadFrequently: true }); pixels = pen.createImageData(W, H); }
      if (near.width !== cols || near.height !== rows) { near.width = cols; near.height = rows; far.width = Math.ceil(cols / 5); far.height = Math.ceil(rows / 3); }
      const out = new Uint32Array(pixels.data.buffer), glow = nearPen.createImageData(cols, rows), gd = glow.data;
      out.fill(0xff000000);
      for (let r = 0; r < rows; r++) {
        const y0 = Math.round((this.oy + r * ch) * dpr), y1 = Math.min(H, Math.round((this.oy + (r + 1) * ch) * dpr));
        for (let c = 0; c < cols; c++) {
          const p = (r * cols + c) * 4, k = cells[p + 3] - 1;
          gd[p + 3] = 255;
          if (k < 0) continue;
          const R = cells[p], G = cells[p + 1], B = cells[p + 2], v = cover[k];
          gd[p] = R * v; gd[p + 1] = G * v; gd[p + 2] = B * v;
          const x0 = Math.round((this.ox + c * cw) * dpr), x1 = Math.min(W, Math.round((this.ox + (c + 1) * cw) * dpr));
          for (let y = Math.max(0, y0); y < y1; y++) {
            let a = Math.min(gh - 1, y - y0) * AW + k * gw + 1, o = y * W + x0;
            for (let x = x0; x < x1; x++, a++, o++) { const i = ink[a]; if (i) out[o] = 0xff000000 | (((B * i) >> 8) << 16) | (((G * i) >> 8) << 8) | ((R * i) >> 8); }
          }
        }
      }
      pen.globalCompositeOperation = "source-over"; pen.globalAlpha = 1;
      pen.putImageData(pixels, 0, 0);
      const bloom = this.opts.bloom === false ? 0 : typeof this.opts.bloom === "number" ? this.opts.bloom : 1;
      if (bloom) {
        nearPen.putImageData(glow, 0, 0);
        farPen.imageSmoothingQuality = "medium"; farPen.drawImage(near, 0, 0, far.width, far.height);
        pen.globalCompositeOperation = "lighter"; pen.globalAlpha = Math.min(1, bloom);
        pen.drawImage(near, this.ox * dpr, this.oy * dpr, cols * cw * dpr, rows * ch * dpr);
        pen.drawImage(far, this.ox * dpr, this.oy * dpr, cols * cw * dpr, rows * ch * dpr);
      }
    }
  };
};

const step = (c) => {
  const now = performance.now();
  c.t += Math.min(0.2, (now - c.last) / 1000);
  c.last = now;
  if (!c.piece) { c.piece = ASCII.pieces[c.id]({ quality: 0.4 }); c.R = new Soft(c.canvas, { ...c.piece.render, glitchUntil: 0 }); }
  const { piece, R } = c;
  if (!R.resize()) return null;
  if (piece.loop && c.t > piece.loop) { c.t = 0; R.born.fill(Infinity); piece.reset?.(); }
  const t = still ? piece.still ?? 6 : c.t;
  R.begin(piece.scale || 1);
  piece.frame(R, t, c.state);
  R.end(t, c.state);
  return createImageBitmap(sheet);
};

onmessage = async ({ data: m }) => {
  if (m.type === "init") {
    still = m.still;
    self.devicePixelRatio = m.dpr;
    importScripts("ascii.js", ...m.files);
    define();
    for (const id of m.cards) cards.set(id, { id, canvas: { clientWidth: m.w, clientHeight: m.h }, t: 0, last: performance.now(), state: { intro: false, drag: { x: 0, y: 0, vx: 0, vy: 0 }, pointer: { x: 0, y: 0, on: false }, sfx: { loop() {}, hit() {}, close() {} } } });
  } else if (m.type === "size") {
    self.devicePixelRatio = m.dpr;
    for (const c of cards.values()) { c.canvas.clientWidth = m.w; c.canvas.clientHeight = m.h; }
  } else if (m.type === "step") {
    let image = null;
    try { image = await step(cards.get(m.id)); } catch (e) { console.error(m.id, e); }
    postMessage({ id: m.id, image }, image ? [image] : []);
  }
};

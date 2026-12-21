(() => {
  const CAM = 5;
  const GLITCH = "01<>{}[]#$%&*+=?!ABXZ";
  const EDGE = "-/|\\";

  const ss = (a, b, x) => {
    const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };

  const rng = (seed) => {
    let s = seed >>> 0 || 1;
    const next = () => {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
    next.normal = () => {
      const u = Math.max(1e-9, next()), v = next();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307 * v);
    };
    return next;
  };

  let shared = null;
  const programs = new WeakMap();

  class Renderer {
    constructor(canvas, opts) {
      this.canvas = canvas;
      this.opts = opts;
      this.measure = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      this.w = 0; this.h = 0;
      this.initGL();
    }

    resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
      if (!w || !h) return false;
      if (w === this.w && h === this.h && dpr === this.dpr) return true;
      this.w = w; this.h = h; this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      const base = this.opts.fontSize || 9;
      const fs = this.opts.fixedFont ? base : Math.max(5, Math.round(base * Math.min(1, Math.max(0.45, Math.min(w / 1280, h / 720) * 1.15))));
      this.fs = fs;
      this.font = `700 ${fs * dpr}px Consolas, Menlo, "DejaVu Sans Mono", "Liberation Mono", monospace`;
      this.measure.font = this.font;
      this.cw = this.measure.measureText("M").width / dpr;
      this.ch = Math.round(fs * 1.2);
      this.cols = Math.max(10, Math.floor(w / this.cw));
      this.rows = Math.max(8, Math.floor(h / this.ch));
      this.ox = (w - this.cols * this.cw) / 2;
      this.oy = (h - this.rows * this.ch) / 2;
      const n = this.cols * this.rows;
      this.L = new Float32Array(n); this.Z = new Float32Array(n);
      this.CR = new Float32Array(n); this.CG = new Float32Array(n); this.CB = new Float32Array(n);
      this.AL = new Float32Array(n); this.AR = new Float32Array(n); this.AG = new Float32Array(n); this.AB = new Float32Array(n);
      this.F = new Uint8Array(n); this.P = new Int32Array(n); this.O = new Uint8Array(n);
      this.born = new Float32Array(n).fill(Infinity);
      const r = rng(1);
      this.settle = new Float32Array(n).map(() => 0.1 + r() * 0.45);
      this.cells = new Uint8Array(n * 4);
      this.force = new Int16Array(n).fill(-1);
      this.buildAtlas();
      this.sizeGL();
      return true;
    }

    buildAtlas() {
      const msg = this.opts.message || " ";
      const set = new Set((this.opts.ramp || ".:;=+*xo%#&@") + GLITCH + EDGE + msg + "_" + (this.opts.typed || "") + "()");
      set.delete(" ");
      this.chars = [...set];
      this.index = new Map(this.chars.map((c, i) => [c, i]));
      const gw = Math.ceil(this.cw * this.dpr) + 2, gh = Math.ceil(this.ch * this.dpr);
      this.gw = gw; this.gh = gh;
      this.atlas = document.createElement("canvas");
      this.atlas.width = gw * this.chars.length; this.atlas.height = gh;
      const a = this.atlas.getContext("2d", { willReadFrequently: true });
      a.font = this.font; a.fillStyle = "#fff"; a.textBaseline = "middle";
      this.chars.forEach((c, i) => a.fillText(c, i * gw + 1, gh / 2));
      this.ramp = [...(this.opts.ramp || ".:;=+*xo%#&@")].map((c) => (c === " " ? -1 : this.index.get(c)));
      this.msg = [...msg].map((c) => (c === " " ? -1 : this.index.get(c)));
      this.letters = [...msg].filter((c) => c !== " ").map((c) => this.index.get(c));
      this.glitch = [...GLITCH].map((c) => this.index.get(c));
      this.edge = [...EDGE].map((c) => this.index.get(c));
      this.uploadAtlas();
    }

    uploadAtlas() {
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.atlas);
    }

    setRamp(ramp) {
      this.opts.ramp = ramp;
      if (this.atlas) this.buildAtlas();
    }

    refit() { this.w = 0; }

    text() {
      if (!this.cells) return "";
      let out = "";
      for (let y = 0; y < this.rows; y++) {
        let line = "";
        for (let x = 0; x < this.cols; x++) {
          const ci = this.cells[(y * this.cols + x) * 4 + 3] - 1;
          line += ci >= 0 ? this.chars[ci] : " ";
        }
        out += line.replace(/\s+$/, "") + "\n";
      }
      return out;
    }

    initGL() {
      this.surface = this.canvas;
      if (this.opts.shared) {
        shared ||= document.createElement("canvas");
        this.surface = shared;
        this.blit = this.canvas.getContext("2d", { alpha: false });
      }
      const gl = this.surface.getContext("webgl2", { antialias: false, premultipliedAlpha: false, alpha: false, preserveDrawingBuffer: !!this.opts.keep });
      this.gl = gl;
      const vs = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
      const fsChars = `#version 300 es
precision highp float;
uniform sampler2D grid; uniform sampler2D atlas;
uniform vec2 cell; uniform vec2 origin; uniform vec2 gsize; uniform vec2 slot; uniform vec2 asize; uniform vec2 res;
out vec4 o;
void main(){
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) - origin;
  vec2 c = floor(p / cell);
  o = vec4(0., 0., 0., 1.);
  if (c.x < 0. || c.y < 0. || c.x >= gsize.x || c.y >= gsize.y) return;
  vec4 g = texelFetch(grid, ivec2(c), 0);
  float idx = floor(g.a * 255. + .5) - 1.;
  if (idx < 0.) return;
  vec2 f = p - c * cell;
  vec2 uv = vec2((idx * slot.x + 1. + f.x) / asize.x, f.y / asize.y);
  float a = texture(atlas, uv).a;
  o = vec4(g.rgb * a, 1.);
}`;
      const fsBloom = `#version 300 es
precision highp float;
uniform sampler2D src; uniform vec2 res; uniform vec3 bg; uniform float bloom;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / res;
  vec3 c = texture(src, uv).rgb;
  c += bloom * (textureLod(src, uv, 2.32).rgb + textureLod(src, uv, 4.17).rgb);
  o = vec4(min(vec3(1.), bg + c), 1.);
}`;
      const prog = (fsrc) => {
        const mk = (type, src) => { const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); return sh; };
        const pr = gl.createProgram();
        gl.attachShader(pr, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, fsrc));
        gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr);
        const u = {}; const nu = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
        for (let i = 0; i < nu; i++) { const a = gl.getActiveUniform(pr, i); u[a.name] = gl.getUniformLocation(pr, a.name); }
        return { pr, u };
      };
      const made = programs.get(gl);
      const tex = (filter) => {
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.LINEAR_MIPMAP_LINEAR ? gl.LINEAR : filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return t;
      };
      this.gridTex = tex(gl.NEAREST);
      this.atlasTex = tex(gl.LINEAR);
      this.frameTex = tex(gl.LINEAR_MIPMAP_LINEAR);
      this.fbo = gl.createFramebuffer();
      if (made) { [this.pChars, this.pBloom] = made; return; }
      this.pChars = prog(fsChars);
      this.pBloom = prog(fsBloom);
      programs.set(gl, [this.pChars, this.pBloom]);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    }

    dispose() {
      const gl = this.gl;
      if (this.fence) gl.deleteSync(this.fence);
      this.fence = null;
      for (const t of [this.gridTex, this.atlasTex, this.frameTex]) gl.deleteTexture(t);
      gl.deleteFramebuffer(this.fbo);
    }

    sizeGL() {
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, this.frameTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.canvas.width, this.canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.frameTex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    begin(scale = 1) {
      this.L.fill(0); this.Z.fill(-Infinity);
      this.CR.fill(0); this.CG.fill(0); this.CB.fill(0);
      this.AL.fill(0); this.AR.fill(0); this.AG.fill(0); this.AB.fill(0);
      this.F.fill(0); this.O.fill(0); this.force.fill(-1);
      this.px = Math.min(this.w, this.h) * 0.35 * scale;
    }

    points(n, X, Y, Zs, col, lum, o = {}) {
      const { cols, rows, cw, ch, px } = this;
      const hw = this.w / 2 - this.ox, hh = this.h / 2 - this.oy;
      const glow = !!o.glow, outline = !!o.outline, let_ = o.letters, off = o.offset || 0;
      const cArr = col.length > 3, lArr = typeof lum !== "number";
      for (let i = 0; i < n; i++) {
        const z = Zs[i];
        let l = lArr ? lum[i] : lum;
        if (!(l > 0)) continue;
        const fz = (z + 1.1) / 1.7;
        l *= 0.4 + 0.6 * (fz < 0 ? 0 : fz > 1 ? 1 : fz);
        if (l <= 0.02) continue;
        const d = CAM - z;
        if (d <= 0.15) continue;
        const k = CAM / d;
        const c = Math.floor((hw + X[i] * k * px) / cw), r = Math.floor((hh - Y[i] * k * px) / ch);
        if (c < 0 || c >= cols || r < 0 || r >= rows) continue;
        const id = r * cols + c;
        const cr = cArr ? col[i * 3] : col[0], cg = cArr ? col[i * 3 + 1] : col[1], cb = cArr ? col[i * 3 + 2] : col[2];
        if (glow) {
          this.AL[id] += l; this.AR[id] += l * cr; this.AG[id] += l * cg; this.AB[id] += l * cb;
          continue;
        }
        if (z <= this.Z[id]) continue;
        const f = let_ ? (let_.length ? let_[i] : 1) : 0;
        this.Z[id] = z; this.L[id] = l; this.force[id] = -1; this.F[id] = f; this.P[id] = i + off;
        this.CR[id] = cr * l; this.CG[id] = cg * l; this.CB[id] = cb * l;
        this.O[id] = outline && !f ? 1 : 0;
      }
    }

    end(t, state) {
      const { cols, rows, L, Z, CR, CG, CB, AL, AR, AG, AB, F, P, O, born, settle } = this;
      const n = cols * rows, dpr = this.dpr, cw = this.cw, ch = this.ch;
      const data = this.cells, ramp = this.ramp, rl = ramp.length;
      const msg = this.msg, ml = msg.length, letters = this.letters, gu = this.opts.glitchUntil || 0;
      const D = (i) => (Z[i] > -3 ? Z[i] : -3);
      for (let i = 0; i < n; i++) {
        const al = AL[i];
        let l = L[i], r = CR[i], gg = CG[i], b = CB[i];
        if (al > 0) {
          const add = 1 - Math.exp(-al);
          l += add; r += (AR[i] / al) * add; gg += (AG[i] / al) * add; b += (AB[i] / al) * add;
        }
        const p = i * 4;
        if (l <= 0.02) { born[i] = Infinity; data[p + 3] = 0; continue; }
        if (born[i] === Infinity) born[i] = t;
        let ci;
        let edge = false;
        if (O[i]) {
          const x = i % cols, y = (i / cols) | 0, z = D(i);
          const rt = x + 1 < cols ? D(i + 1) : -3, lf = x > 0 ? D(i - 1) : -3;
          const dn = y + 1 < rows ? D(i + cols) : -3, up = y > 0 ? D(i - cols) : -3;
          const mn = Math.min(rt, lf, dn, up), mx = Math.max(rt, lf, dn, up);
          if (z - mn > 0.3 && z >= mx - 0.15) {
            edge = true;
            const a = ((Math.atan2(-(rt - lf) / cw, -(dn - up) / ch) * 180 / Math.PI) % 180 + 180) % 180;
            ci = this.edge[a < 22.5 || a >= 157.5 ? 0 : a < 67.5 ? 1 : a < 112.5 ? 2 : 3];
          }
        }
        if (!edge) {
          ci = l > 0.8 ? msg[i % ml] : ramp[Math.min(rl - 1, Math.floor(Math.min(1, l) * rl))];
          if (l > 0.8 && ci === -1) ci = ramp[rl - 1];
        } else { r = r * 1.25 + 0.06; gg = gg * 1.25 + 0.06; b = b * 1.25 + 0.06; }
        if (this.force[i] >= 0) ci = this.force[i];
        if (F[i] && letters.length) ci = letters[P[i] % letters.length];
        if (!F[i] && t < gu && born[i] > t - settle[i]) {
          ci = this.glitch[(Math.random() * this.glitch.length) | 0];
          r = r * 0.6 + 0.3; gg = gg * 0.6 + 0.3; b = b * 0.6 + 0.3;
        }
        const R = Math.min(255, r * 1.15 * 255), G = Math.min(255, gg * 1.15 * 255), B = Math.min(255, b * 1.15 * 255);
        if (ci === -1 || ci === undefined || (R < 4 && G < 4 && B < 4)) { data[p + 3] = 0; continue; }
        data[p] = R; data[p + 1] = G; data[p + 2] = B; data[p + 3] = ci + 1;
      }
      const typed = this.opts.typed;
      if (typed && state && state.intro && t < 1.4) this.intro(t, typed);
      this.present();
    }

    present() {
      const { cols, rows, dpr, cw, ch } = this, data = this.cells;
      const gl = this.gl, W = this.canvas.width, H = this.canvas.height;
      if (this.blit && (this.surface.width !== W || this.surface.height !== H)) { this.surface.width = W; this.surface.height = H; }
      gl.bindTexture(gl.TEXTURE_2D, this.gridTex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.viewport(0, 0, W, H);
      const pc = this.pChars;
      gl.useProgram(pc.pr);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.gridTex); gl.uniform1i(pc.u.grid, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.atlasTex); gl.uniform1i(pc.u.atlas, 1);
      gl.uniform2f(pc.u.cell, cw * dpr, ch * dpr);
      gl.uniform2f(pc.u.origin, this.ox * dpr, this.oy * dpr);
      gl.uniform2f(pc.u.gsize, cols, rows);
      gl.uniform2f(pc.u.slot, this.gw, this.gh);
      gl.uniform2f(pc.u.asize, this.atlas.width, this.atlas.height);
      gl.uniform2f(pc.u.res, W, H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.frameTex);
      gl.generateMipmap(gl.TEXTURE_2D);
      const pb = this.pBloom;
      gl.useProgram(pb.pr);
      gl.uniform1i(pb.u.src, 0);
      gl.uniform2f(pb.u.res, W, H);
      const bg = this.opts.bgRGB || [0, 0, 0];
      gl.uniform3f(pb.u.bg, bg[0], bg[1], bg[2]);
      gl.uniform1f(pb.u.bloom, this.opts.bloom === false ? 0 : typeof this.opts.bloom === "number" ? this.opts.bloom : 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (this.blit) this.blit.drawImage(this.surface, 0, 0);
      if (this.fence) gl.deleteSync(this.fence);
      this.sentAt = performance.now();
      this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
    }

    get drawing() {
      return !!this.fence && performance.now() - this.sentAt < 250 && !this.gl.isContextLost() && this.gl.getSyncParameter(this.fence, this.gl.SYNC_STATUS) !== this.gl.SIGNALED;
    }

    intro(t, typed) {
      const row = (this.rows / 2) | 0, c0 = ((this.cols / 2) | 0) - ((typed.length / 2) | 0), data = this.cells;
      const put = (c, col, v) => {
        const ci = this.index.get(c);
        if (ci === undefined || col < 0 || col >= this.cols) return;
        const p = (row * this.cols + col) * 4;
        data[p] = 220 * v; data[p + 1] = 230 * v; data[p + 2] = 255 * v; data[p + 3] = ci + 1;
      };
      if (t < 0.3) { if ((t * 2.2) % 1 < 0.55) put("_", (this.cols / 2) | 0, 1); }
      else if (t < 1.0) {
        const s = typed.slice(0, Math.floor((t - 0.3) / 0.6 * typed.length) + 1) + "_";
        [...s].forEach((c, i) => put(c, c0 + i, 1));
      } else {
        const f = 1 - (t - 1.0) / 0.4;
        [...typed].forEach((c, i) => {
          if (Math.random() < f) put(Math.random() < 0.6 ? GLITCH[(Math.random() * GLITCH.length) | 0] : c, c0 + i, f);
        });
      }
    }
  }

  let sheet = null, pen = null, pixels = null, near = null, far = null, nearPen = null, farPen = null;
  const board = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

  class SoftRenderer extends Renderer {
    initGL() {
      if (!near) { near = board(1, 1); far = board(1, 1); nearPen = near.getContext("2d", { willReadFrequently: true }); farPen = far.getContext("2d", { willReadFrequently: true }); }
      this.flat = this.canvas.getContext ? this.canvas.getContext("2d", { alpha: false }) : null;
    }
    sizeGL() {}
    dispose() {}
    get drawing() { return false; }
    uploadAtlas() {
      const { atlas, gw, gh, chars } = this, d = atlas.getContext("2d").getImageData(0, 0, atlas.width, atlas.height).data;
      this.ink = new Uint8Array(atlas.width * gh);
      for (let i = 0; i < this.ink.length; i++) this.ink[i] = d[i * 4 + 3];
      this.cover = chars.map((_, c) => { let s = 0; for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) s += this.ink[y * atlas.width + c * gw + x]; return s / (gw * gh * 255); });
    }
    present() {
      const { cols, rows, dpr, cw, ch, cells, ink, gw, gh, cover } = this, W = this.canvas.width, H = this.canvas.height, AW = this.atlas.width;
      if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = board(W, H); pen = sheet.getContext("2d", { willReadFrequently: true }); pixels = pen.createImageData(W, H); }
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
      this.sheet = sheet;
      if (this.flat) this.flat.drawImage(sheet, 0, 0);
    }
  }

  const ATTRS = (o) => ({ antialias: false, premultipliedAlpha: false, alpha: false, preserveDrawingBuffer: !!o.keep });
  const makeRenderer = (canvas, opts) => (opts.shared || canvas.getContext("webgl2", ATTRS(opts)) ? new Renderer(canvas, opts) : new SoftRenderer(canvas, opts));

  const pieces = {};
  const register = (id, make) => { pieces[id] = make; };

  const silent = { loop() {}, hit() {}, close() {} };

  const mount = (canvas, id, opts = {}) => {
    const piece = pieces[id](opts);
    const R = makeRenderer(canvas, { ...piece.render, ...opts.render });
    const lost = (e) => { e.preventDefault(); opts.onlost?.(); };
    canvas.addEventListener("webglcontextlost", lost);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fps = opts.fps || 30;
    const state = { intro: opts.intro !== false, drag: { x: 0, y: 0, vx: 0, vy: 0, down: false }, pointer: { x: 0, y: 0, on: false }, sfx: opts.sound && window.ASCII.sound ? window.ASCII.sound.open(piece.volume) : silent };
    let start = performance.now(), last = -1e9, raf = 0, visible = true, alive = true, paused = false, drawn = false;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(canvas);
    const now = () => (performance.now() - start) / 1000;
    const offs = [];
    if (opts.interactive) {
      let px = 0, py = 0, moved = 0;
      const down = (e) => {
        state.drag.down = true; px = e.clientX; py = e.clientY; moved = 0;
        canvas.setPointerCapture?.(e.pointerId);
      };
      const move = (e) => {
        if (!state.drag.down) return;
        const dx = e.clientX - px, dy = e.clientY - py;
        px = e.clientX; py = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
        state.drag.x += dx; state.drag.y += dy; state.drag.vx = dx; state.drag.vy = dy;
      };
      const up = () => {
        if (!state.drag.down) return;
        state.drag.down = false;
        if (moved < 6 && piece.click) piece.click(now());
      };
      const hover = (e) => {
        const b = canvas.getBoundingClientRect();
        if (!b.width) return;
        state.pointer.x = (e.clientX - b.left - b.width / 2) / (b.width / 2);
        state.pointer.y = (e.clientY - b.top - b.height / 2) / (b.height / 2);
        state.pointer.on = true;
      };
      window.addEventListener("pointermove", hover);
      offs.push(() => window.removeEventListener("pointermove", hover));
      if (piece.wheel) {
        const wheel = (e) => { if (piece.wheel(e.deltaY * (e.deltaMode === 1 ? 32 : 1))) e.preventDefault(); };
        canvas.addEventListener("wheel", wheel, { passive: false });
        offs.push(() => canvas.removeEventListener("wheel", wheel));
      }
      canvas.addEventListener("pointerdown", down);
      canvas.addEventListener("pointermove", move);
      canvas.addEventListener("pointerup", up);
      canvas.addEventListener("pointercancel", up);
      offs.push(() => {
        canvas.removeEventListener("pointerdown", down);
        canvas.removeEventListener("pointermove", move);
        canvas.removeEventListener("pointerup", up);
        canvas.removeEventListener("pointercancel", up);
      });
    }
    const tick = () => {
      if (!alive || (reduce && drawn)) return;
      if (!opts.manual) raf = requestAnimationFrame(tick);
      const ms = performance.now();
      if (paused || !visible || (!opts.manual && ms - last < 1000 / fps - 2)) return;
      if (R.drawing) return;
      last = ms;
      if (!R.resize()) return;
      let t = now();
      if (piece.loop && t > piece.loop) { start = performance.now(); t = 0; state.intro = opts.intro !== false; R.born.fill(Infinity); piece.reset?.(); }
      if (reduce) t = piece.still ?? 6;
      if (!state.drag.down) { state.drag.vx *= 0.92; state.drag.vy *= 0.92; state.drag.x += state.drag.vx; state.drag.y += state.drag.vy; }
      R.begin(piece.scale || 1);
      piece.frame(R, t, state);
      R.end(t, state);
      drawn = true;
      if (reduce) cancelAnimationFrame(raf);
    };
    if (!opts.manual) raf = requestAnimationFrame(tick);
    return {
      step: tick,
      stop() { alive = false; cancelAnimationFrame(raf); io.disconnect(); canvas.removeEventListener("webglcontextlost", lost); offs.forEach((f) => f()); state.sfx.close(); R.dispose(); },
      pause(v) { paused = !!v; },
    };
  };

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  const cloud = (cap, gamma = 1, gain = 1) => ({
    n: 0, X: new Float32Array(cap), Y: new Float32Array(cap), Z: new Float32Array(cap), C: new Float32Array(cap * 3), L: new Float32Array(cap),
    add(x, y, z, r, g, b, l) {
      const i = this.n;
      if (i >= cap || !(l > 0.01)) return;
      this.X[i] = x; this.Y[i] = y; this.Z[i] = z;
      this.C[i * 3] = r; this.C[i * 3 + 1] = g; this.C[i * 3 + 2] = b;
      this.L[i] = Math.min(1, gain * (gamma === 1 ? l : l ** gamma));
      this.n++;
    },
    draw(R, o) { R.points(this.n, this.X, this.Y, this.Z, this.C, this.L, o); this.n = 0; },
  });

  const camera = (yaw, pitch, dx = 0, dy = 0, dz = 0) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return (x, y, z) => { const a = x * c + z * s, b = -x * s + z * c; return [a + dx, y * cp - b * sp + dy, y * sp + b * cp + dz]; };
  };

  const noise = (seed) => {
    const r = rng(seed), g = Float32Array.from({ length: 4096 }, () => r());
    return (x, y) => {
      const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
      const y0 = (Y & 63) << 6, y1 = ((Y + 1) & 63) << 6, x0 = X & 63, x1 = (X + 1) & 63;
      return (g[y0 | x0] * (1 - a) + g[y0 | x1] * a) * (1 - b) + (g[y1 | x0] * (1 - a) + g[y1 | x1] * a) * b;
    };
  };

  const lathe = (prof, dens) => {
    const out = [];
    for (let k = 1; k < prof.length; k++) {
      const [r0, y0] = prof[k - 1], [r1, y1] = prof[k], len = Math.hypot(r1 - r0, y1 - y0) || 1e-4, st = Math.max(1, Math.ceil(len * dens));
      const nr = (y1 - y0) / len, ny = -(r1 - r0) / len;
      for (let i = 0; i < st; i++) {
        const f = (i + 0.5) / st, r = r0 + (r1 - r0) * f, y = y0 + (y1 - y0) * f, m = Math.max(3, Math.ceil(6.2832 * r * dens));
        for (let j = 0; j < m; j++) { const a = (j + (i % 2) * 0.5) / m * 6.283185; out.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a) * nr, ny, Math.sin(a) * nr); }
      }
    }
    return Float32Array.from(out);
  };

  const scene = (R, view) => {
    const { cols, rows, cw, ch, px } = R, n = cols * rows, hw = R.w / 2 - R.ox, hh = R.h / 2 - R.oy;
    const s = { n, Z: new Float32Array(n).fill(-1e9), N: new Float32Array(n * 3), A: new Float32Array(n * 3), P: new Float32Array(n * 3), M: new Uint8Array(n) };
    s.cell = (x, y, z) => { const p = view(x, y, z), k = CAM / (CAM - p[2]), c = Math.floor((hw + p[0] * k * px) / cw), r = Math.floor((hh - p[1] * k * px) / ch); return c < 0 || r < 0 || c >= cols || r >= rows || p[2] > CAM - 0.2 ? -1 : r * cols + c; };
    s.add = (x, y, z, nx, ny, nz, r, g, b, m = 1) => {
      const p = view(x, y, z), d = CAM - p[2];
      if (d < 0.2) return;
      const k = CAM / d, c = Math.floor((hw + p[0] * k * px) / cw), q = Math.floor((hh - p[1] * k * px) / ch);
      if (c < 0 || q < 0 || c >= cols || q >= rows) return;
      const i = q * cols + c;
      if (p[2] <= s.Z[i]) return;
      const j = i * 3;
      s.Z[i] = p[2]; s.M[i] = m;
      s.N[j] = nx; s.N[j + 1] = ny; s.N[j + 2] = nz;
      s.A[j] = r; s.A[j + 1] = g; s.A[j + 2] = b;
      s.P[j] = x; s.P[j + 1] = y; s.P[j + 2] = z;
    };
    return s;
  };

  const paint = (R, i, r, g, b, l, ramp, gamma = 0.62) => {
    if (l < 0.015) return;
    const m = Math.max(r, g, b) || 1, q = Math.min(1, l) ** gamma, c = ramp[Math.min(ramp.length - 1, Math.floor(q * ramp.length))], k = (0.28 + 0.8 * q) / m;
    if (c < 0) return;
    R.L[i] = 0.5; R.CR[i] = Math.min(1, r * k); R.CG[i] = Math.min(1, g * k); R.CB[i] = Math.min(1, b * k); R.force[i] = c;
  };
  const ramp = (R, s) => [...s].map((c) => (c === " " ? -1 : R.index.get(c)));

  window.ASCII = { register, mount, ss, rng, pieces, Renderer, SoftRenderer, makeRenderer, kit: { clamp, cloud, camera, noise, lathe, scene, paint, ramp } };
})();

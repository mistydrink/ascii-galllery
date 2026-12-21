ASCII.register("trench", (opts = {}) => {
  const { ss, rng } = ASCII;
  const live = !!opts.interactive;
  const SX = 4, SY = 8, SN = SX * SY;
  let img = null, ready = false;
  fetch(opts.src || "art/assets/trench.png").then((r) => r.blob()).then((b) => createImageBitmap(b)).then((b) => { img = b; ready = true; key = ""; });

  let key = "", G = null, GG = null, GI = null, grid = null;
  let base, work, fg, bctx, wctx, curCi, curCol, baseCi, baseCol, baseData, prevBox = null;

  const glyphs = (R) => {
    const a = R.atlas, actx = a.getContext("2d", { willReadFrequently: true });
    const d = actx.getImageData(0, 0, a.width, a.height).data;
    const cwp = R.cw * R.dpr, ids = [], vec = [], nrm = [];
    R.chars.forEach((ch, ci) => {
      if (ch === " " || ch === "_") return;
      const v = new Float32Array(SN);
      let n2 = 0;
      for (let gy = 0; gy < SY; gy++) for (let gx = 0; gx < SX; gx++) {
        const x0 = Math.floor(ci * R.gw + 1 + gx * cwp / SX), x1 = Math.max(x0 + 1, Math.floor(ci * R.gw + 1 + (gx + 1) * cwp / SX));
        const y0 = Math.floor(gy * R.gh / SY), y1 = Math.max(y0 + 1, Math.floor((gy + 1) * R.gh / SY));
        let s = 0, c = 0;
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { s += d[(y * a.width + x) * 4 + 3]; c++; }
        v[gy * SX + gx] = s / c / 255; n2 += (s / c / 255) ** 2;
      }
      if (n2 > 0.01) { ids.push(ci); vec.push(v); nrm.push(n2); }
    });
    GI = Int16Array.from(ids); GG = Float32Array.from(nrm);
    G = new Float32Array(ids.length * SN);
    vec.forEach((v, i) => G.set(v, i * SN));
  };

  const match = (data, w, cx, cy, out, o) => {
    const s = match.s || (match.s = new Float32Array(SN));
    let r = 0, g = 0, b = 0, s2 = 0;
    for (let gy = 0; gy < SY; gy++) for (let gx = 0; gx < SX; gx++) {
      const p = ((cy * SY + gy) * w + cx * SX + gx) * 4;
      const R = data[p] / 255, Gc = data[p + 1] / 255, B = data[p + 2] / 255;
      r += R; g += Gc; b += B;
      const l = 0.2126 * R + 0.7152 * Gc + 0.0722 * B;
      const v = Math.max(0, (l - 0.07) / 0.93);
      s[gy * SX + gx] = v; s2 += v * v;
    }
    r /= SN; g /= SN; b /= SN;
    let best = -1, err = s2, bb = 0;
    for (let j = 0; j < GI.length; j++) {
      let dot = 0;
      const off = j * SN;
      for (let k = 0; k < SN; k++) dot += s[k] * G[off + k];
      if (dot <= 0) continue;
      const e = s2 - dot * dot / GG[j];
      if (e < err) { err = e; best = j; bb = dot / GG[j]; }
    }
    const ml = Math.max(0.02, 0.2126 * r + 0.7152 * g + 0.0722 * b), k = Math.min(1.6, bb) / ml / 1.15;
    out.ci[o] = best < 0 ? -1 : GI[best];
    out.col[o * 3] = Math.min(1, r * k); out.col[o * 3 + 1] = Math.min(1, g * k); out.col[o * 3 + 2] = Math.min(1, b * k);
  };

  const prepare = (R) => {
    const ic = Math.min(R.cols, Math.round(R.rows * R.ch / R.cw)), ir = Math.min(R.rows, Math.round(ic * R.cw / R.ch));
    grid = { ic, ir, c0: ((R.cols - ic) / 2) | 0, r0: ((R.rows - ir) / 2) | 0, W: ic * SX, H: ir * SY };
    const mk = () => { const c = document.createElement("canvas"); c.width = grid.W; c.height = grid.H; return c; };
    base = mk(); work = mk(); fg = mk();
    bctx = base.getContext("2d", { willReadFrequently: true });
    wctx = work.getContext("2d", { willReadFrequently: true });
    bctx.imageSmoothingQuality = "high";
    bctx.drawImage(img, 0, 0, grid.W, grid.H);
    const bd = bctx.getImageData(0, 0, grid.W, grid.H);
    baseData = bd.data;
    const fctx = fg.getContext("2d");
    const fd = fctx.createImageData(grid.W, grid.H);
    for (let y = 0; y < grid.H; y++) for (let x = 0; x < grid.W; x++) {
      const p = (y * grid.W + x) * 4, l = (0.2126 * bd.data[p] + 0.7152 * bd.data[p + 1] + 0.0722 * bd.data[p + 2]) / 255;
      if (l < 0.16 && y > grid.H * 0.2 && x > grid.W * 0.62 || l < 0.13 && y > grid.H * 0.72) {
        fd.data[p] = bd.data[p]; fd.data[p + 1] = bd.data[p + 1]; fd.data[p + 2] = bd.data[p + 2]; fd.data[p + 3] = 255;
      }
    }
    fctx.putImageData(fd, 0, 0);
    wctx.drawImage(base, 0, 0);
    const n = grid.ic * grid.ir;
    baseCi = new Int16Array(n); baseCol = new Float32Array(n * 3);
    const o = { ci: baseCi, col: baseCol };
    for (let y = 0; y < grid.ir; y++) for (let x = 0; x < grid.ic; x++) match(bd.data, grid.W, x, y, o, y * grid.ic + x);
    curCi = baseCi.slice(); curCol = baseCol.slice();
    prevBox = null;
  };

  const r = rng(77);
  const shells = [];
  let nextBarrage = live ? 6 : 3.5, scav = null, nextScav = live ? 9 : 2;
  let sfx = null, nextFlare = live ? 2.5 : 6, rumble = 1, ptr = null;
  const flares = [];
  const boom = (sh, t) => {
    const at = Math.max(0, sh.t0 - t), pan = sh.u * 1.6 - 0.8, g = Math.min(1.5, 0.45 + sh.s * 0.7);
    if (at > 0.5) sfx.hit({ wave: "sine", f: 1900, f2: 420, dur: 0.75, attack: 0.35, gain: 0.035 * g, at: at - 1.05 > 0 ? at - 1.05 : 0, pan, wet: 0.5 });
    sfx.hit({ wave: "white", cut: 6500, cut2: 260, dur: 0.32, gain: 0.32 * g, at, pan, wet: 0.5 });
    sfx.hit({ wave: "brown", cut: 700, cut2: 42, dur: 2.6, gain: 1.9 * g, at, pan, wet: 0.6 });
    sfx.hit({ f: 105, f2: 26, dur: 0.9, gain: 0.55 * g, at, pan });
    for (let k = 0; k < 8; k++) sfx.hit({ wave: "white", filter: "bandpass", cut: 1000 + r() * 2600, dur: 0.03, gain: 0.05 * g, at: at + 0.6 + r() * 1.3, pan });
  };
  const barrage = (t) => {
    const k = 4 + ((r() * 4) | 0);
    for (let i = 0; i < k; i++) {
      const v = 0.62 + r() * 0.1;
      shells.push({ t0: t + 1.1 + i * (0.25 + r() * 0.6), u: 0.04 + r() * 0.92, v, s: 0.55 + (v - 0.62) * 4.5, d: r(), w: (r() - 0.3) * 0.03 });
      boom(shells[shells.length - 1], t);
    }
  };

  const shellBox = (sh, t) => {
    const dt = Math.max(0, t - sh.t0), s = sh.s, drift = dt * (0.012 + sh.w);
    return [sh.u - 0.13 * s + Math.min(0, drift), sh.v - 0.36 * s, sh.u + 0.13 * s + Math.max(0, drift) + 0.03 * dt * s, sh.v + 0.04 * s];
  };

  const drawShell = (c, sh, t, W, H) => {
    const dt = t - sh.t0, s = sh.s, gx = sh.u * W, gy = sh.v * H, S = s * W * 1.5;
    if (dt < 0) return 0;
    let flash = 0;
    if (dt < 0.7) {
      const a = Math.pow(1 - dt / 0.7, 1.5), rr = S * (0.05 + dt * 0.1);
      flash = a;
      const g = c.createRadialGradient(gx, gy - S * 0.03, 0, gx, gy - S * 0.03, rr);
      g.addColorStop(0, `rgba(255,248,226,${a})`); g.addColorStop(0.35, `rgba(255,196,110,${a * 0.9})`); g.addColorStop(1, "rgba(255,140,50,0)");
      c.fillStyle = g; c.beginPath(); c.arc(gx, gy - S * 0.03, rr, 0, 7); c.fill();
    }
    {
      const jr = rng(((sh.d * 1e6) | 0) + 9), a = Math.max(0, 1 - Math.max(0, dt - 0.5) / 1.1);
      if (a > 0) {
        c.strokeStyle = `rgba(26,22,19,${0.9 * a})`;
        c.lineCap = "round";
        for (let i = 0; i < 11; i++) {
          const ang = -Math.PI / 2 + (jr() - 0.5) * 1.1, len = S * (0.05 + jr() * 0.12) * (1 - Math.exp(-dt * 7)), w = S * (0.004 + jr() * 0.008);
          const sag = 0.35 * S * Math.max(0, dt - 0.25) ** 2;
          c.lineWidth = w;
          c.beginPath(); c.moveTo(gx, gy);
          c.quadraticCurveTo(gx + Math.cos(ang) * len * 0.6, gy + Math.sin(ang) * len * 0.6, gx + Math.cos(ang) * len, gy + Math.sin(ang) * len + sag);
          c.stroke();
        }
      }
    }
    const pr = rng(((sh.d * 1e6) | 0) + 3);
    for (let i = 0; i < 18; i++) {
      const life = 0.4 + pr() * 2.4, p = dt / life;
      const ang = -Math.PI / 2 + (pr() - 0.5) * 1.3, sp = (0.05 + pr() * 0.09) * S * 4;
      if (p > 1) continue;
      const x = gx + Math.cos(ang) * sp * dt, y = gy + Math.sin(ang) * sp * dt + 0.5 * 0.35 * S * 6 * dt * dt;
      if (y > gy + 2) continue;
      c.fillStyle = `rgba(28,24,21,${1 - p})`;
      c.fillRect(x, y, Math.max(1, S * 0.006), Math.max(1, S * 0.006));
    }
    for (let i = 0; i < 14; i++) {
      const del = pr() * 0.4, life = 3 + pr() * 6, p = (dt - del) / life;
      if (p < 0 || p > 1) continue;
      const rise = (0.06 + pr() * 0.16) * S * (1 - Math.exp(-(dt - del) * 1.1)) * 1.3;
      const x = gx + (pr() - 0.5) * 0.06 * S + ((dt - del) * 0.012 + sh.w * (dt - del)) * W * 0.6, y = gy - rise - pr() * 0.02 * S;
      const rad = S * (0.018 + 0.045 * Math.sqrt(p) + pr() * 0.012);
      const dark = i < 5 && dt < 1.8;
      const a = (1 - p) * (dark ? 0.9 : 0.55);
      const g = c.createRadialGradient(x, y, 0, x, y, rad);
      const col = dark ? "30,26,23" : "72,66,61";
      g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill();
    }
    return flash;
  };

  const drawScav = (c, sc, t, W, H) => {
    const h = H * 0.055, x = sc.u * W, y = sc.v * H, dir = sc.dir;
    const walking = sc.state === "walk", crouch = sc.state === "stoop" ? ss(0, 0.6, sc.st) * (1 - ss(sc.hold - 0.6, sc.hold, sc.st)) : 0;
    const ph = sc.phase, sw = walking ? Math.sin(ph) : 0;
    c.save();
    c.translate(x, y);
    c.scale(dir, 1);
    c.fillStyle = "rgb(20,18,16)"; c.strokeStyle = "rgb(20,18,16)"; c.lineCap = "round";
    const hip = [0, -h * (0.44 - 0.12 * crouch)];
    c.lineWidth = h * 0.09;
    c.beginPath(); c.moveTo(...hip); c.lineTo(sw * h * 0.16 + crouch * h * 0.12, -h * 0.02 * (1 - crouch)); c.lineTo(sw * h * 0.2 + crouch * h * 0.2, 0); c.stroke();
    c.beginPath(); c.moveTo(...hip); c.lineTo(-sw * h * 0.16 - crouch * h * 0.06, -h * 0.03); c.lineTo(-sw * h * 0.2 - crouch * h * 0.05, 0); c.stroke();
    const lean = 0.55 + 0.5 * crouch;
    const sh = [hip[0] + Math.sin(lean) * h * 0.34, hip[1] - Math.cos(lean) * h * 0.34];
    c.lineWidth = h * 0.2;
    c.beginPath(); c.moveTo(...hip); c.lineTo(...sh); c.stroke();
    c.beginPath(); c.moveTo(hip[0] - h * 0.02, hip[1] - h * 0.02); c.lineTo(hip[0] - h * 0.12, hip[1] + h * 0.16); c.lineTo(hip[0] + h * 0.1, hip[1] + h * 0.12); c.fill();
    c.beginPath(); c.arc(hip[0] - h * 0.12, hip[1] - h * 0.2, h * 0.15, 0, 7); c.fill();
    c.beginPath(); c.arc(sh[0] + h * 0.08, sh[1] - h * 0.04, h * 0.085, 0, 7); c.fill();
    c.beginPath(); c.ellipse(sh[0] + h * 0.08, sh[1] - h * 0.09, h * 0.12, h * 0.035, 0, 0, 7); c.fill();
    c.lineWidth = h * 0.07;
    const reach = crouch * (0.5 + 0.2 * Math.sin(t * 6));
    c.beginPath(); c.moveTo(...sh); c.lineTo(sh[0] + h * (0.12 + 0.18 * reach) + sw * h * 0.05, sh[1] + h * (0.18 + 0.2 * reach)); c.stroke();
    c.restore();
    return [sc.u - 0.05, sc.v - 0.07, sc.u + 0.05, sc.v + 0.01];
  };

  const stepScav = (t, dt) => {
    if (!scav) {
      if (t > nextScav) {
        nextScav = t + 10 + r() * 14;
        if (r() < (live ? 0.45 : 0.6)) {
          const dir = r() < 0.5 ? 1 : -1;
          scav = { u: dir > 0 ? -0.04 : 1.04, v: 0.633, dir, state: "walk", st: 0, phase: 0, stops: [0.38 + r() * 0.1, 0.52 + r() * 0.06].filter(() => r() < 0.8), hold: 2.5 + r() * 2 };
        }
      }
      return;
    }
    const sc = scav;
    sc.st += dt;
    if (sc.state === "walk") {
      sc.u += sc.dir * 0.028 * dt; sc.phase += dt * 6.5;
      const near = sc.stops.findIndex((s) => Math.abs(sc.u - (sc.dir > 0 ? s : 1 - s)) < 0.006);
      if (near >= 0) { sc.stops.splice(near, 1); sc.state = "stoop"; sc.st = 0; sc.hold = 2.5 + r() * 2; }
    } else if (sc.st > sc.hold) { sc.state = "walk"; sc.st = 0; }
    sc.v = 0.633 + 0.012 * Math.sin(sc.u * 7);
    if (sc.u < -0.08 || sc.u > 1.08) scav = null;
  };

  let lastT = 0;
  return {
    volume: 0.68,
    render: { fontSize: opts.fontSize || (live ? 6 : 7), ramp: "!\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^`abcdefghijklmnopqrstuvwxyz{|}~", message: " ", typed: "", glitchUntil: 1.8, bloom: 0.32 },
    scale: 1,
    still: 4,
    click(t) {
      if (!ptr || !grid || shells.length > 9) return;
      const u = (ptr.x + 1) / 2 * ptr.cols / grid.ic - grid.c0 / grid.ic, v = (ptr.y + 1) / 2;
      if (u < 0 || u > 1) return;
      const w = Math.max(0.6, Math.min(0.78, v));
      shells.push({ t0: t + 0.75, u, v: w, s: 0.55 + (w - 0.62) * 4.5, d: r(), w: (r() - 0.3) * 0.03 }); boom(shells[shells.length - 1], t);
    },
    frame(R, t, st) {
      if (!ready) return;
      sfx = st.sfx; ptr = { x: st.pointer.x, y: st.pointer.y, cols: R.cols };
      sfx.loop("wind", { wave: "white", filter: "bandpass", cut: 330 + 120 * Math.sin(t * 0.31), q: 2.2, gain: 0.045 + 0.02 * Math.sin(t * 0.47), glide: 0.5 });
      sfx.loop("low", { wave: "brown", cut: 110, gain: 0.4, glide: 0.5 });
      if (t > rumble) { rumble = t + 1.2 + r() * 4.5; const n0 = 1 + ((r() * 4) | 0), pan = r() * 1.6 - 0.8; for (let k = 0; k < n0; k++) sfx.hit({ wave: "brown", cut: 150 + r() * 80, cut2: 50, dur: 1.2 + r(), attack: 0.03, gain: 0.28 + r() * 0.25, at: k * (0.18 + r() * 0.3), pan, wet: 0.9 }); }
      if (t > nextFlare) { nextFlare = t + 13 + r() * 12; flares.push({ t0: t, u: 0.18 + r() * 0.64, dir: r() < 0.5 ? -1 : 1, top: 0.1 + r() * 0.08 }); sfx.hit({ wave: "white", filter: "bandpass", cut: 700, cut2: 2600, q: 2, dur: 1.1, attack: 0.1, gain: 0.05, wet: 0.5 }); sfx.hit({ wave: "white", filter: "bandpass", cut: 1700, dur: 0.12, gain: 0.12, at: 1.25, wet: 0.7 }); }
      const k = `${R.cols}x${R.rows}x${R.cw}x${R.dpr}`;
      if (k !== key) { key = k; glyphs(R); prepare(R); }
      const dt = Math.min(0.1, Math.max(0, t - lastT));
      lastT = t;
      if (t > nextBarrage) { barrage(t); nextBarrage = t + (live ? 16 : 12) + r() * 14; }
      for (let i = shells.length - 1; i >= 0; i--) if (t - shells[i].t0 > 9.5) shells.splice(i, 1);
      stepScav(t, dt);
      const { ic, ir, c0, r0, W, H } = grid;
      let box = null;
      const grow = (b) => { box = box ? [Math.min(box[0], b[0]), Math.min(box[1], b[1]), Math.max(box[2], b[2]), Math.max(box[3], b[3])] : b.slice(); };
      for (const sh of shells) if (t >= sh.t0) grow(shellBox(sh, t));
      let sbox = null;
      if (scav) { sbox = [scav.u - 0.05, scav.v - 0.07, scav.u + 0.05, scav.v + 0.01]; grow(sbox); }
      const cells = (b) => [Math.max(0, Math.floor(b[0] * ic) - 1), Math.max(0, Math.floor(b[1] * ir) - 1), Math.min(ic, Math.ceil(b[2] * ic) + 1), Math.min(ir, Math.ceil(b[3] * ir) + 1)];
      const cb = box ? cells(box) : null;
      if (prevBox) {
        for (let y = prevBox[1]; y < prevBox[3]; y++) for (let x = prevBox[0]; x < prevBox[2]; x++) {
          const i = y * ic + x;
          curCi[i] = baseCi[i]; curCol[i * 3] = baseCol[i * 3]; curCol[i * 3 + 1] = baseCol[i * 3 + 1]; curCol[i * 3 + 2] = baseCol[i * 3 + 2];
        }
      }
      let flash = 0;
      if (cb && cb[2] > cb[0] && cb[3] > cb[1]) {
        const px = cb[0] * SX, py = cb[1] * SY, pw = (cb[2] - cb[0]) * SX, ph = (cb[3] - cb[1]) * SY;
        wctx.save();
        wctx.beginPath(); wctx.rect(px, py, pw, ph); wctx.clip();
        wctx.drawImage(base, 0, 0);
        for (const sh of shells) flash = Math.max(flash, drawShell(wctx, sh, t, W, H) * sh.s);
        if (scav) drawScav(wctx, scav, t, W, H);
        wctx.drawImage(fg, 0, 0);
        wctx.restore();
        const d = wctx.getImageData(px, py, pw, ph).data;
        const o = { ci: curCi, col: curCol };
        const tmp = { ci: new Int16Array(1), col: new Float32Array(3) };
        for (let y = cb[1]; y < cb[3]; y++) for (let x = cb[0]; x < cb[2]; x++) {
          const i = y * ic + x;
          let diff = 0;
          for (let gy = 0; gy < SY && diff < 24; gy++) {
            const p0 = ((y - cb[1]) * SY + gy) * pw * 4 + (x - cb[0]) * SX * 4, q0 = ((y * SY + gy) * W + x * SX) * 4;
            for (let k = 0; k < SX * 4; k += 4) diff += Math.abs(d[p0 + k] - baseData[q0 + k]) + Math.abs(d[p0 + k + 1] - baseData[q0 + k + 1]);
          }
          if (diff < 24) continue;
          match(d, pw, x - cb[0], y - cb[1], tmp, 0);
          o.ci[i] = tmp.ci[0]; o.col[i * 3] = tmp.col[0]; o.col[i * 3 + 1] = tmp.col[1]; o.col[i * 3 + 2] = tmp.col[2];
        }
        prevBox = cb;
      } else prevBox = null;
      for (const sh of shells) { const e = t - sh.t0; if (e >= 0 && e < 1.2) flash = Math.max(flash, Math.exp(-e / 0.18) * sh.s * 0.8); }
      const FL = [];
      for (let k = flares.length - 1; k >= 0; k--) { const f = flares[k], e = t - f.t0; if (e > 12.5) { flares.splice(k, 1); continue; } const up = Math.min(1, e / 1.25), hang = Math.max(0, e - 1.25); FL.push([f.u + f.dir * (0.05 * up + hang * 0.0075) + 0.004 * Math.sin(t * 2), 0.62 - (0.62 - f.top) * (1 - (1 - up) ** 2) + hang * 0.024, e < 1.25 ? 0.12 : ss(0, 0.25, hang) * (1 - ss(9, 11.2, hang)) * (0.86 + 0.14 * Math.sin(t * 23) * Math.sin(t * 7.1)), e, f]); }
      const reveal = live || t > 2.2 ? 1 : ss(0, 1.6, t);
      let shake = 0;
      for (const sh of shells) { const e = t - sh.t0; if (e >= 0 && e < 0.35) shake = Math.max(shake, (1 - e / 0.35) * sh.s); }
      const jx = shake > 0.25 ? Math.round((Math.random() - 0.5) * 2) : 0, jy = shake > 0.4 ? Math.round((Math.random() - 0.5) * 2) : 0;
      for (let y = 0; y < ir; y++) {
        const v = y / ir, sky = 1 - ss(0.55, 0.75, v), band = Math.exp(-(((v - 0.6) / 0.18) ** 2));
        for (let x = 0; x < ic; x++) {
          const i = y * ic + x, ci = curCi[i];
          if (ci < 0) continue;
          const u = x / ic;
          if (reveal < 1 && v > reveal * 1.15 - 0.1 + 0.08 * Math.sin(u * 17)) continue;
          const mist = 1 + 0.08 * band * Math.sin(u * 9 - t * 0.22 + 1.6 * Math.sin(v * 13 + t * 0.13)) + 0.04 * Math.sin(u * 23 + v * 7 - t * 0.5) * band;
          let fr = 0, fg2 = 0;
          for (const f of FL) { const dx = (u - f[0]) * 1.05, dy = v - f[1], d2 = dx * dx + dy * dy, a = f[2] / (1 + d2 * 9); fr += a * (0.1 + 0.5 * ss(0.5, 0.66, v)); fg2 += f[2] * (Math.exp(-d2 * 420) * 0.8 + Math.exp(-d2 * 40) * 0.16); }
          const lit = mist * (1 + flash * (0.14 * sky + 0.04) + fr);
          const yy = y + r0 + jy, xx = x + c0 + jx;
          if (yy < 0 || yy >= R.rows || xx < 0 || xx >= R.cols) continue;
          const j = yy * R.cols + xx;
          R.L[j] = 0.5;
          R.CR[j] = Math.min(1, curCol[i * 3] * lit + flash * 0.05 * sky + fg2);
          R.CG[j] = Math.min(1, curCol[i * 3 + 1] * lit + flash * 0.03 * sky + fg2 * 0.95);
          R.CB[j] = Math.min(1, curCol[i * 3 + 2] * lit + fg2 * 0.82);
          R.force[j] = ci;
        }
      }
      const dotc = R.index.get("*"), co = R.index.get("'");
      for (const f of FL) {
        const X = Math.round(f[0] * ic) + c0, Y = Math.round(f[1] * ir) + r0, set = (x, y, l, ch) => { if (x < 0 || y < 0 || x >= R.cols || y >= R.rows) return; const j = y * R.cols + x; R.L[j] = 1; R.CR[j] = Math.min(1, R.CR[j] + l); R.CG[j] = Math.min(1, R.CG[j] + l * 0.96); R.CB[j] = Math.min(1, R.CB[j] + l * 0.86); R.force[j] = ch; };
        if (f[2] > 0.02) { set(X, Y, 1, dotc); set(X + 1, Y, f[2], dotc); set(X, Y + 1, f[2] * 0.8, dotc); }
        for (let k = 1; k < 16; k++) { const q = Math.sin(k * 1.7 + t * 1.3); set(X - Math.round(f[4].dir * k * 0.7 + q), Y - Math.round(k * (f[3] < 1.25 ? -1.5 : 0.8)), 0.3 * (1 - k / 16) * Math.max(0.2, f[2]), co); }
        if (f[2] > 0.1 && f[3] > 1.25 && r() < 0.5) set(X + Math.round((r() - 0.5) * 6), Y + Math.round(r() * 7), 0.8 * f[2], co);
      }
    },
    reset() { shells.length = 0; flares.length = 0; scav = null; },
  };
});

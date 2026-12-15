ASCII.register("duel", (opts = {}) => {
  const { ss, rng } = ASCII;
  const live = !!opts.interactive;
  const SX = 4, SY = 8, SN = SX * SY, VW = 1.6, GY = 0.86, KH = 0.3, XC = 0.8;
  const SIDE = [[58, 88, 168], [196, 156, 52]];
  const LIGHT = [[120, 150, 220], [236, 200, 100]];

  let key = "", G = null, GG = null, GI = null, grid = null, tf = null;
  let base, work, wctx, baseData, baseCi, baseCol, cheerCi, cheerCol, curCi, curCol, side, phase;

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

  const match = (data, w, cx, cy, ci, col, o) => {
    const s = match.s || (match.s = new Float32Array(SN));
    let r = 0, g = 0, b = 0, s2 = 0;
    for (let gy = 0; gy < SY; gy++) for (let gx = 0; gx < SX; gx++) {
      const p = ((cy * SY + gy) * w + cx * SX + gx) * 4;
      const R = data[p] / 255, Gc = data[p + 1] / 255, B = data[p + 2] / 255;
      r += R; g += Gc; b += B;
      const v = Math.max(0, (0.2126 * R + 0.7152 * Gc + 0.0722 * B - 0.05) / 0.95);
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
    const ml = Math.max(0.02, 0.2126 * r + 0.7152 * g + 0.0722 * b), k = Math.min(1.6, bb) / ml / 1.1;
    ci[o] = best < 0 ? -1 : GI[best];
    col[o * 3] = Math.min(1, r * k); col[o * 3 + 1] = Math.min(1, g * k); col[o * 3 + 2] = Math.min(1, b * k);
  };

  const rgb = (c, m = 1, a = 1) => `rgba(${(c[0] * m) | 0},${(c[1] * m) | 0},${(c[2] * m) | 0},${a})`;

  const soldiers = [];
  const poles = [];
  {
    const r = rng(1312);
    for (let s = 0; s < 2; s++) {
      for (let rank = 0; rank < 5; rank++) {
        const y = 0.6 + rank * 0.045, h = 0.06 + rank * 0.022, gap = h * 0.42;
        const x0 = s ? 1.1 + rank * 0.02 : -0.02, x1 = s ? 1.64 : 0.5 - rank * 0.02;
        for (let x = x0 + r() * gap; x < x1; x += gap * (0.8 + r() * 0.45)) {
          soldiers.push({ s, x, y: y + (r() - 0.5) * 0.008, h: h * (0.9 + r() * 0.2), spear: r() < 0.6, lean: (r() - 0.5) * 0.25, shade: 0.75 + r() * 0.35, rank });
        }
      }
      for (let k = 0; k < 4; k++) {
        const x = s ? 1.14 + k * 0.13 + r() * 0.03 : 0.08 + k * 0.12 + r() * 0.03;
        poles.push({ s, x, y: 0.79, h: 0.15, top: 0.79 - 0.15 * 2.3, ph: r() * 6, len: 0.065 + r() * 0.015 });
      }
    }
    soldiers.sort((a, b) => a.y - b.y);
  }

  const drawSoldier = (c, p, cheer, r) => {
    const { x, h } = p, up = cheer ? h * 0.12 : 0, y = p.y - up;
    const col = SIDE[p.s], dark = 0.32 * p.shade, fog = 1 - p.rank * 0.0;
    c.lineCap = "round";
    c.strokeStyle = rgb([34, 30, 28], p.shade); c.lineWidth = h * 0.11;
    c.beginPath(); c.moveTo(x - h * 0.07, p.y); c.lineTo(x, y - h * 0.42); c.lineTo(x + h * 0.07, p.y); c.stroke();
    c.fillStyle = rgb(col, dark * fog);
    c.beginPath(); c.moveTo(x - h * 0.1, y - h * 0.36); c.lineTo(x + h * 0.1, y - h * 0.36); c.lineTo(x + h * 0.08, y - h * 0.78); c.lineTo(x - h * 0.08, y - h * 0.78); c.fill();
    c.fillStyle = rgb([120, 124, 132], 0.6 * p.shade);
    c.beginPath(); c.arc(x, y - h * 0.88, h * 0.1, 0, 7); c.fill();
    c.fillRect(x - h * 0.13, y - h * 0.9, h * 0.26, h * 0.03);
    c.strokeStyle = rgb([40, 34, 30], p.shade); c.lineWidth = h * 0.06;
    const facing = p.s ? -1 : 1;
    if (cheer) {
      c.beginPath(); c.moveTo(x - h * 0.08, y - h * 0.74); c.lineTo(x - h * 0.2, y - h * 1.15); c.stroke();
      c.beginPath(); c.moveTo(x + h * 0.08, y - h * 0.74); c.lineTo(x + h * 0.2, y - h * 1.15); c.stroke();
      if (p.spear) {
        c.strokeStyle = rgb([92, 80, 66], p.shade); c.lineWidth = h * 0.035;
        c.beginPath(); c.moveTo(x + h * 0.25, y - h * 0.8); c.lineTo(x + h * 0.12, y - h * 2.2); c.stroke();
        c.fillStyle = rgb([170, 174, 182], p.shade); c.beginPath(); c.moveTo(x + h * 0.12, y - h * 2.38); c.lineTo(x + h * 0.15, y - h * 2.18); c.lineTo(x + h * 0.09, y - h * 2.18); c.fill();
      }
    } else {
      c.beginPath(); c.moveTo(x, y - h * 0.74); c.lineTo(x + facing * h * 0.16, y - h * 0.5); c.stroke();
      if (p.spear) {
        c.strokeStyle = rgb([92, 80, 66], p.shade); c.lineWidth = h * 0.035;
        c.beginPath(); c.moveTo(x + facing * h * 0.16, p.y); c.lineTo(x + facing * h * (0.16 + p.lean * 0.3), y - h * 1.75); c.stroke();
        c.fillStyle = rgb([170, 174, 182], p.shade); const tx = x + facing * h * (0.16 + p.lean * 0.3);
        c.beginPath(); c.moveTo(tx, y - h * 1.93); c.lineTo(tx + h * 0.03, y - h * 1.73); c.lineTo(tx - h * 0.03, y - h * 1.73); c.fill();
      }
      if (p.rank >= 3) {
        c.fillStyle = rgb(col, 0.5 * p.shade);
        c.beginPath(); c.ellipse(x + facing * h * 0.12, y - h * 0.55, h * 0.09, h * 0.16, 0, 0, 7); c.fill();
        c.strokeStyle = rgb([140, 140, 146], 0.5 * p.shade); c.lineWidth = h * 0.02; c.stroke();
      }
    }
  };

  const paint = (c, cheer) => {
    const r = rng(4242);
    let g = c.createLinearGradient(0, 0, 0, 0.6);
    g.addColorStop(0, "rgb(18,20,26)"); g.addColorStop(0.6, "rgb(44,48,56)"); g.addColorStop(1, "rgb(70,72,76)");
    c.fillStyle = g; c.fillRect(0, 0, VW, 1);
    for (let i = 0; i < 70; i++) {
      const x = r() * VW, y = r() * 0.42, rx = 0.08 + r() * 0.22, ry = 0.03 + r() * 0.06, lit = r();
      const cg = c.createRadialGradient(x, y - ry * 0.4, 0, x, y, rx);
      const v = 30 + lit * 40;
      cg.addColorStop(0, `rgba(${v},${v + 3},${v + 8},0.55)`); cg.addColorStop(1, `rgba(${v},${v + 3},${v + 8},0)`);
      c.fillStyle = cg; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill();
    }
    c.fillStyle = "rgb(30,32,36)";
    c.beginPath(); c.moveTo(0, 0.6);
    for (let x = 0; x <= VW + 0.01; x += 0.01) c.lineTo(x, 0.56 - 0.03 * Math.sin(x * 4 + 1) - 0.015 * Math.sin(x * 11));
    c.lineTo(VW, 0.6); c.fill();
    c.fillStyle = "rgb(22,24,28)";
    const cx = 0.72, cy = 0.535;
    c.fillRect(cx - 0.06, cy - 0.05, 0.12, 0.05);
    for (const [dx, w, hh] of [[-0.07, 0.025, 0.09], [0.045, 0.025, 0.08], [-0.01, 0.03, 0.12]]) {
      c.fillRect(cx + dx, cy - hh, w, hh);
      for (let k = 0; k < 3; k++) c.fillRect(cx + dx + k * w / 3, cy - hh - 0.008, w / 6, 0.008);
    }
    c.fillStyle = "rgb(170,120,60)"; c.fillRect(cx - 0.002, cy - 0.09, 0.006, 0.01);
    g = c.createLinearGradient(0, 0.56, 0, 1);
    g.addColorStop(0, "rgb(52,46,38)"); g.addColorStop(1, "rgb(36,28,22)");
    c.fillStyle = g; c.fillRect(0, 0.575, VW, 0.43);
    for (let i = 0; i < 2600; i++) {
      const y = 0.58 + Math.pow(r(), 0.8) * 0.42, x = r() * VW, s = 0.002 + (y - 0.58) * 0.02;
      c.fillStyle = r() < 0.5 ? "rgba(74,62,48,0.8)" : "rgba(24,18,14,0.8)";
      c.fillRect(x, y, s * 2, s * 0.6);
    }
    for (let i = 0; i < 18; i++) {
      const y = 0.66 + r() * 0.32, x = r() * VW, w = 0.03 + (y - 0.6) * 0.3 * r(), hh = w * 0.12;
      const pg = c.createLinearGradient(0, y - hh, 0, y + hh);
      pg.addColorStop(0, "rgb(96,100,108)"); pg.addColorStop(1, "rgb(46,48,52)");
      c.fillStyle = pg; c.beginPath(); c.ellipse(x, y, w, hh, 0, 0, 7); c.fill();
    }
    c.strokeStyle = "rgba(20,15,12,0.8)"; c.lineWidth = 0.004;
    for (let k = 0; k < 8; k++) { const x = 0.55 + r() * 0.5; c.beginPath(); c.moveTo(x, 0.62); c.quadraticCurveTo(x + (r() - 0.5) * 0.2, 0.8, x + (r() - 0.5) * 0.4, 1); c.stroke(); }
    const sr = rng(7);
    for (const p of soldiers) drawSoldier(c, p, cheer, sr);
    for (const p of poles) {
      c.strokeStyle = "rgb(70,56,42)"; c.lineWidth = 0.006;
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x, p.top); c.stroke();
      c.fillStyle = "rgb(150,140,110)"; c.beginPath(); c.arc(p.x, p.top - 0.006, 0.006, 0, 7); c.fill();
      drawSoldier(c, { s: p.s, x: p.x - (p.s ? -0.02 : 0.02), y: p.y, h: 0.15, spear: false, lean: 0, shade: 1, rank: 4 }, cheer, sr);
    }
  };

  const prepare = (R) => {
    const ic = R.cols, ir = R.rows, W = ic * SX, H = ir * SY, PW = ic * R.cw, PH = ir * R.ch;
    const k = Math.max(PW / VW, PH), ex = (PW - VW * k) / 2, ey = (PH - k) / 2;
    tf = { k, ex, ey, cw: R.cw, ch: R.ch, sx: k * SX / R.cw, sy: k * SY / R.ch, ox: ex * SX / R.cw, oy: ey * SY / R.ch };
    grid = { ic, ir, W, H };
    const mk = () => { const cv = document.createElement("canvas"); cv.width = W; cv.height = H; return cv; };
    const n = ic * ir;
    const build = (cheer) => {
      const cv = mk(), c = cv.getContext("2d", { willReadFrequently: true });
      c.setTransform(tf.sx, 0, 0, tf.sy, tf.ox, tf.oy);
      paint(c, cheer);
      c.setTransform(1, 0, 0, 1, 0, 0);
      const img = c.getImageData(0, 0, W, H), d = img.data, nr = rng(91);
      for (let p = 0; p < d.length; p += 4) { const z = 0.84 + nr() * 0.32; d[p] = Math.min(255, d[p] * z); d[p + 1] = Math.min(255, d[p + 1] * z); d[p + 2] = Math.min(255, d[p + 2] * z); }
      c.putImageData(img, 0, 0);
      return [cv, d];
    };
    let d;
    [base, d] = build(false);
    baseData = d;
    baseCi = new Int16Array(n); baseCol = new Float32Array(n * 3);
    for (let y = 0; y < ir; y++) for (let x = 0; x < ic; x++) match(d, W, x, y, baseCi, baseCol, y * ic + x);
    const [, cd] = build(true);
    cheerCi = new Int16Array(n); cheerCol = new Float32Array(n * 3);
    side = new Int8Array(n).fill(-1); phase = new Float32Array(ic);
    const pr = rng(5);
    for (let x = 0; x < ic; x += 3) { const p = pr() * 6.28; phase[x] = p; if (x + 1 < ic) phase[x + 1] = p; if (x + 2 < ic) phase[x + 2] = p; }
    for (let y = 0; y < ir; y++) for (let x = 0; x < ic; x++) {
      const [u, v] = toV(x + 0.5, y + 0.5), i = y * ic + x;
      if (v < 0.3 || v > 0.84) continue;
      const s = u < 0.52 ? 0 : u > 1.08 ? 1 : -1;
      if (s < 0) continue;
      side[i] = s;
      match(cd, W, x, y, cheerCi, cheerCol, i);
    }
    work = mk(); wctx = work.getContext("2d", { willReadFrequently: true });
    curCi = new Int16Array(n); curCol = new Float32Array(n * 3);
  };

  const toV = (cx, cy) => [(cx * tf.cw - tf.ex) / tf.k, (cy * tf.ch - tf.ey) / tf.k];
  const toC = (u, v) => [Math.floor((u * tf.k + tf.ex) / tf.cw), Math.floor((v * tf.k + tf.ey) / tf.ch)];

  const P = {
    guard: { a1: 0.5, a2: -1.3, sw: -0.5, sh: 0.25, lean: 0.06, drop: 0 },
    wind: { a1: -2.3, a2: -0.5, sw: -0.5, sh: 0.35, lean: -0.1, drop: 0.02 },
    strike: { a1: 0.6, a2: 0.15, sw: 0.25, sh: 0.1, lean: 0.28, drop: 0.04 },
    block: { a1: 0.6, a2: -1.2, sw: -0.4, sh: 1, lean: -0.06, drop: 0.03 },
    reel: { a1: -0.6, a2: -0.4, sw: -0.6, sh: 0.1, lean: -0.45, drop: 0.02 },
    kneel: { a1: 1.4, a2: 0.2, sw: 0.4, sh: -0.4, lean: 0.4, drop: 0.3 },
    victory: { a1: -1.75, a2: -0.25, sw: -0.12, sh: 0.15, lean: -0.08, drop: 0 },
  };
  const mixP = (a, b, k) => { const o = {}; for (const n in a) o[n] = a[n] + (b[n] - a[n]) * k; return o; };
  const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);

  let duel = null;
  const start = (t) => {
    const r = rng(((Math.random() * 1e9) | 0) + 1);
    const winner = Math.random() < 0.5 ? 0 : 1;
    const moves = [];
    let ts = 1.6;
    const n = 4 + ((r() * 4) | 0);
    let who = r() < 0.5 ? 0 : 1;
    for (let i = 0; i < n; i++) {
      moves.push({ who, ts, w: 0.38 + r() * 0.12, s: 0.13, rc: 0.34 });
      ts += 0.9 + 0.2 + r() * 0.45;
      who = r() < 0.7 ? 1 - who : who;
    }
    const fin = { who: winner, ts, w: 0.55, s: 0.16, rc: 0.4, fatal: true };
    moves.push(fin);
    const hit = ts + fin.w + fin.s;
    duel = { t0: t, winner, loser: 1 - winner, moves, hit, fallen: hit + 2.0, sword: null, fx: [] };
  };

  const knightState = (i, tl) => {
    const d = duel, dir = i ? -1 : 1;
    const xs = XC - dir * 0.32, xe = XC - dir * 0.12;
    const wk = ease(tl / 1.5);
    let x = xs + (xe - xs) * wk, pose = P.guard, walk = tl < 1.5 ? 1 - ss(1.2, 1.5, tl) : 0, fall = 0, holds = true;
    for (const m of d.moves) {
      const t1 = m.ts, t2 = t1 + m.w, t3 = t2 + m.s, t4 = t3 + m.rc;
      if (m.fatal && i === d.loser && tl > t3) continue;
      if (m.who === i) {
        if (tl >= t1 && tl < t4) {
          if (tl < t2) pose = mixP(P.guard, P.wind, ease((tl - t1) / (m.w * 0.8)));
          else if (tl < t3) pose = mixP(P.wind, P.strike, Math.pow((tl - t2) / m.s, 0.7));
          else pose = mixP(P.strike, P.guard, ease((tl - t3) / m.rc));
        }
        x += dir * 0.035 * Math.sin(Math.PI * Math.min(1, Math.max(0, (tl - t1) / (t4 - t1))));
      } else if (!m.fatal) {
        if (tl >= t1 + 0.12 && tl < t4 + 0.1) {
          const k = ease((tl - t1 - 0.12) / 0.25) * (1 - ease((tl - t4 + 0.15) / 0.25));
          pose = mixP(pose, P.block, k);
        }
        x -= dir * 0.03 * ss(t3 - 0.02, t3 + 0.08, tl) * (1 - ss(t4, t4 + 0.6, tl));
      } else if (tl >= t1 && tl < t3) {
        pose = mixP(P.guard, P.block, ease((tl - t3 + 0.12) / 0.2) * 0.5);
      }
    }
    if (i === d.loser && tl > d.hit) {
      const e = tl - d.hit;
      if (e < 0.45) pose = mixP(P.strike.a1 ? P.guard : P.guard, P.reel, ease(e / 0.2));
      else pose = mixP(P.reel, P.kneel, ease((e - 0.45) / 0.55));
      x -= dir * 0.06 * ease(e / 0.5);
      holds = e < 0.55;
      fall = e > 1.3 ? (Math.PI / 2 * 0.96) * Math.pow(Math.min(1, (e - 1.3) / 0.7), 2) : 0;
    }
    if (i === d.winner && tl > d.hit + 0.9) {
      const k = ease((tl - d.hit - 0.9) / 0.5);
      pose = mixP(pose, P.victory, k);
      if (tl > d.fallen) pose = mixP(pose, { ...P.victory, a1: -1.95, lean: -0.15 }, 0.5 + 0.5 * Math.sin((tl - d.fallen) * 5));
    }
    return { x, dir, pose, walk, fall, holds, ph: tl * 7 };
  };

  const geo = (K, h) => {
    const p = K.pose, hipY = -0.52 * h + p.drop * h;
    const H = [0, hipY];
    const S = [H[0] + Math.sin(p.lean) * 0.3 * h, H[1] - Math.cos(p.lean) * 0.3 * h];
    const a1 = p.a1, a2 = a1 + p.a2, as = a2 + p.sw;
    const E = [S[0] + Math.cos(a1) * 0.17 * h, S[1] + Math.sin(a1) * 0.17 * h];
    const Hd = [E[0] + Math.cos(a2) * 0.16 * h, E[1] + Math.sin(a2) * 0.16 * h];
    const T = [Hd[0] + Math.cos(as) * 0.46 * h, Hd[1] + Math.sin(as) * 0.46 * h];
    return { H, S, E, Hd, T, as };
  };

  const local = (K, pt, h) => {
    let [x, y] = pt;
    if (K.fall) {
      const pv = [0, -0.02 * h], c = Math.cos(-K.fall), s = Math.sin(-K.fall);
      const dx = x - pv[0], dy = y - pv[1];
      x = pv[0] + dx * c - dy * s; y = pv[1] + dx * s + dy * c;
    }
    return [K.x + K.dir * x, GY + y];
  };

  const drawKnight = (c, K, i) => {
    const h = KH, p = K.pose, g = geo(K, h), col = SIDE[i], lc = LIGHT[i];
    c.save();
    c.translate(K.x, GY); c.scale(K.dir, 1);
    if (K.fall) { c.translate(0, -0.02 * h); c.rotate(-K.fall); c.translate(0, 0.02 * h); }
    c.lineCap = "round"; c.lineJoin = "round";
    const leg = (F) => {
      const [hx, hy] = g.H, dx = F[0] - hx, dy = F[1] - hy, d = Math.min(Math.hypot(dx, dy), 0.53 * h), a = 0.27 * h;
      const m = [hx + dx / 2, hy + dy / 2], off = Math.sqrt(Math.max(0, a * a - (d / 2) ** 2));
      const nx = -dy / Math.hypot(dx, dy), ny = dx / Math.hypot(dx, dy);
      const Kn = [m[0] - nx * off, m[1] - ny * off];
      c.strokeStyle = "rgb(96,100,110)"; c.lineWidth = 0.07 * h;
      c.beginPath(); c.moveTo(hx, hy); c.lineTo(Kn[0], Kn[1]); c.lineTo(F[0], F[1]); c.stroke();
      c.strokeStyle = "rgb(150,156,168)"; c.lineWidth = 0.02 * h;
      c.beginPath(); c.moveTo(Kn[0] - 0.01 * h, Kn[1] - 0.02 * h); c.lineTo(Kn[0] + 0.02 * h, Kn[1] + 0.01 * h); c.stroke();
      c.fillStyle = "rgb(70,72,78)"; c.beginPath(); c.ellipse(F[0] + 0.03 * h, F[1] - 0.012 * h, 0.05 * h, 0.018 * h, 0, 0, 7); c.fill();
    };
    const sw = Math.sin(K.ph) * K.walk;
    const kneel = p.drop > 0.15;
    const F1 = kneel ? [0.16 * h, 0] : [0.1 * h + sw * 0.08 * h, -Math.max(0, Math.cos(K.ph)) * 0.04 * h * K.walk];
    const F2 = kneel ? [-0.22 * h, -0.01 * h] : [-0.1 * h - sw * 0.08 * h, -Math.max(0, -Math.cos(K.ph)) * 0.04 * h * K.walk];
    leg(F2);
    if (K.holds !== false && p.a1 < -1) drawArm(c, g, h, K, false);
    leg(F1);
    const L = p.lean, perp = [Math.cos(L), Math.sin(L)];
    const top = g.S, bot = g.H, skirt = [bot[0] - Math.sin(L) * -0.12 * h, bot[1] + 0.12 * h];
    c.fillStyle = rgb(col);
    c.beginPath();
    c.moveTo(top[0] - perp[0] * 0.07 * h, top[1] - perp[1] * 0.07 * h);
    c.lineTo(top[0] + perp[0] * 0.075 * h, top[1] + perp[1] * 0.075 * h);
    c.lineTo(skirt[0] + 0.1 * h, skirt[1]);
    c.lineTo(skirt[0] - 0.1 * h, skirt[1]);
    c.closePath(); c.fill();
    c.strokeStyle = rgb(lc); c.lineWidth = 0.012 * h;
    c.beginPath(); c.moveTo((top[0] + bot[0]) / 2, top[1] + 0.03 * h); c.lineTo((top[0] + skirt[0]) / 2, skirt[1] - 0.04 * h); c.stroke();
    c.strokeStyle = "rgb(60,44,30)"; c.lineWidth = 0.022 * h;
    c.beginPath(); c.moveTo(bot[0] - 0.08 * h, bot[1] - 0.02 * h); c.lineTo(bot[0] + 0.08 * h, bot[1] - 0.02 * h); c.stroke();
    c.fillStyle = "rgb(140,146,158)";
    c.beginPath(); c.arc(top[0], top[1] + 0.01 * h, 0.05 * h, 0, 7); c.fill();
    const hd = [top[0] + Math.sin(L) * 0.1 * h, top[1] - Math.cos(L) * 0.1 * h];
    c.save(); c.translate(hd[0], hd[1]); c.rotate(L);
    const hg = c.createLinearGradient(-0.055 * h, 0, 0.055 * h, 0);
    hg.addColorStop(0, "rgb(110,114,124)"); hg.addColorStop(0.6, "rgb(196,202,214)"); hg.addColorStop(1, "rgb(120,124,134)");
    c.fillStyle = hg;
    c.beginPath(); c.moveTo(-0.055 * h, 0.06 * h); c.lineTo(-0.055 * h, -0.04 * h); c.quadraticCurveTo(0, -0.085 * h, 0.06 * h, -0.04 * h); c.lineTo(0.06 * h, 0.06 * h); c.closePath(); c.fill();
    c.fillStyle = "rgb(12,12,14)"; c.fillRect(0.005 * h, -0.012 * h, 0.06 * h, 0.012 * h);
    c.fillStyle = rgb(lc);
    c.beginPath(); c.moveTo(-0.01 * h, -0.07 * h); c.quadraticCurveTo(-0.08 * h, -0.13 * h, -0.13 * h, -0.07 * h - Math.sin(K.ph * 0.5) * 0.01 * h); c.quadraticCurveTo(-0.07 * h, -0.08 * h, -0.01 * h, -0.055 * h); c.fill();
    c.restore();
    if (K.holds !== false && p.a1 >= -1) drawArm(c, g, h, K, false);
    if (K.holds === false) drawArm(c, g, h, K, true);
    const shy = 0.12 - 0.2 * p.sh, shx = 0.09 + 0.07 * Math.max(0, p.sh);
    const sc = [g.S[0] + shx * h, g.S[1] + shy * h];
    c.strokeStyle = "rgb(96,100,110)"; c.lineWidth = 0.05 * h;
    c.beginPath(); c.moveTo(g.S[0], g.S[1] + 0.02 * h); c.lineTo(sc[0] - 0.03 * h, sc[1]); c.stroke();
    c.save(); c.translate(sc[0], sc[1]); c.rotate(-0.15 + L * 0.6 - p.sh * 0.15);
    const w = 0.085 * h, hh = 0.13 * h;
    const shp = () => { c.beginPath(); c.moveTo(-w, -hh * 0.75); c.lineTo(w, -hh * 0.75); c.lineTo(w, hh * 0.05); c.quadraticCurveTo(w * 0.8, hh * 0.7, 0, hh * 1.05); c.quadraticCurveTo(-w * 0.8, hh * 0.7, -w, hh * 0.05); c.closePath(); };
    shp(); c.fillStyle = rgb(col, 1.05); c.fill();
    c.lineWidth = 0.016 * h; c.strokeStyle = "rgb(170,174,184)"; c.stroke();
    c.fillStyle = rgb(lc, 1.1);
    if (i === 0) { c.fillRect(-w * 0.12, -hh * 0.6, w * 0.24, hh * 1.4); c.fillRect(-w * 0.75, -hh * 0.22, w * 1.5, hh * 0.22); }
    else { c.beginPath(); c.moveTo(-w * 0.8, hh * 0.25); c.lineTo(0, -hh * 0.35); c.lineTo(w * 0.8, hh * 0.25); c.lineTo(w * 0.8, hh * 0.48); c.lineTo(0, -hh * 0.1); c.lineTo(-w * 0.8, hh * 0.48); c.fill(); }
    c.restore();
    c.restore();
  };

  const drawArm = (c, g, h, K, limp) => {
    c.strokeStyle = "rgb(110,114,124)"; c.lineWidth = 0.045 * h;
    if (limp) {
      c.beginPath(); c.moveTo(g.S[0], g.S[1]); c.lineTo(g.S[0] + 0.05 * h, g.S[1] + 0.16 * h); c.lineTo(g.S[0] + 0.08 * h, g.S[1] + 0.3 * h); c.stroke();
      return;
    }
    c.beginPath(); c.moveTo(g.S[0], g.S[1]); c.lineTo(g.E[0], g.E[1]); c.lineTo(g.Hd[0], g.Hd[1]); c.stroke();
    swordAt(c, g.Hd, g.as, h);
  };

  const swordAt = (c, Hd, as, h) => {
    const dx = Math.cos(as), dy = Math.sin(as), px = -dy, py = dx;
    c.strokeStyle = "rgb(60,44,30)"; c.lineWidth = 0.022 * h;
    c.beginPath(); c.moveTo(Hd[0] - dx * 0.06 * h, Hd[1] - dy * 0.06 * h); c.lineTo(Hd[0] + dx * 0.03 * h, Hd[1] + dy * 0.03 * h); c.stroke();
    c.strokeStyle = "rgb(150,130,80)"; c.lineWidth = 0.018 * h;
    const q = [Hd[0] + dx * 0.035 * h, Hd[1] + dy * 0.035 * h];
    c.beginPath(); c.moveTo(q[0] - px * 0.06 * h, q[1] - py * 0.06 * h); c.lineTo(q[0] + px * 0.06 * h, q[1] + py * 0.06 * h); c.stroke();
    c.strokeStyle = "rgb(214,220,232)"; c.lineWidth = 0.02 * h;
    c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(Hd[0] + dx * 0.46 * h, Hd[1] + dy * 0.46 * h); c.stroke();
  };

  const r = rng(808);
  const drops = [];
  for (let i = 0; i < 620; i++) drops.push({ u: r() * 1.9 - 0.1, v: r(), sp: 1.6 + r() * 1.2, len: 0.03 + r() * 0.07, a: 0.2 + r() * 0.4 });
  const fx = [];
  let nextBolt = live ? 6 : 4, bolt = null, lastT = 0, spk = 0;
  const cell = { ci: new Int16Array(1), col: new Float32Array(3) };

  const burst = (u, v, n, kind, t) => {
    for (let k = 0; k < n; k++) {
      const a = kind === "spark" ? r() * 6.28 : -Math.PI / 2 + (r() - 0.5) * 2.2, sp = kind === "spark" ? 0.25 + r() * 0.5 : 0.15 + r() * 0.35;
      fx.push({ u, v, vu: Math.cos(a) * sp, vv: Math.sin(a) * sp, t0: t, life: kind === "spark" ? 0.25 + r() * 0.3 : 0.4 + r() * 0.5, kind });
    }
  };

  const redraw = (boxes, draw) => {
    const { ic, ir, W } = grid;
    for (const b of boxes) {
      const [x0, y0] = toC(b[0], b[1]), [x1, y1] = toC(b[2], b[3]);
      const cx0 = Math.max(0, x0 - 1), cy0 = Math.max(0, y0 - 1), cx1 = Math.min(ic, x1 + 2), cy1 = Math.min(ir, y1 + 2);
      if (cx1 <= cx0 || cy1 <= cy0) continue;
      const px = cx0 * SX, py = cy0 * SY, pw = (cx1 - cx0) * SX, ph = (cy1 - cy0) * SY;
      wctx.save();
      wctx.beginPath(); wctx.rect(px, py, pw, ph); wctx.clip();
      wctx.drawImage(base, 0, 0);
      wctx.setTransform(tf.sx, 0, 0, tf.sy, tf.ox, tf.oy);
      draw(wctx);
      wctx.restore();
      const d = wctx.getImageData(px, py, pw, ph).data;
      for (let y = cy0; y < cy1; y++) for (let x = cx0; x < cx1; x++) {
        let diff = 0;
        for (let gy = 0; gy < SY && diff < 20; gy++) {
          const p0 = ((y - cy0) * SY + gy) * pw * 4 + (x - cx0) * SX * 4, q0 = ((y * SY + gy) * W + x * SX) * 4;
          for (let k = 0; k < SX * 4; k += 4) diff += Math.abs(d[p0 + k] - baseData[q0 + k]) + Math.abs(d[p0 + k + 1] - baseData[q0 + k + 1]);
        }
        if (diff < 20) continue;
        match(d, pw, x - cx0, y - cy0, cell.ci, cell.col, 0);
        const i = y * ic + x;
        curCi[i] = cell.ci[0]; curCol[i * 3] = cell.col[0]; curCol[i * 3 + 1] = cell.col[1]; curCol[i * 3 + 2] = cell.col[2];
      }
    }
  };

  const drawFlag = (c, p, t, mood) => {
    const L = p.len, Hh = 0.036, n = 12, amp = 0.012 * mood, sp = 3 + 4 * mood;
    const top = [], bot = [];
    for (let k = 0; k <= n; k++) {
      const s = k / n, x = p.x - s * L, wv = Math.sin(s * 7 - t * sp + p.ph) * amp * s + (1 - mood) * s * s * 0.03;
      top.push([x, p.top + wv]); bot.push([x + s * 0.006 * (1 - mood), p.top + Hh * (1 - (s > 0.75 ? (s - 0.75) * 1.2 : 0)) + wv + s * 0.004]);
    }
    for (let k = 0; k < n; k++) {
      const sl = top[k + 1][1] - top[k][1];
      c.fillStyle = rgb(SIDE[p.s], 0.8 + sl * 30);
      c.beginPath(); c.moveTo(...top[k]); c.lineTo(...top[k + 1]); c.lineTo(...bot[k + 1]); c.lineTo(...bot[k]); c.closePath(); c.fill();
    }
    const m = top[6], mb = bot[6], cy = (m[1] + mb[1]) / 2;
    c.fillStyle = rgb(LIGHT[p.s], 1.05);
    if (p.s === 0) { c.fillRect(m[0] - 0.0025, m[1] + 0.006, 0.005, Hh - 0.012); c.fillRect(m[0] - 0.011, cy - 0.0025, 0.022, 0.005); }
    else { c.beginPath(); c.moveTo(m[0] - 0.014, cy + 0.01); c.lineTo(m[0], cy - 0.01); c.lineTo(m[0] + 0.014, cy + 0.01); c.lineWidth = 0.005; c.strokeStyle = rgb(LIGHT[1]); c.stroke(); }
  };

  return {
    render: { fontSize: opts.fontSize || 7, ramp: "!\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^`abcdefghijklmnopqrstuvwxyz{|}~", message: " ", typed: "", glitchUntil: 1.6, bloom: 0.4 },
    scale: 1,
    still: 9,
    click(t) { start(t); fx.length = 0; },
    reset() { duel = null; fx.length = 0; bolt = null; },
    frame(R, t) {
      const kk = `${R.cols}x${R.rows}x${R.cw}x${R.dpr}`;
      if (kk !== key) { key = kk; glyphs(R); prepare(R); }
      const dt = Math.min(0.1, Math.max(0, t - lastT));
      lastT = t;
      if (!duel) start(t);
      const tl = t - duel.t0;
      if (!live && tl > duel.fallen + 7) { start(t); }
      const { ic, ir } = grid, n = ic * ir;
      curCi.set(baseCi); curCol.set(baseCol);

      const cheer = duel && tl > duel.fallen + 0.1 ? Math.min(1, (tl - duel.fallen - 0.1) / 0.4) : 0;
      if (cheer > 0) {
        const w = duel.winner;
        for (let i = 0; i < n; i++) {
          if (side[i] !== w) continue;
          const x = i % ic;
          if (Math.sin(t * 9 + phase[x]) * cheer > 0.15) { curCi[i] = cheerCi[i]; curCol[i * 3] = cheerCol[i * 3]; curCol[i * 3 + 1] = cheerCol[i * 3 + 1]; curCol[i * 3 + 2] = cheerCol[i * 3 + 2]; }
        }
      }

      const K = [knightState(0, tl), knightState(1, tl)];
      for (const m of duel.moves) {
        const hitT = m.ts + m.w + m.s;
        if (!m.done && tl >= hitT) {
          m.done = true;
          const A = K[m.who], g = geo(A, KH), tip = local(A, [g.Hd[0] + Math.cos(g.as) * 0.38 * KH, g.Hd[1] + Math.sin(g.as) * 0.38 * KH], KH);
          if (tl - hitT < 0.2) burst(tip[0], tip[1], m.fatal ? 26 : 16, "spark", t);
        }
      }
      if (!duel.sword && tl > duel.hit + 0.55) {
        const L = K[duel.loser], g = geo(L, KH);
        duel.sword = { p: local(L, g.Hd, KH), a: g.as * L.dir + (L.dir < 0 ? Math.PI : 0), t0: t, vx: -L.dir * 0.08 };
      }
      if (!duel.thud && tl > duel.fallen) {
        duel.thud = true;
        const L = K[duel.loser];
        burst(L.x - L.dir * 0.2, GY, 30, "mud", t);
      }
      for (const k of K) if (k.walk > 0.3 && Math.cos(k.ph) > 0.97 && r() < 0.5) burst(k.x, GY, 3, "mud", t);

      const boxes = [];
      for (const k of K) {
        const ext = k.fall ? 0.36 : 0.22;
        boxes.push([k.x - ext * 1.2, GY - 0.5, k.x + ext * 1.2, GY + 0.02]);
      }
      if (duel.sword) boxes.push([duel.sword.p[0] - 0.14, GY - 0.2, duel.sword.p[0] + 0.14, GY + 0.02]);
      const drawAll = (c) => {
        if (duel.sword) {
          const s = duel.sword, e = Math.min(1, (t - s.t0) / 0.35);
          const y = s.p[1] + (GY - 0.005 - s.p[1]) * e * e, x = s.p[0] + s.vx * e;
          const a = s.a + (Math.PI * 0.95 - s.a) * e;
          c.save(); c.translate(x, y); swordAt(c, [0, 0], a, KH); c.restore();
          if (e >= 1 && !s.land) { s.land = true; burst(x, GY, 8, "mud", t); }
        }
        const order = duel.loser === 0 ? [0, 1] : [1, 0];
        for (const i of order) drawKnight(c, K[i], i);
      };
      boxes.sort((a, b) => a[0] - b[0]);
      const merged = [];
      for (const b of boxes) {
        const m = merged[merged.length - 1];
        if (m && b[0] <= m[2]) { m[2] = Math.max(m[2], b[2]); m[1] = Math.min(m[1], b[1]); m[3] = Math.max(m[3], b[3]); }
        else merged.push(b.slice());
      }
      redraw(merged, drawAll);

      for (const p of poles) {
        const mood = !duel || tl < duel.fallen ? 0.7 : p.s === duel.winner ? 1 : 0.25;
        redraw([[p.x - p.len - 0.02, p.top - 0.03, p.x + 0.01, p.top + 0.09]], (c) => drawFlag(c, p, t, mood));
      }

      if (t > nextBolt) {
        const path = [];
        let u = 0.2 + r() * 1.2, v = 0;
        while (v < 0.5) { path.push([u, v]); u += (r() - 0.5) * 0.08; v += 0.02 + r() * 0.03; }
        bolt = { t0: t, path, d: 0.18 + r() * 0.2 };
        nextBolt = t + 9 + r() * 14;
      }
      let flash = 0;
      if (bolt) {
        const e = t - bolt.t0;
        flash = Math.exp(-e / 0.08) + 0.6 * (e > bolt.d ? Math.exp(-(e - bolt.d) / 0.12) : 0);
        if (e > 1.5) bolt = null;
      }
      if (flash > 0.01) {
        for (let i = 0; i < n; i++) {
          const y = (i / ic) | 0, v = y / ir, sky = 1 - ss(0.4, 0.6, v);
          const m = 1 + flash * (0.4 + 0.6 * sky), add = flash * (0.04 + 0.12 * sky);
          curCol[i * 3] = curCol[i * 3] * m + add * 0.88; curCol[i * 3 + 1] = curCol[i * 3 + 1] * m + add * 0.92; curCol[i * 3 + 2] = curCol[i * 3 + 2] * m + add;
          if (curCi[i] < 0 && add > 0.05) { curCi[i] = R.index.get("."); }
        }
      }

      const put = (cx, cy, ch, cr, cg, cb, a) => {
        if (cx < 0 || cy < 0 || cx >= ic || cy >= ir) return;
        const i = cy * ic + cx;
        curCol[i * 3] = curCol[i * 3] * (1 - a) + cr * a; curCol[i * 3 + 1] = curCol[i * 3 + 1] * (1 - a) + cg * a; curCol[i * 3 + 2] = curCol[i * 3 + 2] * (1 - a) + cb * a;
        if (a > 0.18) curCi[i] = ch;
      };
      const CH = (s) => R.index.get(s);
      const slash = CH("/"), bs = CH("\\"), pipe = CH("|"), star = CH("*"), plus = CH("+"), dot = CH("."), comma = CH(","), quote = CH("'"), o = CH("o");

      if (bolt && t - bolt.t0 < 0.25 + bolt.d) {
        const on = t - bolt.t0 < 0.12 || (t - bolt.t0 > bolt.d && t - bolt.t0 < bolt.d + 0.12);
        if (on) for (let k = 1; k < bolt.path.length; k++) {
          const [u0, v0] = bolt.path[k - 1], [u1, v1] = bolt.path[k];
          const steps = Math.ceil((v1 - v0) * tf.k / tf.ch) + 1;
          for (let s = 0; s <= steps; s++) {
            const [cx, cy] = toC(u0 + (u1 - u0) * s / steps, v0 + (v1 - v0) * s / steps);
            put(cx, cy, Math.abs(u1 - u0) < 0.01 ? pipe : u1 > u0 ? bs : slash, 0.9, 0.93, 1, 1);
          }
        }
      }

      const stepV = tf.ch / tf.k, tilt = 0.3;
      for (const d of drops) {
        d.v += d.sp * dt; d.u -= d.sp * dt * tilt;
        if (d.v - d.len > 1) { d.v = -r() * 0.2; d.u = r() * 1.9 - 0.1; }
        for (let s = 0; s < d.len; s += stepV) {
          const v = d.v - s, u = d.u + s * tilt;
          if (v < 0 || v > 1) continue;
          const [cx, cy] = toC(u, v);
          const f = 1 - s / d.len;
          put(cx, cy, slash, 0.6, 0.66, 0.74, d.a * f * (1 + flash * 0.5));
        }
      }
      spk += dt * 50;
      while (spk > 1) { spk--; fx.push({ u: r() * VW, v: 0.62 + Math.pow(r(), 0.7) * 0.38, vu: 0, vv: -0.1 - r() * 0.1, t0: t, life: 0.18, kind: "drip" }); }
      for (let i = fx.length - 1; i >= 0; i--) {
        const f = fx[i], e = t - f.t0;
        if (e > f.life) { fx.splice(i, 1); continue; }
        const gr = f.kind === "spark" ? 0.9 : 2.4;
        const u = f.u + f.vu * e, v = f.v + f.vv * e + 0.5 * gr * e * e;
        if (f.kind !== "spark" && v > f.v + 0.01 && e > 0.1) continue;
        const [cx, cy] = toC(u, v), k = 1 - e / f.life;
        if (f.kind === "spark") put(cx, cy, k > 0.6 ? star : k > 0.3 ? plus : dot, 1, 0.86, 0.5, Math.min(1, 0.4 + k));
        else if (f.kind === "mud") put(cx, cy, k > 0.5 ? o : comma, 0.36, 0.28, 0.2, 0.9 * k);
        else put(cx, cy, e < 0.06 ? comma : quote, 0.6, 0.64, 0.7, 0.45 * k);
      }

      const reveal = live || t > 2.2 ? 1 : ss(0, 1.6, t);
      for (let y = 0; y < ir; y++) {
        const v = y / ir;
        for (let x = 0; x < ic; x++) {
          const i = y * ic + x, ci = curCi[i];
          if (ci < 0) continue;
          if (reveal < 1 && v > reveal * 1.15 - 0.1 + 0.08 * Math.sin(x / ic * 17)) continue;
          R.L[i] = 0.5;
          R.CR[i] = Math.min(1, curCol[i * 3]); R.CG[i] = Math.min(1, curCol[i * 3 + 1]); R.CB[i] = Math.min(1, curCol[i * 3 + 2]);
          R.force[i] = ci;
        }
      }
    },
  };
});

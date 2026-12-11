ASCII.register("frost", (opts = {}) => {
  const { ss, rng } = ASCII;
  const q = opts.quality || 1;
  const IRIS = [0.1, 0.45, 1.0], IRIS_HOT = [0.55, 0.9, 1.0], FROST = [0.88, 0.97, 1.0], SCLERA = [0.86, 0.9, 0.96];
  const LID = [0.92, 0.95, 1.0], GLOW = [0.25, 0.65, 1.0], AURA = [0.3, 0.7, 1.0], AURA_TIP = [0.85, 0.95, 1.0], RING = [0.75, 0.92, 1.0];
  const ARMS = 6, TOP_SPIN = 0.55;
  const OPEN = 1.6, WAKE = 2.9, BLINK1 = 4.6, SPIN_UP = 5.1, BLINK2 = 6.9, CLOSE = 8.3, DISSOLVE = 8.75, HOLD = 7.9;
  const IRIS_R = 0.46, PUPIL_R = 0.1, RING_R = 0.3, SOFT = 0.02, HALF = 1.0, SCALE = 1.15, CAM = 5;
  const BRANCHES = [[0.42, 0.34], [0.62, 0.28], [0.8, 0.18]];
  const norm = (v) => { const m = Math.hypot(...v); return v.map((x) => x / m); };
  const LIGHT = norm([-0.5, 0.6, 0.75]), HV = norm([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);
  const shade = (x, y, z, amb, rim, sp) => {
    const nz = Math.abs(z);
    if (z < 0) { x = -x; y = -y; z = -z; }
    return amb + 0.8 * Math.max(0, x * LIGHT[0] + y * LIGHT[1] + z * LIGHT[2]) + rim * (1 - nz) ** 2 + sp * Math.max(0, x * HV[0] + y * HV[1] + z * HV[2]) ** 24;
  };
  const r = rng(7);

  const GXN = Math.round(230 * Math.sqrt(q)), GYN = Math.round(90 * Math.sqrt(q));
  const bx = [], by = [], bz = [], bl = [];
  for (let j = 0; j < GYN; j++) for (let i = 0; i < GXN; i++) {
    const x = -1 + 2 * i / (GXN - 1), y = -0.42 + 1.06 * j / (GYN - 1);
    if (x * x + y * y >= 0.995) continue;
    const z = Math.sqrt(1 - x * x - y * y);
    bx.push(x); by.push(y); bz.push(z); bl.push(shade(x, y, z, 0.35, 0.05, 0.25));
  }
  const NB = bx.length;
  const BX = Float32Array.from(bx), BY = Float32Array.from(by), BZ = Float32Array.from(bz), LB = Float32Array.from(bl);
  const JN = NB + 20000;
  const JX = new Float32Array(JN), JY = new Float32Array(JN), JZ = new Float32Array(JN), PICK = new Float32Array(JN);
  for (let i = 0; i < JN; i++) { JX[i] = r.normal(); JY[i] = r.normal(); JZ[i] = r.normal(); PICK[i] = r(); }

  const lids = (x, b, o) => {
    const u = Math.max(-1, Math.min(1, x / HALF)), w = 1 - u * u;
    const shut = -0.12 * w + 0.03 * u;
    const top = 0.56 * Math.pow(w, 0.7) - 0.06 * u, bot = -0.34 * Math.pow(w, 0.95) + 0.02 * u;
    o[0] = shut + b * (top - shut); o[1] = shut + b * (bot - shut);
  };
  const opened = (t) => {
    let b = ss(OPEN, OPEN + 1.3, t) * (1 - ss(CLOSE, CLOSE + 0.45, t));
    for (const at of [BLINK1, BLINK2]) b *= 1 - ss(at - 0.2, at, t) * (1 - ss(at, at + 0.3, t));
    return b;
  };
  const speed = (t) => {
    const up = ss(SPIN_UP, BLINK2 - 0.3, t) * (1 - ss(BLINK2, BLINK2 + 0.8, t));
    return 0.08 * ss(WAKE, WAKE + 1.5, t) + TOP_SPIN * up + 0.06 * ss(BLINK2, BLINK2 + 0.8, t);
  };
  const TSN = 4001, SPIN = new Float32Array(TSN);
  for (let i = 1; i < TSN; i++) { const a = (i - 1) * 10 / 4000, b = i * 10 / 4000; SPIN[i] = SPIN[i - 1] + (speed(a) + speed(b)) / 2 * (b - a); }
  const spinAt = (t) => { const f = Math.max(0, Math.min(4000, t / 10 * 4000)), i = Math.min(3999, f | 0), k = f - i; return SPIN[i] * (1 - k) + SPIN[i + 1] * k; };

  const seg = (px, py, x0, y0, x1, y1) => {
    const dx = x1 - x0, dy = y1 - y0;
    const tt = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / Math.max(dx * dx + dy * dy, 1e-9)));
    return Math.hypot(px - x0 - tt * dx, py - y0 - tt * dy);
  };
  const arms = [];
  const prepCrystal = (spin, grown, burst) => {
    arms.length = 0;
    const reach = RING_R + 0.06 + 0.1 * burst;
    for (let k = 0; k < ARMS; k++) {
      const g = grown[k];
      if (g <= 0) continue;
      const a = spin + 2 * Math.PI * k / ARMS, ca = Math.cos(a), sa = Math.sin(a);
      const r0 = PUPIL_R + 0.02, r1 = r0 + (reach - PUPIL_R) * g;
      const segs = [[r0 * ca, r0 * sa, r1 * ca, r1 * sa]];
      for (const [f, len] of BRANCHES) {
        if (g < f) continue;
        const bl2 = len * (reach - PUPIL_R) * Math.min(1, (g - f) / 0.25);
        const bx0 = (r0 + (reach - PUPIL_R) * f) * ca, by0 = (r0 + (reach - PUPIL_R) * f) * sa;
        for (const side of [-1, 1]) { const b = a + side * Math.PI / 3; segs.push([bx0, by0, bx0 + bl2 * Math.cos(b), by0 + bl2 * Math.sin(b)]); }
      }
      arms.push(segs);
    }
    return 0.016 + 0.006 * burst;
  };
  const crystal = (px, py, w, hexk) => {
    let lit = 0;
    for (const segs of arms) {
      let d = 1e9;
      for (const s of segs) d = Math.min(d, seg(px, py, s[0], s[1], s[2], s[3]));
      lit = Math.max(lit, Math.max(0, Math.min(1, (w - d) / SOFT + 0.5)));
    }
    const hx = Math.max(0, Math.min(1, (0.01 - Math.abs(Math.hypot(px, py) - (PUPIL_R + 0.03))) / SOFT + 0.5)) * hexk;
    return Math.max(lit, hx);
  };

  const LSN = 500, LWN = 7;
  const FLICKS = [[0.78, 0.3, 0.4], [0.9, 0.26, 0.15], [0.97, 0.18, -0.05]];
  const LCAP = LSN * LWN * 3 + 80 * 3 * FLICKS.length;
  const GRN = 24, GAN = 240;
  const cap = Math.max(NB, LCAP, GRN * GAN) + 10;
  const X = new Float32Array(cap), Y = new Float32Array(cap), Z = new Float32Array(cap), Lm = new Float32Array(cap), C = new Float32Array(cap * 3), F = new Uint8Array(cap);
  const lo = [0, 0];

  let aura = null;
  const buildAura = (R) => {
    const k = CAM / (CAM - 0.95) * Math.min(R.w, R.h) * 0.35 * SCALE;
    const ax = [], ay = [];
    for (let rr = 0; rr < R.rows; rr++) for (let c = 0; c < R.cols; c++) {
      const x = (R.ox + (c + 0.5) * R.cw - R.w / 2) / k, y = (R.h / 2 - (R.oy + (rr + 0.5) * R.ch)) / k;
      if (Math.abs(x) < 1.9 && y > -1.0 && y < 1.6) { ax.push(x); ay.push(y); }
    }
    const n = ax.length;
    aura = { key: `${R.cols}x${R.rows}x${R.w}`, n, X: Float32Array.from(ax), Y: Float32Array.from(ay), Z: new Float32Array(n).fill(0.95), L: new Float32Array(n), C: new Float32Array(n * 3), ANG: new Float32Array(n), UP: new Float32Array(n), DY: new Float32Array(n) };
    for (let i = 0; i < n; i++) {
      const dx = ax[i], dy = ay[i] - 0.07;
      aura.DY[i] = dy; aura.ANG[i] = Math.atan2(dy, dx); aura.UP[i] = Math.max(0, Math.min(1, dy / (Math.hypot(dx, dy) + 1e-6)));
    }
  };

  const BURST = BLINK2 + 0.12, LOCK = WAKE + 0.25 * (ARMS - 1) + 0.6;
  const strength = (t) => {
    let s = 0.3 * ss(WAKE, LOCK, t) + 0.5 * ss(SPIN_UP, BLINK2 - 0.3, t);
    s += 0.6 * Math.exp(-Math.max(0, t - BURST) / 0.7) * ss(BURST - 0.1, BURST + 0.15, t);
    return s * (1 - ss(CLOSE - 0.1, CLOSE + 0.4, t));
  };

  const gaze = { x: 0, y: 0 };
  const blowAt = (x, idx, t) => Math.max(0, t - DISSOLVE - 0.25 * (x + 1.1) - 0.2 * PICK[idx]);

  return {
    render: { fontSize: opts.fontSize || 10, ramp: " .:-~+*oxO#@", message: "stay frozen ", typed: "freeze()", glitchUntil: 0 },
    scale: SCALE,
    still: 6.2,
    frame(R, tr, st) {
      if (tr < 1.1) return;
      const t = Math.min(tr, HOLD), after = tr - HOLD;
      let b = opened(t);
      if (after > 0) { const k = (after + 4.5) % 6.5; b *= 1 - ss(0, 0.12, k) * (1 - ss(0.12, 0.32, k)); }
      const out = ss(1.1, 1.7, t), wake = ss(WAKE, WAKE + 1.0, t), burst = ss(BLINK2 - 0.08, BLINK2 + 0.06, t);
      const spin = -(spinAt(t) + Math.max(0, after) * speed(HOLD)) * 2 * Math.PI;
      const grown = []; for (let k = 0; k < ARMS; k++) grown.push(ss(WAKE + 0.25 * k, WAKE + 0.25 * k + 0.9, t));
      const kick = Math.exp(-Math.max(0, t - BURST) / 0.3) * ss(BURST - 0.05, BURST + 0.05, t);
      let lookX = 0.1 * Math.sin(tr * 0.6) - 0.16 * ss(5.4, 5.7, t) * (1 - ss(6.2, 6.6, t)), lookY = 0.04 * Math.sin(tr * 0.8);
      const p = st && st.pointer;
      const tx = p && p.on ? Math.max(-1, Math.min(1, p.x)) * 0.42 : lookX, ty = p && p.on ? Math.max(-1, Math.min(1, p.y)) * 0.24 : lookY;
      const hk = ss(0, 1.2, after);
      gaze.x += (tx - gaze.x) * 0.18; gaze.y += (ty - gaze.y) * 0.18;
      lookX = lookX * (1 - hk) + gaze.x * hk; lookY = lookY * (1 - hk) + gaze.y * hk;
      const c1 = Math.cos(lookX), s1 = Math.sin(lookX), c2 = Math.cos(lookY), s2 = Math.sin(lookY);
      const Ry = [[c1, 0, s1], [0, 1, 0], [-s1, 0, c1]], Rx = [[1, 0, 0], [0, c2, -s2], [0, s2, c2]];
      const turn = [0, 1, 2].map((i) => [0, 1, 2].map((j) => Rx[i][0] * Ry[0][j] + Rx[i][1] * Ry[1][j] + Rx[i][2] * Ry[2][j]));
      const w = prepCrystal(spin, grown, burst), hexk = Math.min(1, grown.reduce((a, b2) => a + b2, 0) / 2);
      const blurStep = speed(t) * 2 * Math.PI / 30;
      const pulse = 1 + 0.1 * Math.sin(tr * 2.0) * wake;
      let n = 0;
      for (let i = 0; i < NB; i++) {
        const x = BX[i], y = BY[i], z = BZ[i];
        lids(x, b, lo);
        if (!(y < lo[0] && y > lo[1] && Math.abs(x) < HALF)) continue;
        const top = lo[0];
        const lx = x * turn[0][0] + y * turn[1][0] + z * turn[2][0];
        const ly = x * turn[0][1] + y * turn[1][1] + z * turn[2][1];
        const lz = x * turn[0][2] + y * turn[1][2] + z * turn[2][2];
        const rho = Math.hypot(lx, ly), ph = Math.atan2(ly, lx);
        const iris = rho < IRIS_R && lz > 0;
        const pupil = Math.max(0, Math.min(1, (PUPIL_R * (1.3 - 0.35 * wake - 0.3 * kick) - rho) / SOFT + 0.5));
        let frost = 0;
        if (iris && arms.length) {
          for (let k = 0; k < 3; k++) {
            const a = blurStep * k / 4, ca = Math.cos(-a), sa = Math.sin(-a);
            frost += crystal(lx * ca - ly * sa, lx * sa + ly * ca, w, hexk);
          }
          frost /= 3;
        }
        const hot = ss(PUPIL_R + 0.14, PUPIL_R, rho);
        let cr, cg, cb;
        if (iris) { cr = IRIS[0] + hot * (IRIS_HOT[0] - IRIS[0]); cg = IRIS[1] + hot * (IRIS_HOT[1] - IRIS[1]); cb = IRIS[2] + hot * (IRIS_HOT[2] - IRIS[2]); }
        else { cr = SCLERA[0]; cg = SCLERA[1]; cb = SCLERA[2]; }
        cr = cr * (1 - frost) + FROST[0] * frost; cg = cg * (1 - frost) + FROST[1] * frost; cb = cb * (1 - frost) + FROST[2] * frost;
        let lum = LB[i];
        if (iris) {
          const fib = 0.82 + 0.18 * Math.cos(ph * 30 + 2 * Math.sin(ph * 6 + rho * 9)) ** 2;
          lum = lum * fib * (0.7 - 0.4 * ss(IRIS_R - 0.07, IRIS_R, rho)) * pulse;
        } else lum = lum * 0.42 * (1 - 0.5 * ss(0.5, 1.0, rho));
        lum = Math.min(lum, 0.72);
        lum = Math.max(lum, frost * (0.62 + 0.3 * burst));
        lum *= 1 - pupil;
        lum *= 0.35 + 0.65 * ss(0, 0.16, top - y);
        const tau = blowAt(x, i, t);
        let px = x, py = y, pz = z;
        if (tau > 0) {
          const e = Math.pow(tau, 1.5);
          px += (0.35 * JX[i] + 0.6) * e; py += (0.35 * JY[i] + 0.15) * e; pz += (0.35 * JZ[i] + 0.2) * e;
          if (PICK[i] >= 0.25) continue;
          lum *= Math.max(0, 1 - tau);
        }
        X[n] = px; Y[n] = py; Z[n] = pz; Lm[n] = lum * out; F[n] = tau > 0 ? 1 : 0;
        C[n * 3] = cr; C[n * 3 + 1] = cg; C[n * 3 + 2] = cb; n++;
      }
      R.points(n, X, Y, Z, C, Lm, { letters: F });

      n = 0;
      const pushLid = (x, y, z, l, idx) => {
        const tau = blowAt(x, idx, t);
        if (tau > 0) {
          const e = Math.pow(tau, 1.5);
          x += (0.35 * JX[idx] + 0.6) * e; y += (0.35 * JY[idx] + 0.15) * e; z += (0.35 * JZ[idx] + 0.2) * e;
          if (PICK[idx] >= 0.25) return;
          l *= Math.max(0, 1 - tau);
        }
        X[n] = x; Y[n] = y; Z[n] = z; Lm[n] = l * out; F[n] = tau > 0 ? 1 : 0; n++;
      };
      let idx = NB;
      const lsAt = (i) => -HALF - 0.04 + (2 * HALF + 0.08) * i / (LSN - 1);
      const taper = (s) => Math.pow(Math.max(0, 1 - (s / (HALF + 0.04)) ** 2), 0.5);
      for (let i = 0; i < LSN; i++) { const s = lsAt(i), tp = taper(s); lids(s, b, lo); for (let j = 0; j < LWN; j++) { const lw = -1 + 2 * j / (LWN - 1); pushLid(s, lo[0] + lw * 0.02 * tp + 0.02, 1.15, 0.4 + 0.3 * tp, idx++); } }
      for (let i = 0; i < LSN; i++) { const s = lsAt(i), tp = taper(s); lids(s, b, lo); for (let j = 0; j < LWN; j++) { const lw = -1 + 2 * j / (LWN - 1); pushLid(s, lo[1] - lw * 0.012 * tp - 0.01, 1.15, 0.15 + 0.15 * tp, idx++); } }
      for (let i = 0; i < LSN; i++) {
        const s = lsAt(i), tp = taper(s), cl = Math.max(0, Math.min(1, 1 - (s / HALF) ** 2));
        for (let j = 0; j < LWN; j++) { const lw = -1 + 2 * j / (LWN - 1); pushLid(s * 0.92, 0.12 + 0.56 * Math.pow(cl, 0.6) - 0.06 * s + lw * 0.006 + 0.08 * b, 1.1, 0.18 * tp * (0.3 + 0.7 * b), idx++); }
      }
      for (const [x0, len, bend] of FLICKS) {
        lids(x0, b, lo);
        const y0 = lo[0];
        for (let i = 0; i < 80; i++) {
          const fs = i / 79;
          for (let j = 0; j < 3; j++) {
            const lw = -1 + 2 * j / (LWN - 1);
            pushLid(x0 + fs * len * (0.9 - 0.3 * b), y0 + 0.02 + fs * len * (bend * b + 0.15) - 0.05 * fs * fs + lw * 0.008 * (1 - fs), 1.15, 0.7 * Math.pow(1 - fs, 0.7), idx++);
          }
        }
      }
      R.points(n, X, Y, Z, LID, Lm, { letters: F });

      let flare = wake * b * (0.35 + 0.9 * ss(SPIN_UP, BLINK2 - 0.3, t) * (1 - ss(BLINK2, BLINK2 + 1.0, t)));
      flare *= 1 - ss(DISSOLVE - 0.4, DISSOLVE, t);
      if (flare > 0) {
        n = 0;
        for (let i = 0; i < GRN; i++) {
          const gr = IRIS_R - 0.02 + 0.24 * i / (GRN - 1), gw = flare * 0.03 * Math.exp(-(((gr - IRIS_R) / 0.08) ** 2));
          for (let j = 0; j < GAN; j++) {
            const a = 2 * Math.PI * j / (GAN - 1), gx = gr * Math.cos(a) + 0.9 * lookX, gy = gr * Math.sin(a);
            lids(gx, b, lo);
            if (!(gy < lo[0] && gy > lo[1])) continue;
            X[n] = gx; Y[n] = gy; Z[n] = 1; Lm[n] = gw; n++;
          }
        }
        R.points(n, X, Y, Z, GLOW, Lm, { glow: true });
      }

      if (!aura || aura.key !== `${R.cols}x${R.rows}x${R.w}`) buildAura(R);
      const k = strength(t);
      const rings = [[LOCK, 0.45], [BURST, 1.0]].map(([at, sz]) => [t - at, sz]).filter(([dt]) => dt >= 0 && dt < 1.3);
      if (k > 0.01 || rings.length) {
        const A = aura, ry = 0.2 + 0.38 * b;
        for (let i = 0; i < A.n; i++) {
          const dx = A.X[i], dy = A.DY[i], ang = A.ANG[i], up = A.UP[i];
          const rr = Math.hypot(dx / 1.05, dy / ry), hyp = Math.hypot(dx, dy);
          const d = Math.max(0, rr - 1) * hyp / Math.max(rr, 1e-6);
          const shards = Math.pow(0.5 + 0.5 * Math.cos(ang * 6 + 0.4 * Math.sin(tr * 0.5)), 6);
          const mist = 0.6 + 0.4 * Math.sin(ang * 13 - tr * 0.8 + 2 * Math.sin(d * 7 + tr * 0.4));
          const reach = 0.08 + (0.14 + 0.55 * k) * (0.35 + 0.65 * shards) * mist;
          const drift = 0.7 + 0.3 * Math.sin(d * 16 - tr * 2.2 + 2 * Math.sin(ang * 5));
          let lum = k * 1.1 * Math.exp(-d / reach) * drift * (rr > 1 ? 1 : 0) * (0.55 + 0.45 * shards);
          const m = Math.max(0, Math.min(1, d / Math.max(1.4 * reach, 1e-3)));
          let cr = AURA[0] * (1 - m) + AURA_TIP[0] * m, cg = AURA[1] * (1 - m) + AURA_TIP[1] * m, cb = AURA[2] * (1 - m) + AURA_TIP[2] * m;
          for (const [dt, sz] of rings) {
            const rad = 0.5 + 2.4 * sz * Math.pow(dt, 0.7);
            const ring = 0.7 * sz * Math.exp(-dt / 0.4) * Math.exp(-(((Math.hypot(dx, dy / 0.75) - rad) / 0.05) ** 2));
            const tot = Math.max(lum + ring, 1e-6);
            cr = (cr * lum + RING[0] * ring) / tot; cg = (cg * lum + RING[1] * ring) / tot; cb = (cb * lum + RING[2] * ring) / tot;
            lum += ring;
          }
          lids(A.X[i], b, lo);
          if (A.Y[i] < lo[0] + 0.05 && A.Y[i] > lo[1] - 0.03 && Math.abs(A.X[i]) < 1.02) lum = 0;
          A.L[i] = lum; A.C[i * 3] = cr; A.C[i * 3 + 1] = cg; A.C[i * 3 + 2] = cb;
        }
        R.points(A.n, A.X, A.Y, A.Z, A.C, A.L, { glow: true });
      }
    },
  };
});

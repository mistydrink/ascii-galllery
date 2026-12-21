ASCII.register("rose", (opts = {}) => {
  const { ss, rng, kit: { cloud } } = ASCII;
  const q = opts.quality || 1;
  const live = !!opts.interactive;
  const ELEV = 50 * Math.PI / 180, LIFT = -0.17, BLOW = 7.6;
  const LAYERS = [
    [7, 1.0, 0.4, 84, 2.0, 5.0, 0.85, 0.0, 1.0],
    [6, 0.86, 0.38, 66, 2.3, 5.3, 0.65, Math.PI / 7, 0.97],
    [6, 0.72, 0.36, 48, 2.6, 5.6, 0.45, 0.25, 0.93],
    [5, 0.58, 0.34, 32, 2.9, 5.9, 0.28, 0.8, 0.9],
    [5, 0.46, 0.32, 19, 3.1, 6.1, 0.12, 1.3, 0.86],
    [4, 0.34, 0.3, 9, 3.3, 6.3, 0.02, 0.4, 0.82],
    [3, 0.24, 0.28, 3, 3.5, 6.5, 0.0, 1.9, 0.78],
  ];
  const r = rng(23);
  const U = Math.round((live ? 78 : 60) * Math.sqrt(q)), V = Math.round((live ? 54 : 41) * Math.sqrt(q));
  const pet = [];
  LAYERS.forEach(([n, L, W, op, t0, t1, curl, az, tint], li) => {
    for (let k = 0; k < n; k++) {
      pet.push({
        th: az + 2 * Math.PI * k / n + (r() * 2 - 1) * 0.1, L: L * (0.94 + r() * 0.12), W, open: op * Math.PI / 180,
        t0: t0 + (r() * 2 - 1) * 0.1, t1, curl, tint: tint * (0.85 + r() * 0.23), li, jitter: r() * 0.35,
      });
    }
  });
  const P = pet.length, NP = P * U * V;
  const JX = new Float32Array(NP), JY = new Float32Array(NP), JZ = new Float32Array(NP), PID = new Int32Array(NP);
  for (let i = 0; i < NP; i++) { JX[i] = r.normal() * 0.6; JY[i] = r.normal() * 0.6; JZ[i] = r.normal() * 0.9; PID[i] = (r() * 10000) | 0; }
  const STOPS = [[0.4, 0.01, 0.05], [0.8, 0.03, 0.1], [0.98, 0.1, 0.16], [1.0, 0.34, 0.36]];
  const UCOL = new Float32Array(U * 3), AOU = new Float32Array(U), AOV = new Float32Array(V);
  for (let u = 0; u < U; u++) {
    const c = u / (U - 1) * 3, i = Math.min(2, c | 0), f = c - i;
    for (let k = 0; k < 3; k++) UCOL[u * 3 + k] = STOPS[i][k] * (1 - f) + STOPS[i + 1][k] * f;
    AOU[u] = 0.22 + 0.78 * Math.pow(u / (U - 1), 0.9);
  }
  for (let v = 0; v < V; v++) AOV[v] = 1 - 0.35 * Math.pow(Math.abs(-1 + 2 * v / (V - 1)), 3);
  const cd = [0, -Math.cos(ELEV), Math.sin(ELEV)], cu = [0, Math.sin(ELEV), Math.cos(ELEV)];
  let ln = [-0.45, -0.75, 0.9];
  const lm = Math.hypot(...ln); ln = ln.map((x) => x / lm);
  let hf = [ln[0] + cd[0], ln[1] + cd[1], ln[2] + cd[2]];
  const hm = Math.hypot(...hf); hf = hf.map((x) => x / hm);
  const WIND = [1.7, 0, 0.75];

  const PX = new Float32Array(U * V), PY = new Float32Array(U * V), PZ = new Float32Array(U * V);
  const rho = new Float32Array(U), zc = new Float32Array(U), phi = new Float32Array(U), wv = new Float32Array(U);
  const X = new Float32Array(NP), Y = new Float32Array(NP), Z = new Float32Array(NP), Lm = new Float32Array(NP), C = new Float32Array(NP * 3), F = new Uint8Array(NP);

  const s0 = { bloomAt: null, blowAt: null, growAt: 0.9 };
  const bits = cloud(90000, 0.6), air = cloud(6000);
  const LEAVES = [[0.35, 1.25, 0.34, 0.2], [1.55, 1.05, 0.3, 0.32], [2.75, 1.3, 0.36, 0.14], [3.95, 1.1, 0.31, 0.3], [5.2, 1.22, 0.34, 0.2]];
  const loose = Array.from({ length: 9 }, () => [r() * 6 - 3, r() * 3.4 - 1.7, r() * 6.28, 0.6 + r() * 0.7, r() * 6.28]);
  const motes = Array.from({ length: 150 }, () => [r() * 6 - 3, r() * 3.4 - 1.7, r()]);
  const dew = Array.from({ length: 34 }, () => [(r() * 17) | 0, 0.45 + r() * 0.45, r() * 1.5 - 0.75, 0.014 + r() * 0.016]);
  let sfx = null, tw = 0;
  let st = { ...s0 };

  const timing = (t, p) => {
    if (!live) return { prog: ss(p.t0, p.t1, t), delay: BLOW + 0.2 * p.li + p.jitter, scale: ss(0.9, 2.6, t) };
    const prog = st.bloomAt === null ? 0.04 + 0.02 * Math.sin(t * 1.3 + p.th) : ss(st.bloomAt + p.t0 - 2.3, st.bloomAt + p.t1 - 2.6, t);
    const delay = st.blowAt === null ? Infinity : st.blowAt + 0.2 * p.li + p.jitter;
    return { prog, delay, scale: ss(st.growAt, st.growAt + 1.7, t) };
  };

  return {
    volume: 2.4,
    render: { fontSize: opts.fontSize || 7, ramp: " .,:;-=+*xo%#&@", bloom: 0.6, message: " ", typed: "rose()", glitchUntil: live ? 3.2 : 5.5 },
    scale: 1,
    still: 6.5,
    loop: live ? null : 10,
    reset() { st = { ...s0 }; },
    click(t) {
      if (st.blowAt !== null) return;
      if (st.bloomAt === null) { if (t > st.growAt + 1.2) { st.bloomAt = t; [261.6, 329.6, 392, 493.9, 587.3, 784].forEach((f, i) => { sfx?.hit({ f, dur: 3.4, attack: 0.35, gain: 0.055, at: i * 0.42, pan: i * 0.22 - 0.55, wet: 0.9 }); sfx?.hit({ f: f * 2, dur: 2, attack: 0.2, gain: 0.014, at: i * 0.42 + 0.05, wet: 1 }); }); for (let i = 0; i < 16; i++) sfx?.hit({ wave: "white", filter: "bandpass", cut: 1800 + r() * 2200, q: 0.8, dur: 0.12 + r() * 0.12, attack: 0.05, gain: 0.018, at: r() * 3.4, pan: r() - 0.5 }); } return; }
      if (t > st.bloomAt + 3.2) { st.blowAt = t; sfx?.hit({ wave: "white", filter: "bandpass", cut: 320, cut2: 1500, q: 0.9, dur: 2.6, attack: 0.7, gain: 0.3, pan: 0.2, wet: 0.4 }); for (let i = 0; i < 30; i++) sfx?.hit({ wave: "white", filter: "highpass", cut: 3000 + r() * 3000, dur: 0.05, gain: 0.03, at: 0.2 + r() * 1.8, pan: r() * 1.5 - 0.4 }); }
    },
    frame(R, t, sp) {
      sfx = sp.sfx;
      sfx.loop("air", { wave: "white", filter: "bandpass", cut: 700 + 160 * Math.sin(t * 0.4), q: 1.2, gain: 0.012, glide: 0.5 });
      if (live && t > tw) { tw = t + 1.6 + r() * 4; const f = 2600 + r() * 1700, n0 = 2 + ((r() * 3) | 0), pan = r() * 1.6 - 0.8; for (let i = 0; i < n0; i++) sfx.hit({ f: f * (1 + 0.08 * i), f2: f * (0.8 + 0.3 * r()), dur: 0.07, gain: 0.011, at: i * 0.12, pan, wet: 0.8 }); }
      if (live && st.blowAt !== null && t > st.blowAt + 3.4) st = { bloomAt: null, blowAt: null, growAt: t };
      const yaw = 0.4 + 0.3 * t, cy = Math.cos(yaw), sy = Math.sin(yaw);
      const du = 1 / (U - 1);
      let n = 0, anyScale = 0;
      for (let pi = 0; pi < P; pi++) {
        const p = pet[pi];
        const { prog, delay, scale } = timing(t, p);
        const s = scale * 1.12 * (1 + 0.02 * Math.sin(2 * Math.PI * (t - 6) / 2.4) * (live ? (st.bloomAt === null ? 0 : ss(st.bloomAt + 4, st.bloomAt + 4.8, t)) : ss(6, 6.8, t)));
        if (s <= 0) continue;
        anyScale = 1;
        const tau = Math.max(0, t - delay);
        if (tau > 1.6) continue;
        const brk = Math.max(0, tau - 0.3), fade = Math.max(0, 1 - tau / 1.5);
        const alpha = 4 * Math.PI / 180 + (p.open - 4 * Math.PI / 180) * prog;
        let rr = 0, zz = 0;
        for (let u = 0; u < U; u++) {
          const uu = u * du;
          const ph = alpha * (0.25 + 0.75 * uu) + p.curl * prog * uu * uu;
          rr += Math.sin(ph) * du * p.L; zz += Math.cos(ph) * du * p.L;
          rho[u] = rr; zc[u] = zz; phi[u] = ph;
          wv[u] = p.W * Math.pow(Math.sin(Math.PI * Math.pow(uu, 1.3)), 0.6);
        }
        const ct = Math.cos(p.th), stt = Math.sin(p.th);
        for (let u = 0; u < U; u++) {
          const cph = Math.cos(phi[u]), sph = Math.sin(phi[u]);
          for (let v = 0; v < V; v++) {
            const vv = -1 + 2 * v / (V - 1), ot = vv * wv[u], on = 0.75 * vv * vv * wv[u];
            const Rr = 0.03 + rho[u] - on * cph, Zp = zc[u] + on * sph;
            const k = u * V + v;
            PX[k] = Rr * ct - ot * stt; PY[k] = Rr * stt + ot * ct; PZ[k] = Zp;
          }
        }
        const base = pi * U * V;
        for (let u = 0; u < U; u++) {
          const u0 = Math.max(0, u - 1), u1 = Math.min(U - 1, u + 1);
          for (let v = 0; v < V; v++) {
            const v0 = Math.max(0, v - 1), v1 = Math.min(V - 1, v + 1), k = u * V + v;
            const ax = PX[u1 * V + v] - PX[u0 * V + v], ay = PY[u1 * V + v] - PY[u0 * V + v], az = PZ[u1 * V + v] - PZ[u0 * V + v];
            const bx = PX[u * V + v1] - PX[u * V + v0], by = PY[u * V + v1] - PY[u * V + v0], bz = PZ[u * V + v1] - PZ[u * V + v0];
            let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
            const nl = Math.hypot(nx, ny, nz) + 1e-9; nx /= nl; ny /= nl; nz /= nl;
            let x = PX[k] * s, y = PY[k] * s, z = PZ[k] * s;
            let x1 = x * cy - y * sy, y1 = x * sy + y * cy;
            const nx1 = nx * cy - ny * sy, ny1 = nx * sy + ny * cy;
            const id = base + k;
            let flying = 0, keep = 1;
            if (tau > 0) {
              const w = tau * tau * 1.5, j = Math.pow(brk, 1.5) * 0.9;
              x1 += WIND[0] * w + JX[id] * j; y1 += JY[id] * j; z += WIND[2] * w + JZ[id] * j + 0.1 * Math.sin(tau * 5 + (PID[id] % 7)) * brk;
              flying = brk > 0 ? 1 : 0;
              keep = brk === 0 || PID[id] % 9 === 0 ? 1 : 0;
            }
            if (!keep) continue;
            let nd = nx1 * cd[0] + ny1 * cd[1] + nz * cd[2];
            let mx = nx1, my = ny1, mz = nz;
            if (nd < 0) { mx = -mx; my = -my; mz = -mz; nd = -nd; }
            const diff = Math.max(0, mx * ln[0] + my * ln[1] + mz * ln[2]);
            const spec = Math.pow(Math.max(0, mx * hf[0] + my * hf[1] + mz * hf[2]), 24);
            const ao = AOU[u] * AOV[v];
            let lum = (0.22 + 0.95 * diff + 0.3 * (1 - nd) * (1 - nd)) * (0.3 + 0.7 * ao);
            lum = Math.min(0.95, (lum * 0.72 + 0.5 * spec) * fade);
            const tint = p.tint;
            C[n * 3] = Math.min(1, UCOL[u * 3] * tint * 1.2 + 0.4 * spec);
            C[n * 3 + 1] = Math.min(1, UCOL[u * 3 + 1] * tint * 1.2 + 0.4 * spec);
            C[n * 3 + 2] = Math.min(1, UCOL[u * 3 + 2] * tint * 1.2 + 0.4 * spec);
            X[n] = x1;
            Y[n] = x1 * cu[0] + y1 * cu[1] + z * cu[2] + LIFT;
            Z[n] = x1 * cd[0] + y1 * cd[1] + z * cd[2];
            Lm[n] = Math.pow(lum, 0.62); F[n] = flying; n++;
          }
        }
      }
      if (anyScale) R.points(n, X, Y, Z, C, Lm, { outline: true });
      const den = R.px / R.cw, lg = live ? ss(0.4, 1.8, t) : ss(0.9, 2.6, t) * (1 - ss(8.6, 9.6, t));
      const proj = (x, y, z, o) => { const x1 = x * cy - y * sy, y1 = x * sy + y * cy; o[0] = x1; o[1] = y1 * cu[1] + z * cu[2] + LIFT; o[2] = y1 * cd[1] + z * cd[2]; };
      const o = [0, 0, 0], N3 = [0, 0, 0];
      if (lg > 0) for (const [a, len, wd, droop] of LEAVES) {
        const nu = Math.ceil(len * den * 1.25), nv = Math.ceil(wd * 2 * den * 1.25), ca = Math.cos(a), sa = Math.sin(a), sw = 0.03 * Math.sin(t * 0.9 + a * 3);
        for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
          const u = i / nu, v = j / nv * 2 - 1, w = wd * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75)), 0.8) * (1 + 0.05 * Math.sin(u * 70)), d = (0.12 + u * len) * lg, e = v * w * lg, zz = -0.16 + 0.12 * Math.sin(u * 2.4) - droop * u * u + Math.abs(v) * w * 0.45 + sw * u;
          proj(d * ca - e * sa, d * sa + e * ca, zz, o); const x = o[0], y = o[1], z = o[2];
          const sv = v < 0 ? -1 : 1, nx = -0.45 * sv * -sa * -1, ny = -0.45 * sv * ca, nm = 1.1, rx = (nx * cy - ny * sy) / nm, ry = (nx * sy + ny * cy) / nm, rz = 0.9 / nm, df = Math.max(0, rx * ln[0] + ry * ln[1] + rz * ln[2]), rib = Math.abs(v) < 0.05 ? 1 : 0, ve = Math.abs(Math.sin((u * 1.1 - Math.abs(v) * 0.32) * 34)) < 0.16 ? 1 : 0, sh = 0.35 + 0.65 * ss(0.3, 0.85, u);
          const hl = Math.pow(df, 10) * 0.35, l = (0.1 + 0.5 * df) * sh * (1 + 0.35 * rib + 0.22 * ve) + hl;
          bits.add(x, y, z - 0.05, 0.12 + 0.3 * rib + hl, 0.46 + 0.22 * ve + hl, 0.2 + 0.12 * rib + hl, l * lg);
        }
      }
      const vis = live ? (st.bloomAt !== null && st.blowAt === null ? ss(st.bloomAt + 2, st.bloomAt + 4, t) : 0) : ss(4.5, 6, t) * (1 - ss(7.4, 7.6, t));
      if (vis > 0.02) for (const [pi, u, v, rd] of dew) {
        const p = pet[pi], uu = u, ph = (p.open) * (0.25 + 0.75 * uu * 0.6) + p.curl * uu * uu * 0.4; let rr = 0, zz = 0; for (let k = 0; k < 12; k++) { const q2 = uu * k / 12, a2 = 4 * Math.PI / 180 + (p.open - 4 * Math.PI / 180), h2 = a2 * (0.25 + 0.75 * q2) + p.curl * q2 * q2; rr += Math.sin(h2) * uu / 12 * p.L; zz += Math.cos(h2) * uu / 12 * p.L; }
        const wv2 = p.W * Math.pow(Math.sin(Math.PI * Math.pow(uu, 1.3)), 0.6), c2 = Math.cos(p.th), s2 = Math.sin(p.th), R2 = (0.03 + rr) * 1.12, T2 = v * wv2 * 1.12;
        proj(R2 * c2 - T2 * s2, R2 * s2 + T2 * c2, zz * 1.12 + 0.02, o); const x = o[0], y = o[1], z = o[2], m = Math.ceil(rd * rd * 3.2 * den * den * 1.6) + 3;
        for (let k = 0; k < m; k++) { const e = Math.sqrt((k + 0.5) / m), th = k * 2.4, a = Math.cos(th) * e, b = Math.sin(th) * e, gl = Math.exp(-((a + 0.35) ** 2 + (b - 0.4) ** 2) * 9), low = Math.max(0, a * 0.5 - b * 0.6); bits.add(x + a * rd, y + b * rd, z + 0.03, 1, 0.55 + 0.45 * gl + 0.2 * low, 0.6 + 0.4 * gl + 0.2 * low, (0.3 + 0.35 * low + gl) * vis); }
        if (Math.sin(t * 1.3 + rd * 4000) > 0.93) air.add(x - rd * 0.35, y + rd * 0.4, z, 1, 0.9, 0.92, 0.5 * vis);
      }
      for (const q2 of loose) {
        const e = t * 0.16 * q2[3], y = 1.7 - ((1.7 - q2[1] + e) % 3.4), x = ((q2[0] + e * 0.9 + 0.22 * Math.sin(t * 0.8 + q2[4]) + 3) % 6 + 6) % 6 - 3, a = q2[2] + t * 0.7 * q2[3], fl = Math.cos(t * 1.3 * q2[3] + q2[4]), m = Math.ceil(0.017 * den * den * 2);
        for (let k = 0; k < m; k++) { const g = Math.sqrt((k + 0.5) / m), th = k * 2.4, A = Math.cos(th) * g * 0.1, B = Math.sin(th) * g * 0.075 * (1 - 0.35 * Math.cos(th)) * (0.25 + 0.75 * Math.abs(fl)); bits.add(x + A * Math.cos(a) - B * Math.sin(a), y + A * Math.sin(a) + B * Math.cos(a), -0.9, 0.86 + 0.1 * g, 0.06 + 0.12 * g, 0.13 + 0.1 * g, (0.24 + 0.4 * g * Math.abs(fl)) * lg); }
      }
      for (const q2 of motes) { const y = ((q2[1] + t * 0.03 * (0.4 + q2[2]) + 1.7) % 3.4) - 1.7; air.add(q2[0] + 0.08 * Math.sin(t * 0.4 + q2[2] * 30), y, -0.6, 1, 0.72, 0.6, 0.05 + 0.3 * q2[2] ** 3 * (0.6 + 0.4 * Math.sin(t * 1.5 + q2[2] * 70))); }
      bits.draw(R, {}); air.draw(R, { glow: true });
    },
  };
});

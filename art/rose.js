ASCII.register("rose", (opts = {}) => {
  const { ss, rng } = ASCII;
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
  const U = Math.round(60 * Math.sqrt(q)), V = Math.round(41 * Math.sqrt(q));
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
  let st = { ...s0 };

  const timing = (t, p) => {
    if (!live) return { prog: ss(p.t0, p.t1, t), delay: BLOW + 0.2 * p.li + p.jitter, scale: ss(0.9, 2.6, t) };
    const prog = st.bloomAt === null ? 0.04 + 0.02 * Math.sin(t * 1.3 + p.th) : ss(st.bloomAt + p.t0 - 2.3, st.bloomAt + p.t1 - 2.6, t);
    const delay = st.blowAt === null ? Infinity : st.blowAt + 0.2 * p.li + p.jitter;
    return { prog, delay, scale: ss(st.growAt, st.growAt + 1.7, t) };
  };

  return {
    render: { fontSize: opts.fontSize || 9, ramp: ".:;=+*xo%#&@", message: "for you ", typed: "rose()", glitchUntil: live ? 3.2 : 5.5 },
    scale: 1,
    still: 6.5,
    loop: live ? null : 10,
    reset() { st = { ...s0 }; },
    click(t) {
      if (st.blowAt !== null) return;
      if (st.bloomAt === null) { if (t > st.growAt + 1.2) st.bloomAt = t; return; }
      if (t > st.bloomAt + 3.2) st.blowAt = t;
    },
    frame(R, t) {
      if (live && st.blowAt !== null && t > st.blowAt + 3.4) st = { bloomAt: null, blowAt: null, growAt: t };
      const yaw = 0.4 + 0.3 * t, cy = Math.cos(yaw), sy = Math.sin(yaw);
      const du = 1 / (U - 1);
      let n = 0, anyScale = 0;
      for (let pi = 0; pi < P; pi++) {
        const p = pet[pi];
        const { prog, delay, scale } = timing(t, p);
        const s = scale * (1 + 0.02 * Math.sin(2 * Math.PI * (t - 6) / 2.4) * (live ? (st.bloomAt === null ? 0 : ss(st.bloomAt + 4, st.bloomAt + 4.8, t)) : ss(6, 6.8, t)));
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
            Lm[n] = lum; F[n] = flying; n++;
          }
        }
      }
      if (anyScale) R.points(n, X, Y, Z, C, Lm, { letters: F, outline: true });
    },
  };
});

ASCII.register("butterfly", (opts = {}) => {
  const { ss, rng } = ASCII;
  const q = opts.quality || 1;
  const live = !!opts.interactive;
  const CRACK = 2.9, HATCH = 3.3, OPEN_END = 5.6, FOLLOW = 6.3;
  const r = rng(11);

  const curve = (keys, x) => {
    const n = keys.length, xs = keys.map((k) => k[0]), ys = keys.map((k) => k[1]);
    const m = ys.map((_, i) => {
      if (i === 0) return (ys[1] - ys[0]) / (xs[1] - xs[0]);
      if (i === n - 1) return (ys[n - 1] - ys[n - 2]) / (xs[n - 1] - xs[n - 2]);
      const h0 = xs[i] - xs[i - 1], h1 = xs[i + 1] - xs[i];
      return (h0 * h0 * (ys[i + 1] - ys[i]) + h1 * h1 * (ys[i] - ys[i - 1])) / (h0 * h1 * (h0 + h1));
    });
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], s = (x - xs[i]) / h;
    return (2 * s ** 3 - 3 * s ** 2 + 1) * ys[i] + (s ** 3 - 2 * s ** 2 + s) * h * m[i] + (3 * s ** 2 - 2 * s ** 3) * ys[i + 1] + (s ** 3 - s ** 2) * h * m[i + 1];
  };

  const FORE = [[-14, 0.82], [-4, 0.9], [10, 0.95], [24, 1.12], [36, 1.33], [43, 1.36], [50, 1.16], [58, 0.72], [66, 0.1]];
  const HIND = [[-88, 0.12], [-78, 0.62], [-66, 0.88], [-54, 0.97], [-42, 0.96], [-28, 0.9], [-12, 0.78], [4, 0.55], [14, 0.3]];
  const U = Math.round(84 * Math.sqrt(q)), V = Math.round(130 * Math.sqrt(q)), UV = U * V;
  const STOPS = [[0.22, 0.03, 0.42], [0.46, 0.1, 0.86], [0.68, 0.32, 1.0], [0.9, 0.74, 1.0]];
  const VEIN = [0.14, 0.04, 0.28];

  const wing = (keys, veins, spot) => {
    const lat = new Float32Array(UV), fwd = new Float32Array(UV), cu = new Float32Array(UV), vv = new Float32Array(UV), col = new Float32Array(UV * 3), ao = new Float32Array(UV);
    const a0 = keys[0][0], a1 = keys[keys.length - 1][0];
    for (let j = 0; j < V; j++) {
      const v = j / (V - 1), ang = a0 + (a1 - a0) * v;
      let rad = Math.max(curve(keys, ang), 0.05) * (1 + 0.022 * Math.cos(v * Math.PI * 2 * veins));
      const ar = ang * Math.PI / 180;
      for (let i = 0; i < U; i++) {
        const u = i / (U - 1), k = i * V + j, rr = u * rad;
        lat[k] = rr * Math.cos(ar); fwd[k] = rr * Math.sin(ar); cu[k] = u; vv[k] = v;
        const sc = Math.min(1, u * 1.15) * 3, si = Math.min(2, sc | 0), f = sc - si;
        let c0 = STOPS[si][0] * (1 - f) + STOPS[si + 1][0] * f, c1 = STOPS[si][1] * (1 - f) + STOPS[si + 1][1] * f, c2 = STOPS[si][2] * (1 - f) + STOPS[si + 1][2] * f;
        let a = 0.45 + 0.55 * Math.pow(u, 0.6);
        const edge = ss(0.8, 0.88, u + 0.1 * ss(0.72, 1, v) + 0.015 * Math.cos(v * Math.PI * 2 * veins));
        const cell = (v * veins) % 1, phase = Math.abs(cell - 0.5), gap = Math.min(cell, 1 - cell);
        const vein = gap * rr < 0.0035 * veins && u > 0.22 ? 1 : 0;
        const dark = Math.max(edge, vein * 0.72);
        c0 = c0 * (1 - dark) + VEIN[0] * dark; c1 = c1 * (1 - dark) + VEIN[1] * dark; c2 = c2 * (1 - dark) + VEIN[2] * dark;
        a *= 1 - 0.5 * dark;
        if (Math.abs(u - spot) < 0.026 && phase < 0.2) { c0 = 1; c1 = 0.95; c2 = 1; a = 1.25; }
        col[k * 3] = c0; col[k * 3 + 1] = c1; col[k * 3 + 2] = c2; ao[k] = a;
      }
    }
    return { lat, fwd, cu, vv, col, ao };
  };
  const WINGS = [wing(FORE, 8, 0.91), wing(HIND, 7, 0.91)];

  const grid = (nu, nv, f) => {
    const P = new Float32Array(nu * nv * 3), N = new Float32Array(nu * nv * 3);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) f(i, j, P, (i * nv + j) * 3);
    normals(P, N, nu, nv);
    return { P, N };
  };
  function normals(P, N, nu, nv) {
    for (let i = 0; i < nu; i++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(nu - 1, i + 1);
      for (let j = 0; j < nv; j++) {
        const j0 = Math.max(0, j - 1), j1 = Math.min(nv - 1, j + 1), k = (i * nv + j) * 3;
        const a = (i1 * nv + j) * 3, b = (i0 * nv + j) * 3, c = (i * nv + j1) * 3, d = (i * nv + j0) * 3;
        const ax = P[a] - P[b], ay = P[a + 1] - P[b + 1], az = P[a + 2] - P[b + 2];
        const bx = P[c] - P[d], by = P[c + 1] - P[d + 1], bz = P[c + 2] - P[d + 2];
        let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
        const l = Math.hypot(nx, ny, nz) + 1e-9;
        N[k] = nx / l; N[k + 1] = ny / l; N[k + 2] = nz / l;
      }
    }
  }

  const BU = Math.round(120 * Math.sqrt(q)), BV = Math.round(60 * Math.sqrt(q));
  const bys = [-0.46, -0.4, -0.25, -0.08, -0.02, 0.1, 0.2, 0.235, 0.27, 0.32, 0.36];
  const brs = [0.005, 0.03, 0.05, 0.042, 0.05, 0.075, 0.058, 0.035, 0.052, 0.045, 0.005];
  const interp = (x, xs, ys) => { let i = 0; while (i < xs.length - 2 && x > xs[i + 1]) i++; const f = Math.max(0, Math.min(1, (x - xs[i]) / (xs[i + 1] - xs[i]))); return ys[i] + (ys[i + 1] - ys[i]) * f; };
  const BODY = grid(BU, BV, (i, j, P, k) => {
    const y = -0.46 + 0.82 * i / (BU - 1), rr = interp(y, bys, brs), a = 2 * Math.PI * j / (BV - 1);
    P[k] = rr * Math.cos(a); P[k + 1] = y; P[k + 2] = rr * Math.sin(a);
  });
  const BCOL = new Float32Array(BU * BV * 3);
  for (let i = 0; i < BU; i++) {
    const y = -0.46 + 0.82 * i / (BU - 1), s = 0.65 + 0.35 * Math.sin(y * 80) ** 2;
    for (let j = 0; j < BV; j++) { const k = (i * BV + j) * 3; BCOL[k] = 0.42 * s; BCOL[k + 1] = 0.26 * s; BCOL[k + 2] = 0.62 * s; }
  }
  const AN = 260;
  const ANT = new Float32Array(AN * 2 * 3), ACOL = new Float32Array(AN * 2 * 3);
  [-1, 1].forEach((sd, h) => {
    for (let i = 0; i < AN; i++) {
      const a = i / (AN - 1), k = (h * AN + i) * 3, tip = a > 0.93 ? 1.15 : 0.65;
      ANT[k] = sd * (0.02 + 0.24 * a ** 1.3); ANT[k + 1] = 0.33 + 0.42 * a; ANT[k + 2] = 0.04 + 0.1 * a - 0.07 * a ** 3;
      ACOL[k] = 0.95 * tip; ACOL[k + 1] = 0.8 * tip; ACOL[k + 2] = 1.0 * tip;
    }
  });

  const SU = Math.round(150 * Math.sqrt(q)), SV = Math.round(170 * Math.sqrt(q)), NS = SU * SV;
  const SHKEY = [[-0.62, 0.01], [-0.5, 0.11], [-0.25, 0.22], [0.05, 0.3], [0.25, 0.28], [0.42, 0.17], [0.54, 0.06], [0.62, 0.015]];
  const SHELL = grid(SU, SV, (i, j, P, k) => {
    const y = -0.62 + 1.24 * i / (SU - 1), a = -Math.PI + 2 * Math.PI * j / (SV - 1);
    const rr = curve(SHKEY, y) * (1 + 0.07 * Math.cos(a * 6)) * (1 + (y < 0.08 ? 0.05 * Math.sin(y * 34) : 0));
    P[k] = rr * Math.sin(a); P[k + 1] = y; P[k + 2] = rr * Math.cos(a);
  });
  const SCOL = new Float32Array(NS * 3), SEAM = new Float32Array(NS), SDEL = new Float32Array(NS);
  const SJ = new Float32Array(NS * 3), SPID = new Int32Array(NS);
  for (let i = 0; i < SU; i++) {
    const y = -0.62 + 1.24 * i / (SU - 1), k01 = i / (SU - 1);
    const zig = 0.16 * Math.sign(Math.sin(y * 31)) * Math.abs(Math.sin(y * 15.5));
    for (let j = 0; j < SV; j++) {
      const a = -Math.PI + 2 * Math.PI * j / (SV - 1), k = i * SV + j;
      let c = [0.2 * (1 - k01) + 0.62 * k01, 0.07 * (1 - k01) + 0.42 * k01, 0.42 * (1 - k01) + 0.92 * k01];
      if (Math.abs(y - 0.27) < 0.02 && Math.cos(a * 12) > 0.1) c = [1, 0.78, 0.3];
      SCOL.set(c, k * 3);
      SEAM[k] = Math.abs(a + zig) / Math.PI;
      SDEL[k] = HATCH + 0.85 * SEAM[k] + 0.25 * (0.62 - y) / 1.24;
      SJ[k * 3] = r.normal() * 0.8; SJ[k * 3 + 1] = r.normal() * 0.8; SJ[k * 3 + 2] = r.normal() * 0.6; SPID[k] = (r() * 10000) | 0;
      const px = SHELL.P[k * 3], pz = SHELL.P[k * 3 + 2], ny = SHELL.N;
      if (ny[k * 3] * px + ny[k * 3 + 2] * pz < 0) { ny[k * 3] *= -1; ny[k * 3 + 1] *= -1; ny[k * 3 + 2] *= -1; }
    }
  }

  const NB = 4 * UV + BU * BV + 2 * AN;
  const BPID = new Int32Array(NB);
  for (let i = 0; i < NB; i++) BPID[i] = (r() * 10000) | 0;
  const WP = new Float32Array(UV * 3), WN = new Float32Array(UV * 3);
  const cap = Math.max(NB, NS);
  const X = new Float32Array(cap), Y = new Float32Array(cap), Z = new Float32Array(cap), L = new Float32Array(cap), C = new Float32Array(cap * 3), F = new Uint8Array(cap);

  const LN = (() => { const v = [-0.5, 0.6, 0.75], m = Math.hypot(...v); return v.map((x) => x / m); })();
  const HV = (() => { const v = [LN[0], LN[1], LN[2] + 1], m = Math.hypot(...v); return v.map((x) => x / m); })();
  const WIND = [0.9, 0.5, 0.35];

  const rot = (yaw, pitch, roll) => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    const Ry = [[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], Rx = [[1, 0, 0], [0, cp, -sp], [0, sp, cp]], Rz = [[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]];
    const mul = (A, B) => A.map((row) => [0, 1, 2].map((j) => row[0] * B[0][j] + row[1] * B[1][j] + row[2] * B[2][j]));
    return mul(Rz, mul(Rx, Ry));
  };

  let n = 0;
  const emit = (px, py, pz, nx, ny, nz, cr, cg, cb, ao, fade, fly, glow) => {
    if (fade <= 0) return;
    let nd = nz;
    if (nd < 0) { nx = -nx; ny = -ny; nz = -nz; nd = -nd; }
    const diff = Math.max(0, nx * LN[0] + ny * LN[1] + nz * LN[2]);
    const spec = Math.pow(Math.max(0, nx * HV[0] + ny * HV[1] + nz * HV[2]), 22);
    const lum = (0.25 + 0.95 * diff + 0.3 * (1 - nd) ** 2) * (0.25 + 0.75 * ao) + 0.6 * glow;
    const sh = (1 - nd) ** 2, cbm = cb;
    const ac = Math.min(1, Math.max(0, ao)), sheen = 0.45 * spec * ac;
    const R0 = ((cr + sh * 0.22 * cbm) * lum * 1.2 + sheen) * fade;
    const G0 = ((cg - sh * 0.02 * cbm) * lum * 1.2 + sheen) * fade;
    const B0 = ((cb + sh * 0.1 * cbm) * lum * 1.2 + sheen) * fade;
    const lt = Math.min(1, Math.max(0, (lum * (0.35 + 0.65 * Math.max(cr, cg, cb)) + 0.45 * spec * ao) * fade)) * 0.92;
    if (lt <= 0.02) return;
    X[n] = px; Y[n] = py; Z[n] = pz; L[n] = lt;
    C[n * 3] = Math.min(1.4, R0 / lt); C[n * 3 + 1] = Math.min(1.4, G0 / lt); C[n * 3 + 2] = Math.min(1.4, B0 / lt);
    F[n] = fly ? 1 : 0; n++;
  };

  const flapBase = (t) => {
    let a = 87 - 69 * ss(HATCH + 0.45, OPEN_END, t);
    a += 7 * Math.sin(2 * Math.PI * (t - OPEN_END) / 1.8) * ss(5.5, 6.2, t) * (1 - ss(FOLLOW - 0.5, FOLLOW - 0.2, t));
    return a;
  };
  const fly = { x: 0, y: 0, vx: 0, vy: 0, head: 0, bank: 0, amp: 0 };
  let lastT = 0;
  const flap = (t) => {
    const beat = ss(FOLLOW - 0.45, FOLLOW, t);
    const amp = 30 + 22 * fly.amp;
    return (flapBase(t) + beat * (14 - amp * Math.cos(2 * Math.PI * (t - FOLLOW + 0.45) / 0.62))) * Math.PI / 180;
  };

  return {
    render: { fontSize: opts.fontSize || 9, ramp: ".:;=+*xo%#&@", message: "take flight ", typed: "emerge()", glitchUntil: OPEN_END },
    scale: 1,
    still: 6,
    frame(Rr, t, st) {
      n = 0;
      const dt = Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
      if (t > 1.0 && t < HATCH + 3.0) {
        const s = ss(1.05, 2.5, t);
        const shiver = 0.05 * Math.sin(t * 46) * ss(2.5, HATCH, t) * (1 - ss(HATCH, HATCH + 0.4, t));
        const R = rot(-0.9 + 0.95 * ss(1.0, HATCH + 0.2, t), 0.08, shiver);
        const g = ss(CRACK - 0.3, HATCH + 0.1, t), P = SHELL.P, N = SHELL.N;
        for (let k = 0; k < NS; k++) {
          const tau = Math.max(0, t - SDEL[k]), brk = Math.max(0, tau - 0.12);
          if (brk > 0 && SPID[k] % 4 !== 0) continue;
          const fade = Math.max(0, 1 - tau);
          if (fade <= 0) continue;
          const k3 = k * 3;
          let x = P[k3] * s + P[k3] * tau * 1.5, y = P[k3 + 1] * s + P[k3 + 1] * 0.25 * tau * 1.5, z = P[k3 + 2] * s + P[k3 + 2] * tau * 1.5;
          const wx = R[0][0] * x + R[0][1] * y + R[0][2] * z, wy = R[1][0] * x + R[1][1] * y + R[1][2] * z, wz = R[2][0] * x + R[2][1] * y + R[2][2] * z;
          const e = Math.pow(brk, 1.4) * 0.45, w2 = tau * tau;
          const nx = R[0][0] * N[k3] + R[0][1] * N[k3 + 1] + R[0][2] * N[k3 + 2], ny = R[1][0] * N[k3] + R[1][1] * N[k3 + 1] + R[1][2] * N[k3 + 2], nz = R[2][0] * N[k3] + R[2][1] * N[k3 + 1] + R[2][2] * N[k3 + 2];
          const gl = g > 0 ? Math.exp(-((SEAM[k] / (0.02 + 0.13 * g)) ** 2)) * g : 0;
          const cr = SCOL[k3] * (1 - gl) + 0.95 * gl, cg = SCOL[k3 + 1] * (1 - gl) + 0.88 * gl, cb = SCOL[k3 + 2] * (1 - gl) + 1.0 * gl;
          emit(wx + WIND[0] * w2 + SJ[k3] * e, wy + WIND[1] * w2 + SJ[k3 + 1] * e, wz + WIND[2] * w2 + SJ[k3 + 2] * e, nx, ny, nz, cr, cg, cb, 0.9 + gl, fade, brk > 0, gl);
        }
      }
      if (t > HATCH) {
        const grow = ss(HATCH + 0.1, OPEN_END - 0.2, t), crumple = (1 - grow) ** 1.4;
        const follow = ss(FOLLOW - 0.3, FOLLOW + 1.2, t), size = (0.15 + 0.85 * grow) * (1 - 0.4 * follow);
        const ptr = st && st.pointer;
        let tx, ty;
        const halfW = (Rr.w / 2) / Rr.px, halfH = (Rr.h / 2) / Rr.px;
        if (live && ptr && ptr.on) { tx = ptr.x * halfW; ty = -ptr.y * halfH; }
        else if (live) { tx = 0.15 * Math.sin(t * 0.7); ty = 0.1 * Math.sin(t * 0.9); }
        else { tx = halfW * 0.55 * Math.sin(t * 0.45); ty = halfH * 0.45 * Math.sin(t * 0.9); }
        tx += 0.12 * Math.cos(t * 1.3); ty += 0.1 * Math.sin(t * 1.7);
        tx = Math.max(-halfW + 0.8, Math.min(halfW - 0.8, tx)); ty = Math.max(-halfH + 0.65, Math.min(halfH - 0.65, ty));
        if (t > FOLLOW - 0.3 && dt > 0) {
          const ax = (tx - fly.x) * 6 - fly.vx * 3.2, ay = (ty - fly.y) * 6 - fly.vy * 3.2;
          fly.vx += ax * dt * follow; fly.vy += ay * dt * follow;
          const sp = Math.hypot(fly.vx, fly.vy), cap2 = 3.2;
          if (sp > cap2) { fly.vx *= cap2 / sp; fly.vy *= cap2 / sp; }
          fly.x += fly.vx * dt; fly.y += fly.vy * dt;
          const want = sp > 0.12 ? Math.atan2(-fly.vx, fly.vy) : fly.head * 0.96;
          let d = want - fly.head; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
          fly.head += d * Math.min(1, dt * 5);
          fly.bank += (Math.max(-0.3, Math.min(0.3, -d * 0.5)) - fly.bank) * Math.min(1, dt * 4);
          fly.amp += (Math.min(1, sp / 1.6) - fly.amp) * Math.min(1, dt * 3);
        }
        const out = ss(HATCH, OPEN_END, t);
        const yaw0 = 0.75 - 1.25 * ss(HATCH, 7.4, t), pitch0 = -0.08 - 0.42 * out;
        const R = rot(yaw0 * (1 - follow) + fly.bank * follow, pitch0, 0.1 * Math.sin(t * 1.3) * out * (1 - follow) + fly.head * follow);
        const hover = 0.035 * Math.sin(t * 2.4) * out;
        const ox = fly.x * follow, oy = fly.y * follow + hover, oz = 0.05 * Math.sin(t * 1.1) * follow;
        const fadeIn = ss(HATCH, HATCH + 0.5, t), bscale = 1 - 0.4 * follow;
        const put = (x, y, z, nx, ny, nz, cr, cg, cb, ao, pid) => {
          const wx = R[0][0] * x + R[0][1] * y + R[0][2] * z, wy = R[1][0] * x + R[1][1] * y + R[1][2] * z, wz = R[2][0] * x + R[2][1] * y + R[2][2] * z;
          const mx = R[0][0] * nx + R[0][1] * ny + R[0][2] * nz, my = R[1][0] * nx + R[1][1] * ny + R[1][2] * nz, mz = R[2][0] * nx + R[2][1] * ny + R[2][2] * nz;
          emit(wx + ox, wy + oy, wz + oz, mx, my, mz, cr, cg, cb, ao, fadeIn, false, 0);
        };
        WINGS.forEach((W, wi) => {
          const f = flap(t - 0.025 * wi), ft = flap(t - 0.025 * wi - 0.09), lift = wi === 0 ? 0.018 : -0.018;
          for (const sd of [-1, 1]) {
            for (let k = 0; k < UV; k++) {
              const cu = W.cu[k], ang = f + (ft - f) * Math.pow(cu, 1.5), x = W.lat[k] * size;
              const wob = crumple * 0.1 * Math.sin(W.vv[k] * 21 + cu * 9) * cu;
              const bow = (0.1 * Math.sin(cu * Math.PI) * grow + 0.012 * Math.cos(W.vv[k] * 40) * cu + wob) * bscale;
              const ca = Math.cos(ang), sa = Math.sin(ang);
              WP[k * 3] = sd * (0.045 * bscale + x * ca - bow * sa);
              WP[k * 3 + 1] = (0.08 - 0.06 * wi) * bscale + W.fwd[k] * size;
              WP[k * 3 + 2] = (0.02 + lift) * bscale + x * sa + bow * ca;
            }
            normals(WP, WN, U, V);
            for (let k = 0; k < UV; k++) put(WP[k * 3], WP[k * 3 + 1], WP[k * 3 + 2], WN[k * 3], WN[k * 3 + 1], WN[k * 3 + 2], W.col[k * 3], W.col[k * 3 + 1], W.col[k * 3 + 2], W.ao[k]);
          }
        });
        for (let k = 0; k < BU * BV; k++) put(BODY.P[k * 3] * bscale, BODY.P[k * 3 + 1] * bscale, BODY.P[k * 3 + 2] * bscale, BODY.N[k * 3], BODY.N[k * 3 + 1], BODY.N[k * 3 + 2], BCOL[k * 3], BCOL[k * 3 + 1], BCOL[k * 3 + 2], 0.9);
        const as = (0.5 + 0.5 * grow) * bscale, ay = 0.165 * (1 - grow);
        for (let k = 0; k < 2 * AN; k++) put(ANT[k * 3] * as, ANT[k * 3 + 1] * as + ay, ANT[k * 3 + 2] * as, 0, 0, 1, ACOL[k * 3], ACOL[k * 3 + 1], ACOL[k * 3 + 2], 1);
      }
      if (n) Rr.points(n, X, Y, Z, C, L, { letters: F, outline: true });
    },
  };
});

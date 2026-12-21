ASCII.register("nightwatch", (opts = {}) => {
  const { ss, rng, kit: { clamp, cloud, camera, noise, scene, paint, ramp } } = ASCII;
  const { sin, cos, sqrt, abs, max, min, floor, ceil, hypot, exp, PI } = Math, TAU = PI * 2;
  const r = rng(15), nz = noise(33);
  const hgt = (x, z) => 0.34 * nz(x * 1.1 + 10, z * 1.1 + 10) + 0.1 * nz(x * 3.7 + 5, z * 3.7 + 5) + 0.02 * nz(x * 13, z * 13);
  const CAB = [0.85, -0.4], stream = (x) => 0.95 + 0.28 * sin(x * 1.3 + 0.6), path = (u) => [CAB[0] - 0.05 - u * 2.7 + 0.2 * sin(u * 6), CAB[1] + 0.36 + u * 0.55 + 0.14 * sin(u * 4)];
  const trees = [];
  for (let k = 0; k < 4000 && trees.length < 230; k++) {
    const x = r() * 7 - 3.5, z = r() * 5 - 3;
    if (hypot(x - CAB[0], z - CAB[1]) < 0.48 || abs(z - stream(x)) < 0.14 || trees.some((q) => hypot(q[0] - x, q[1] - z) < 0.13)) continue;
    let ok = true;
    for (let u = 0; u < 1; u += 0.05) { const p = path(u); if (hypot(x - p[0], z - p[1]) < 0.13) ok = false; }
    if (ok && nz(x * 1.7 + 3, z * 1.7) > 0.36) trees.push([x, z, 0.26 + r() * 0.26, r() * 6]);
  }
  const deer = Array.from({ length: 6 }, (_, i) => ({ x: -2.3 + i * 0.85 + r() * 0.3, z: (i % 2 ? 0.55 : -1.1) + r() * 0.4, vx: 0, vz: 0, run: 0, dir: 1, ph: r() * 6 }));
  const flakes = Array.from({ length: 300 }, () => [r() * 6.8 - 3.4, r() * 4 - 2, r()]);
  let S = null, key = "", V = null, L = [0, 0], hx = 0, hv = 0, face = 1, last = 0, s, g, SKYR;

  const build = (R) => {
    V = camera(0, 0.6, 0, -0.32, 0.7);
    S = scene(R, V);
    const d = R.px / R.cw * 1.5, nx = ceil(7.4 * d), nz2 = ceil(5.6 * d * 0.62);
    for (let j = 0; j < nz2; j++) for (let i = 0; i < nx; i++) {
      const x = (i / nx - 0.5) * 7.4, z = (j / nz2 - 0.55) * 5.6, w = z - stream(x);
      if (abs(w) < 0.085) { S.add(x, 0.1, z, 0, 1, 0, 0.16, 0.26, 0.4, 3); continue; }
      const e = 0.03, h = hgt(x, z) - 0.12 * exp(-((w / 0.13) ** 2)), a = (hgt(x + e, z) - hgt(x - e, z)) / (2 * e), b = (hgt(x, z + e) - hgt(x, z - e)) / (2 * e) - 1.3 * (abs(w) < 0.2 ? Math.sign(-w) * 0.5 : 0), m = 1 / sqrt(a * a + b * b + 1), gl = 0.92 + 0.08 * nz(x * 40, z * 40);
      S.add(x, h, z, -a * m, m, -b * m, 0.86 * gl, 0.92 * gl, gl, 1);
    }
    for (let u = 0; u < 1; u += 0.018) { const [x, z] = path(u), k = Math.round(u / 0.018) % 2 ? 0.03 : -0.03; for (let q = 0; q < 24; q++) { const a = r() * TAU, e = sqrt(r()) * 0.016; S.add(x + cos(a) * e, hgt(x, z) + 0.012, z + k + sin(a) * e, 0.2, 0.4, -0.4, 0.38, 0.45, 0.6, 1); } }
    for (const [x, z, h, k] of trees) {
      const y0 = hgt(x, z), cnt = ceil(h * h * 5.2 * d * d);
      for (let i = 0; i < cnt; i++) {
        const u = 1 - sqrt((i + 0.5) / cnt), th = i * 2.39996, tier = (u * 5 + 0.08 * sin(th * 5 + k)) % 1, rd = h * 0.38 * (1 - u) ** 0.85 * (0.62 + 0.52 * (1 - tier)) * (0.9 + 0.14 * sin(th * 7 + k)), sn = tier < 0.42 + 0.12 * sin(th * 3 + k * 2), c = cos(th), q = sin(th);
        const lit = sn ? 0.95 : 0.55;
        sn ? S.add(x + c * rd, y0 + 0.05 * h + u * h, z + q * rd, c * 0.55, 0.8, q * 0.55, 1, 1, 1, 4) : S.add(x + c * rd, y0 + 0.05 * h + u * h, z + q * rd, c * 0.9, 0.15, q * 0.9, 0.17, 0.42, 0.3, 2);
      }
    }
    const cy = hgt(...CAB) - 0.02, W = 0.25, D = 0.17, n = ceil(0.62 * d);
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const a = i / n * 2 - 1, b = j / n, lg = 0.75 + 0.25 * sin(b * 40), win = abs(abs(a) - 0.5) < 0.17 && b > 0.35 && b < 0.72 && abs(abs(abs(a) - 0.5) - 0.0) > 0.012, door = abs(a) < 0.13 && b < 0.74;
      S.add(CAB[0] + a * W, cy + b * 0.2, CAB[1] + D, 0, 0.1, 1, ...(win ? [1, 0.74, 0.34] : door ? [0.3, 0.17, 0.1] : [0.52 * lg, 0.33 * lg, 0.2 * lg]), win ? 9 : 2);
      S.add(CAB[0] + W, cy + b * 0.2, CAB[1] + a * D, 1, 0.1, 0, 0.44 * lg, 0.28 * lg, 0.17 * lg, 2);
      for (const c of [1, -1]) S.add(CAB[0] + a * (W + 0.05), cy + 0.19 + b * 0.17, CAB[1] + c * (D + 0.05) * (1 - b), 0, 0.75, c * 0.65, 0.86, 0.93, 1, 1);
      if (i < n / 5 && j < n / 1.6) { const u = i / (n / 5) * 0.06, v = j / (n / 1.6) * 0.17; S.add(CAB[0] + 0.12 + u, cy + 0.25 + v, CAB[1] + 0.06, 0, 0, 1, 0.42, 0.36, 0.34, 2); }
    }
    s = cloud(12000, 0.6); g = cloud(16000, 1, 1.3);
    SKYR = ramp(R, " .,:;-=+*xo%#&@");
  };

  return {
    render: { fontSize: opts.fontSize || 7, ramp: " .,:;-=+*xo%#&@", message: " ", glitchUntil: 1.2, bloom: 0.55 },
    scale: 1.08, still: 5,
    frame(R, t, st) {
      const k0 = `${R.cols}x${R.rows}x${R.w}`;
      if (k0 !== key) { key = k0; build(R); }
      const dt = clamp(t - last, 0, 0.06); last = t;
      const hw = R.w / 2 / R.px, hh = R.h / 2 / R.px, on = st.pointer.on && abs(st.pointer.x) < 1 && abs(st.pointer.y) < 1, ease = 1 - exp(-dt * 3.2);
      const tx = on ? st.pointer.x * hw * 0.95 : 1.7 * sin(t * 0.42), tz = on ? clamp((st.pointer.y * hh + 0.05) * 1.35 + 0.35, -1.1, 1.8) : 0.25 + 0.8 * sin(t * 0.67 + 1);
      L[0] += (tx - L[0]) * ease; L[1] += (tz - L[1]) * ease;
      hv += ((clamp(L[0] * 0.72 - 0.35 * face, -hw * 0.8, hw * 0.8) - hx) * 1.5 - hv * 2.2) * dt; hx += hv * dt;
      const by = 1.02 + 0.03 * sin(t * 1.3), bz = 0.75, tl = clamp(-hv * 0.35, -0.3, 0.3);
      face += ((L[0] > hx ? 1 : -1) * 1 - face) * dt * 1.6;
      const ct = cos(tl), sn = sin(tl), e = face, K = (x, y, z) => { const Y = V(hx, by + 0.3, bz); return [Y[0] + (x * ct - y * sn), Y[1] + (x * sn + y * ct), Y[2] + z]; };
      const LS = [hx + 0.1 * e, 1.5, 0.75], ty = hgt(L[0], L[1]), ax = L[0] - LS[0], ay = ty - LS[1], az = L[1] - LS[2], al = hypot(ax, ay, az), dx = ax / al, dy = ay / al, dz = az / al;
      const spot = (x, y, z) => { const a = x - LS[0], b = y - LS[1], c = z - LS[2], m = hypot(a, b, c), q = (a * dx + b * dy + c * dz) / m; return ss(0.957, 0.974, q) * (0.72 + 0.4 * ss(0.98, 0.998, q)) * min(1.25, 3.6 / (m * m)); };
      st.sfx.loop("rotor", { wave: "brown", cut: 260, gain: 1.5, trem: 11.5, pan: hx / hw * 0.8 });
      st.sfx.loop("blade", { wave: "white", filter: "bandpass", cut: 520, q: 0.8, gain: 0.07, trem: 11.5, pan: hx / hw * 0.8 });
      st.sfx.loop("turbine", { wave: "sawtooth", f: 236 + hv * 12, filter: "bandpass", cut: 950, q: 3, gain: 0.012, pan: hx / hw * 0.8 });
      st.sfx.loop("wind", { wave: "white", filter: "bandpass", cut: 380 + 120 * sin(t * 0.4), q: 3, gain: 0.03, glide: 0.4 });

      const { M, N, A, P, Z } = S, moon = [-0.45, 0.72, 0.28], wx = CAB[0], wy = hgt(...CAB) + 0.1, wz = CAB[1] + 0.3, fl = 0.92 + 0.08 * sin(t * 9) * sin(t * 5.3);
      for (let i = 0; i < S.n; i++) {
        const m = M[i];
        if (!m) continue;
        const j = i * 3, x = P[j], y = P[j + 1], z = P[j + 2], nx = N[j], ny = N[j + 1], nq = N[j + 2];
        if (m === 9) { paint(R, i, 1, 0.76, 0.36, 0.9 * fl, SKYR); R.Z[i] = Z[i]; continue; }
        const up = m === 4 ? 2.6 : 1, mo = up * (0.03 + (m === 2 ? 0.3 : 0.12) * max(0, nx * moon[0] + ny * moon[1] + nq * moon[2]) * (0.75 + 0.35 * nz(x * 0.9 + t * 0.09, z * 0.9)));
        let q = spot(x, y, z);
        if (q > 0) { const a = LS[0] - x, b = LS[1] - y, c = LS[2] - z, l = hypot(a, b, c); q *= 0.25 + 0.95 * max(0, (nx * a + ny * b + nq * c) / l); }
        const da = x - wx, db = y - wy, dc = z - wz, w = z > CAB[1] + 0.1 ? 0.075 / (0.06 + da * da + db * db + dc * dc) * fl * clamp(0.4 + (-dc * nq - da * nx) * 1.5 + ny * 0.3) : 0;
        const wt = m === 3 ? 0.35 + 0.65 * max(0, sin(x * 60 + t * 3 + 4 * sin(z * 40 - t * 2))) ** 3 : 1;
        const cr = A[j] * (mo * 0.62 + q * 0.52 * wt + w * 0.9), cg = A[j + 1] * (mo * 0.84 + q * 0.52 * wt + w * 0.55), cb = A[j + 2] * (mo * 1.3 + q * 0.47 * wt + w * 0.22);
        paint(R, i, cr, cg, cb, 0.3 * cr + 0.5 * cg + 0.2 * cb, SKYR); R.Z[i] = Z[i];
      }
      for (const q of deer) {
        const y = hgt(q.x, q.z), lit = spot(q.x, y + 0.05, q.z);
        if (lit > 0.35 && q.run <= 0) { q.seen = (q.seen || 0) + dt; if (q.seen > 0.7) { q.run = 2.2; q.seen = 0; q.dir = q.x > L[0] ? 1 : -1; } }
        if (q.run > 0) { q.run -= dt; q.x += q.dir * dt * 0.75; q.z += dt * 0.12 * sin(q.ph + t); q.ph += dt * 13; if (abs(q.x) > 3.1) q.x = -q.dir * 3; }
        const hop = q.run > 0 ? abs(sin(q.ph)) * 0.05 : 0, br = 0.12 + lit, D = q.dir, put = (a, b, c, l) => { const p = V(q.x + a * D, y + b + hop, q.z + c); s.add(p[0], p[1], p[2] + 0.06, 0.62, 0.42, 0.26, l * br); };
        for (let i = 0; i < 46; i++) { const u = i / 45; put(-0.05 + u * 0.1, 0.062 + 0.012 * sin(i * 2.4), 0, 0.7); if (i < 14) { put(0.05 + i * 0.002, 0.065 + i * 0.0042, 0, 0.8); put(0.075 + i * 0.0022, 0.124 - i * 0.0009, 0, 0.8); const sw = q.run > 0 ? 0.03 * sin(q.ph + (i % 2) * PI) : 0; put(-0.045 + sw * (1 - i / 14), i * 0.0045, 0, 0.6); put(0.045 - sw * (1 - i / 14), i * 0.0045, 0, 0.6); put(0.074 - i * 0.002, 0.125 + i * 0.0036, 0.01, 0.6); } }
        if (lit > 0.1 && q.run <= 0) { const p = V(q.x + 0.085 * D, y + 0.122, q.z); g.add(p[0], p[1], p[2], 1, 0.95, 0.6, lit); }
      }
      for (let i = 0; i < 260; i++) { const u = (i / 260 + t * 0.07) % 1, p = V(CAB[0] + 0.15 + u * u * 0.6 + r.normal() * 0.05 * u, hgt(...CAB) + 0.42 + u * 0.85, CAB[1] + 0.06); g.add(p[0], p[1], p[2], 0.66, 0.7, 0.8, 0.1 * (1 - u)); }
      const el = (x0, y0, a, b, c, m, dark) => { for (let i = 0; i < m; i++) { const y = 1 - 2 * (i + 0.5) / m, w = sqrt(1 - y * y), th = i * 2.39996, C = cos(th), Q = sin(th); if (Q < -0.2) continue; const p = K((x0 + y * a) * e, y0 + C * w * b, Q * w * c), gls = !dark && y > 0.38 && C > -0.25, sh = max(0, C * w * 0.8 + Q * w * 0.25); s.add(p[0], p[1], p[2] + 0.8, gls ? 0.4 : 0.42, gls ? 0.66 : 0.48, gls ? 0.85 : 0.5, 0.34 + 0.6 * sh + (gls && C > 0.45 ? 0.35 : 0)); } };
      el(0, 0, 0.25, 0.1, 0.11, 2600); el(-0.36, 0.035, 0.26, 0.026, 0.03, 700, 1); el(-0.59, 0.1, 0.03, 0.085, 0.012, 260, 1); el(0, 0.115, 0.1, 0.035, 0.05, 420, 1);
      for (let c = -1; c < 2; c += 2) for (let i = 0; i < 80; i++) { const u = i / 80 - 0.45, p = K(u * 0.44 * e, -0.15 + (u > 0.47 ? (u - 0.47) * 0.5 : 0), c * 0.05); s.add(p[0], p[1], p[2] + 0.8, 0.55, 0.62, 0.66, 0.5); if (i % 40 === 20) for (let q = 0; q < 14; q++) { const p2 = K(u * 0.44 * e, -0.15 + q * 0.006, c * 0.05); s.add(p2[0], p2[1], p2[2] + 0.8, 0.55, 0.62, 0.66, 0.4); } }
      for (let b = 0; b < 4; b++) for (let i = 0; i < 110; i++) for (let k = 0; k < 5; k++) { const th = b * PI / 2 + t * 19 - k * 0.1, q = i / 110 * 0.62, p = K(cos(th) * q, 0.165 + sin(th) * q * 0.2, sin(th) * q); g.add(p[0], p[1], p[2], 0.75, 0.83, 0.9, 0.09 / (k + 1)); }
      for (let i = 0; i < 40; i++) { const th = i / 40 * TAU + t * 30, p = K(-0.59 * e + cos(th) * 0.075, 0.12 + sin(th) * 0.075, 0.02); g.add(p[0], p[1], p[2], 0.75, 0.83, 0.9, 0.12); }
      if ((t * 1.1) % 1 < 0.12) for (let i = 0; i < 24; i++) { const p = K(-0.05 * e + r.normal() * 0.02, -0.11 + r.normal() * 0.02, 0.1); g.add(p[0], p[1], p[2], 1, 0.14, 0.1, 0.4); }
      if (((t + 0.5) * 1.1) % 1 < 0.08) for (let i = 0; i < 20; i++) { const p = K(-0.6 * e + r.normal() * 0.015, 0.18 + r.normal() * 0.015, 0.1); g.add(p[0], p[1], p[2], 1, 1, 1, 0.4); }
      const a0 = K(0.17 * e, -0.1, 0), a1 = V(L[0], ty, L[1]), BM = floor(5200 * (R.px / R.cw / 57) ** 2);
      for (let i = 0; i < BM; i++) { const u = (i + 0.5) / BM, w = 0.018 + u * 0.4, a = r() * TAU, q = sqrt(r()); g.add(a0[0] + (a1[0] - a0[0]) * u + cos(a) * q * w, a0[1] + (a1[1] - a0[1]) * u + sin(a) * q * w * 0.6, a0[2] + (a1[2] - a0[2]) * u, 1, 0.96, 0.84, 0.05 * (1 - u) ** 1.2 * (0.7 + 0.6 * nz(u * 7 - t * 2, a))); }
      for (const q of flakes) { const y = 2 - ((2 - q[1] + t * (0.3 + 0.35 * q[2])) % 4), x = ((q[0] - t * 0.28 + 0.1 * sin(t + q[2] * 40) + 3.4) % 6.8 + 6.8) % 6.8 - 3.4, u = clamp((a0[1] - y) / (a0[1] - a1[1] + 1e-3)), bx = a0[0] + (a1[0] - a0[0]) * u, ib = u > 0 && u < 1 && abs(x - bx) < 0.02 + u * 0.4 ? 0.5 : 0; g.add(x, y, 0.3, 0.88, 0.94, 1, 0.08 + 0.14 * q[2] + ib); }
      s.draw(R, {}); g.draw(R, { glow: true });
    },
  };
});

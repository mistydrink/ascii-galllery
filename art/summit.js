ASCII.register("summit", (opts = {}) => {
  const { ss, rng, kit: { clamp, cloud, camera, noise, paint, ramp } } = ASCII;
  const { sin, cos, sqrt, abs, max, min, floor, ceil, hypot, exp, PI } = Math, TAU = PI * 2;
  const nz = noise(12), r = rng(3), SPAN = 3.9;
  const ridge = (x, y, o) => { let a = 0, w = 0.5, p = 1; for (let i = 0; i < o; i++) { const v = (1 - abs(2 * nz(x, y) - 1)) ** 1.6; a += w * v * p; p = min(1, v * 1.5); const q = x * 1.62 - y * 1.18 + 7; y = x * 1.18 + y * 1.62 + 3; x = q; w *= 0.4; } return a; };
  const hgt = (x, z) => {
    const wx = x + 0.13 * (nz(x * 2 + 30, z * 2) - 0.5), wz = z + 0.13 * (nz(x * 2, z * 2 + 30) - 0.5), d = hypot(wx * 0.92, wz), a = Math.atan2(wz, wx), arm = 1 + 0.2 * cos(a * 3 + 0.8) + 0.09 * cos(a * 5);
    return max(0, 1.95 * exp(-((d / (0.86 * arm)) ** 1.08)) + ridge(wx * 1.25 + 9, wz * 1.25 + 4, 5) * 0.85 * clamp(0.1 + d * 1.0) * (1 - 0.35 * ss(1.2, 1.9, d)) - 0.12);
  };
  const H0 = hgt(0, 0);
  const flakes = Array.from({ length: 420 }, () => [r() * 6.4 - 3.2, r() * 3.4 - 1.7, r() * 2 - 1, 0.6 + r()]);
  const stars = Array.from({ length: 420 }, () => [r() * TAU, r() ** 0.8, r(), r()]);
  let N = 0, T = null, s, g, W, slide = null, last = 0, key = "";
  const build = (d) => {
    N = ceil(SPAN * d * 1.5);
    const F = new Float32Array(N * N), D = SPAN / N, at = (i) => (i + 0.5) * D - SPAN / 2;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) F[j * N + i] = hgt(at(i), at(j));
    const L = [-0.66, 0.5, 0.56], li = -L[0] / D, sx = L[0], sz = L[2];
    const o = { x: [], y: [], z: [], n: [], k: [], sh: [], e: [] };
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const c = j * N + i, x = at(i), z = at(j), e = 1 - ss(1.5, 1.92, hypot(x, z) + 0.16 * (nz(x * 3, z * 3) - 0.5));
      if (e <= 0.01) continue;
      const a = (F[c - 1] - F[c + 1]) / (2 * D), b = (F[c - N] - F[c + N]) / (2 * D), m = 1 / sqrt(a * a + b * b + 1), h = F[c];
      let sh = 1;
      for (let q = 1; q < 34; q++) { const st = q * 0.035, X = floor((x + sx * st + SPAN / 2) / D), Z = floor((z + sz * st + SPAN / 2) / D); if (X < 0 || Z < 0 || X >= N || Z >= N) break; const v = F[Z * N + X] - h - L[1] * st; if (v > 0) sh = min(sh, 1 - clamp(v * 18)); }
      const rock = m < 0.2 + 0.16 * nz(x * 6, z * 6) + (nz(x * 14, h * 22) - 0.5) * 0.12 ? 1 : 0;
      const df = max(0, (a * L[0] + L[1] + b * L[2]) * m), cur = clamp(0.5 + (F[c] * 4 - F[c - 1] - F[c + 1] - F[c - N] - F[c + N]) / (D * D) * 0.0007, 0.6, 1.1);
      o.x.push(x); o.y.push(h); o.z.push(z); o.k.push(rock); o.e.push(e); o.sh.push(df * (0.12 + 0.88 * sh)); o.n.push(cur * (0.4 + 0.6 * m) * (rock ? 0.75 + 0.5 * nz(x * 30, h * 60) : 1));
    }
    T = { n: o.x.length }; for (const k in o) if (k !== "n") T[k] = Float32Array.from(o[k]); T.ao = Float32Array.from(o.n);
    s = cloud(T.n + 9000, 0.85); g = cloud(40000, 1, 1.2);
  };
  const route = (u) => { const a = 2.5 - u * 3.4 + 0.25 * sin(u * 19), d = 1.25 * (1 - u) ** 1.12 + 0.012; return [cos(a) * d, sin(a) * d]; };

  return {
    render: { fontSize: opts.fontSize || 7, ramp: " .,:;-=+*xo%#&@", message: " ", glitchUntil: 1.2, bloom: 0.6 },
    scale: 1, still: 6,
    click(t) { if (!slide || t - slide.t > 7) slide = { t, p: null }; },
    frame(R, t, st) {
      const k0 = `${R.cols}x${R.rows}x${R.w}`, dt = clamp(t - last, 0, 0.06); last = t;
      if (k0 !== key) { key = k0; build(R.px / R.cw); W = ramp(R, " .,:;-=+*xo%#&@"); }
      const yaw = 0.35 + t * 0.045 + st.drag.x * 0.008, V = camera(yaw, clamp(0.24 + st.drag.y * 0.004, 0.06, 1), 0, -0.92, 0.25), gust = 0.5 + 0.5 * sin(t * 0.5 + 1.4 * sin(t * 0.21));
      st.sfx.loop("wind", { wave: "white", filter: "bandpass", cut: 360 + 420 * gust, q: 3.2, gain: 0.05 + 0.07 * gust, glide: 0.35, wet: 0.3 });
      st.sfx.loop("howl", { wave: "white", filter: "bandpass", cut: 820 + 500 * gust, q: 14, gain: 0.05 * gust ** 2, glide: 0.4, wet: 0.5 });
      st.sfx.loop("low", { wave: "brown", cut: 140, gain: 0.35 + 0.3 * gust, glide: 0.5 });
      const { cols, rows } = R, hw = R.w / 2 / R.px, hh = R.h / 2 / R.px, sw = yaw * 0.9;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const x = (i + 0.5) / cols * 2 * hw - hw, y = hh - (j + 0.5) / rows * 2 * hh;
        let cr = 0.006, cg = 0.016, cb = 0.036;
        for (let c = 0; c < 3; c++) {
          const X = x * (0.8 + c * 0.16) - sw + c * 2.1, base = 0.1 + c * 0.36 + 0.17 * sin(X * 1.15 + t * 0.11 + c) + 0.1 * sin(X * 2.9 - t * 0.17), u = y - base;
          if (u < -0.07) continue;
          const ray = 0.35 + 0.65 * nz(X * 15 + 0.7 * sin(y * 2 + t * 0.3) + 20, t * 0.35 + c * 5) ** 1.5, fold = 0.25 + 0.9 * nz(X * 1.6 + 7 + t * 0.06, c * 9 + t * 0.05), l = ss(-0.07, 0.03, u) * exp(-max(0, u) * (2.1 + c * 0.5)) * ray * fold * (0.95 - c * 0.2), hi = clamp(u * 1.5);
          cr += l * (0.1 + 0.55 * hi * hi); cg += l * (0.95 - 0.6 * hi); cb += l * (0.5 + 0.35 * hi);
        }
        const o = j * cols + i; paint(R, o, cr, cg, cb, 0.2 * cr + 0.6 * cg + 0.25 * cb, W); R.Z[o] = -4;
      }
      for (const q of stars) { const x = ((q[0] - sw * 1.1) % TAU + TAU) % TAU - PI, y = 0 + q[1] * hh; if (abs(x) < hw) g.add(x, y, -1, 0.85, 0.92, 1, (0.1 + 0.6 * q[2] ** 4) * (0.65 + 0.35 * sin(t * 3 + q[3] * 60))); }
      const glow = 0.55 + 0.25 * sin(t * 0.3);
      for (let i = 0; i < T.n; i++) {
        const y = T.y[i], x = T.x[i], z = T.z[i], p = V(x, y, z), rock = T.k[i], df = T.sh[i], ao = T.ao[i], e = T.e[i], sp = rock ? 0 : 0.07 * max(0, sin(x * 90 + z * 70 + t * 0.7)) ** 12, am = 0.05 * ao * (0.7 + glow);
        const m = (rock ? 0.4 : 1) * df * ao, l = (m * 1.35 + am + sp) * e, w = m / (m + am * 1.6 + 1e-4);
        s.add(p[0], p[1], p[2], rock ? 0.5 + 0.2 * w : 0.3 + 0.66 * w, rock ? 0.52 + 0.1 * w : 0.68 + 0.24 * w, rock ? 0.62 : 0.86 + 0.14 * w, l);
      }
      const up = V(0, H0, 0);
      for (let i = 0; i < 900; i++) { const u = ((i * 0.61803 + t * (0.16 + 0.12 * gust)) % 1), w = nz(i * 0.7, 3), p = V(0 + u * 1.25 * (0.6 + gust * 0.6), H0 + 0.02 + 0.1 * u * sin(u * 7 - t * 1.6 + w * 3) + (w - 0.5) * 0.22 * u, (nz(i * 0.7, 9) - 0.5) * 0.28 * u - u * 0.25); g.add(p[0], p[1], p[2], 0.8, 0.9, 1, 0.11 * (1 - u) * (0.4 + gust)); }
      for (let k = 0; k < 7; k++) {
        const u = ((t * 0.012 + k * 0.026) % 0.78) + 0.18, [x, z] = route(u), p = V(x, hgt(x, z) + 0.03, z), bob = 0.8 + 0.2 * sin(t * 5 + k * 2);
        for (let q = 0; q < 3; q++) s.add(p[0], p[1] + (q - 1) * 0.012, p[2] + 0.06, 1, 0.86, 0.55, 1);
        const [x2, z2] = route(u + 0.03), q2 = V(x2, hgt(x2, z2) + 0.02, z2);
        for (let q = 0; q < 26; q++) { const f = q / 26; g.add(p[0] + (q2[0] - p[0]) * f * 1.4 + r.normal() * 0.02 * f, p[1] + (q2[1] - p[1]) * f * 1.4 + r.normal() * 0.018 * f, p[2] + 0.1, 1, 0.76, 0.38, 0.2 * bob * (1 - f)); }
      }
      if (slide) {
        const e = t - slide.t;
        if (!slide.p) {
          const a0 = PI / 2 + yaw + (st.pointer.x || 0) * 1.1, sx = cos(a0) * 0.3, sz = sin(a0) * 0.3;
          slide.p = Array.from({ length: 1500 }, () => [sx + r.normal() * 0.09, sz + r.normal() * 0.09, 0, 0, r() * 0.9, 0.6 + r() * 0.8]);
          st.sfx.hit({ wave: "white", cut: 2600, cut2: 300, dur: 0.25, gain: 0.35, wet: 0.7 }); st.sfx.hit({ wave: "brown", cut: 90, cut2: 330, dur: 5.6, attack: 1.3, gain: 1.7, at: 0.12, wet: 0.5 }); st.sfx.hit({ wave: "white", filter: "bandpass", cut: 480, cut2: 900, dur: 4.6, attack: 1.5, gain: 0.13, at: 0.3, wet: 0.5 });
        }
        const D = 0.02;
        for (const q of slide.p) {
          if (e < q[4]) continue;
          const h = hgt(q[0], q[1]), a = (hgt(q[0] + D, q[1]) - h) / D, b = (hgt(q[0], q[1] + D) - h) / D;
          q[2] += (-a * 0.75 - q[2] * 1.5) * dt * q[5]; q[3] += (-b * 0.75 - q[3] * 1.5) * dt * q[5]; q[0] += q[2] * dt; q[1] += q[3] * dt;
          const p = V(q[0], h + 0.015, q[1]), v = hypot(q[2], q[3]), f = (1 - ss(4.2, 6.4, e)) * ss(0, 0.3, e - q[4]);
          s.add(p[0], p[1], p[2] + 0.02, 0.92, 0.97, 1, 0.9 * f);
          g.add(p[0] + r.normal() * 0.03, p[1] + 0.02 + abs(r.normal()) * 0.06 * v * 3, p[2] + 0.05, 0.8, 0.9, 1, 0.16 * f * clamp(v * 3));
        }
        if (e > 6.5) slide = null;
      }
      for (const f of flakes) { const x = ((f[0] + t * f[3] * (0.75 + 0.2 * gust) + 3.2) % 6.4) - 3.2, y = ((f[1] - t * f[3] * 0.25 + 1.7) % 3.4 + 3.4) % 3.4 - 1.7; g.add(x, y, f[2], 0.88, 0.94, 1, 0.14 + 0.1 * f[3]); }
      s.draw(R, {}); g.draw(R, { glow: true });
    },
  };
});

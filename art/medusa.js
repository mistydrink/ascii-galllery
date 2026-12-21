ASCII.register("medusa", (opts = {}) => {
  const { rng, kit: { clamp, cloud } } = ASCII;
  const { sin, cos, sqrt, abs, max, min, floor, PI } = Math, TAU = PI * 2;
  const r = rng(31);
  const jellies = [[0, 0.4, 0.2, 0.66, 0], [-1.7, 0.65, -0.9, 0.36, 2], [1.75, -0.1, -0.7, 0.42, 4], [1.05, 1.02, -1, 0.22, 1], [-0.95, -0.75, -1.05, 0.2, 3]].map(([x, y, z, R, p]) => ({
    x, y, hx: x, hy: y, z, R, p, vx: 0, vy: 0, tail: Array.from({ length: 26 }, () => [x, y]),
    arms: Array.from({ length: R > 0.5 ? 34 : 18 }, (_, i) => [i * 2.39996, 0.3 + 0.65 * r(), 1.1 + r() * 1.4, r() * 6]),
  }));
  const motes = Array.from({ length: 340 }, () => [r() * 6.8 - 3.4, r() * 3.6 - 1.8, r() * 2 - 1.2, r()]);
  let last = 0, g = null, den = 0, startle = -9, sfx = null, beat = 0;
  return {
    render: { fontSize: opts.fontSize || 7, ramp: " .,:;=+*xo%#&@", message: " ", glitchUntil: 1.2, bloom: 0.9 },
    still: 4,
    click(t) { startle = t; for (let i = 0; i < 7; i++) sfx?.hit({ f: 260 + r() * 500, f2: 700 + r() * 900, dur: 0.09, gain: 0.05, at: i * 0.05 + r() * 0.04, pan: r() - 0.5, wet: 0.6 }); sfx?.hit({ wave: "brown", cut: 500, cut2: 90, dur: 0.9, gain: 0.5, wet: 0.5 }); },
    frame(R, t, st) {
      const d = R.px / R.cw;
      if (d !== den) { den = d; g = cloud(Math.ceil(26000 * (d / 44) ** 2) + 60000); }
      const q = (d / 44) ** 2, f1 = d / 44, dt = clamp(t - last, 0, 0.05), hw = R.w / 2 / R.px, hh = R.h / 2 / R.px;
      last = t; sfx = st.sfx;
      sfx.loop("deep", { wave: "brown", cut: 170 + 50 * sin(t * 0.2), gain: 0.55, glide: 0.5 });
      sfx.loop("hum", { f: 55, gain: 0.07 + 0.02 * sin(t * 0.4), wet: 0.6 });
      sfx.loop("hum2", { f: 82.6, gain: 0.035 + 0.02 * sin(t * 0.27), wet: 0.6 });
      if (t > beat) { beat = t + 2.1 + r() * 2.4; const f = [440, 523.25, 587.33, 659.25, 783.99][floor(r() * 5)]; sfx.hit({ f, dur: 2.6, attack: 0.25, gain: 0.03, pan: r() * 1.4 - 0.7, wet: 1 }); sfx.hit({ f: f * 2.01, dur: 1.8, attack: 0.2, gain: 0.009, wet: 1 }); }
      for (let j = 0; j < R.rows; j++) {
        const y = hh - (j + 0.5) / R.rows * 2 * hh, dep = clamp((y / hh + 0.9) / 1.9);
        for (let i = 0; i < R.cols; i++) {
          const x = (i + 0.5) / R.cols * 2 * hw - hw, u = x * (0.8 - y * 0.12) + y * 0.42;
          const b = max(0, sin(u * 3.1 + sin(t * 0.21) * 1.4) * 0.5 + sin(u * 7.3 - t * 0.19) * 0.3 + sin(u * 13.1 + t * 0.33) * 0.2);
          const l = b * dep ** 1.5 * 0.85 + dep ** 3 * 0.13;
          if (l > 0.02) g.add(x, y, 0, 0.1, 0.36 + 0.2 * dep, 0.62, l);
        }
      }
      for (const [k, j] of jellies.entries()) {
        const fright = Math.exp(-max(0, t - startle) * 0.9) * (t >= startle ? 1 : 0), ph = t * (1.5 + 0.2 * (k % 3)) + j.p + (t >= startle ? min(t - startle, 3) * 1.3 : 0), pul = max(0, sin(ph)) ** 2;
        const on = k === 0 && st.pointer.on && abs(st.pointer.x) < 1.05 && abs(st.pointer.y) < 1.05;
        const tx = on ? st.pointer.x * hw * 0.85 : j.hx + 0.25 * sin(t * 0.3 + j.p), ty = on ? -st.pointer.y * hh * 0.75 + 0.2 : j.hy + 0.18 * sin(t * 0.42 + j.p) + fright * 0.5;
        const push = 0.35 + pul * 1.1;
        j.vx += ((tx - j.x) * 1.4 - j.vx * 1.6) * dt * push; j.vy += ((ty - j.y) * 1.4 - j.vy * 1.6) * dt * push;
        j.x += j.vx * dt * 1.4; j.y += j.vy * dt * 1.4;
        const lean = clamp(j.vx * 0.55, -0.7, 0.7), cl = cos(lean), sl = sin(lean), wd = j.R * (1 - 0.22 * pul), ht = j.R * (0.7 + 0.18 * pul), glow = 0.85 + 0.45 * pul + fright * 0.8;
        const P = (x, y, z) => [j.x + x * cl + y * sl, j.y - x * sl + y * cl, j.z + z];
        let ax = j.x, ay = j.y;
        for (const c of j.tail) { c[0] += (ax - c[0]) * min(1, dt * 9); c[1] += (ay - c[1]) * min(1, dt * 9); ax = c[0]; ay = c[1]; }
        const drag = (u) => { const c = j.tail[min(25, floor(u * 26))]; return [c[0] - j.x, c[1] - j.y]; };
        const m = floor(6400 * (j.R / 0.6) ** 1.6 * q);
        for (let i = 0; i < m; i++) {
          const u = sqrt((i + 0.5) / m), th = i * 2.39996 + t * 0.08, v = u * 1.78, rib = abs(sin(th * 8)), hem = u > 0.92 ? (u - 0.92) * 0.5 * sin(th * 16 + t * 3) : 0, sx = sin(v), p = P(sx * cos(th) * wd, cos(v) * ht + hem, sx * sin(th) * wd * 0.9), rim = (1 - abs(sx * sin(th))) ** 2, spot = u > 0.35 && u < 0.8 && sin(th * 24 + 1) * sin(u * 34) > 0.72 ? 0.14 : 0;
          g.add(p[0], p[1], p[2], 1, 0.4 + 0.32 * rim + spot, 0.42 + 0.16 * u, (0.024 + 0.1 * rim + (rib < 0.1 ? 0.11 : 0) + (u > 0.95 ? 0.17 : 0) + spot) * glow);
        }
        for (let i = 0, n2 = floor(1500 * (j.R / 0.6) ** 1.6 * q); i < n2; i++) {
          const u = sqrt((i + 0.5) / n2), th = i * 2.39996, v = u * 1.4, p = P(sin(v) * cos(th) * wd * 0.62, cos(v) * ht * 0.66 + 0.02, sin(v) * sin(th) * wd * 0.6);
          g.add(p[0], p[1], p[2], 1, 0.5, 0.4, 0.035 * glow);
        }
        const loops = floor(110 * f1 * (0.4 + j.R));
        for (let c = 0; c < 4; c++) for (let i = 0; i < loops; i++) { const a = i / loops * TAU, o = c * PI / 2 + t * 0.08, k2 = 0.11 + 0.025 * sin(a * 3), p = P((cos(o) * 0.24 + cos(a) * k2) * wd, ht * 0.5 + 0.05 * sin(a * 2), (sin(o) * 0.24 + sin(a) * k2) * wd); g.add(p[0], p[1], p[2], 1, 0.86, 0.55, 0.24 * glow); }
        const nT = floor(100 * f1);
        j.arms.forEach(([a, rd, len, f], i) => {
          const arm = i % 5 === 0;
          for (let s = 0; s < nT; s++) {
            const u = s / nT, w = (arm ? 0.1 : 0.06) * u, dr = drag(u * (arm ? 0.6 : 0.95)), x = cos(a) * wd * rd * (1 - u * 0.4) + w * sin(u * 7 - ph * 1.2 + f) * 2.2, y = -ht * 0.1 - u * len * j.R * (arm ? 1.15 : 1.6) * (1 - 0.1 * pul), z = sin(a) * wd * rd + w * cos(u * 6 - ph + f), p = P(x, y, z), fl = (1 - u) ** 0.7, X = p[0] + dr[0] * 0.9, Y = p[1] + dr[1] * 0.6;
            if (arm) { const n3 = max(5, floor(7 * f1 * (0.5 + j.R))); for (let e = 0; e < n3; e++) { const o = e / (n3 - 1) * 2 - 1; g.add(X + o * 0.06 * (0.5 + j.R) * (1 - u * 0.6) * sin(u * 26 - ph * 2 + o * 2.4), Y, p[2], 1, 0.66, 0.56, 0.17 * fl * glow); } }
            else { const sp = ((u * 2.2 - t * 0.5 + f) % 1 + 1) % 1 < 0.025 ? 0.7 : 0; g.add(X, Y, p[2], 1, 0.46 + 0.3 * u + sp * 0.3, 0.5, 0.27 * fl * glow + sp * fl); }
          }
        });
      }
      for (const m of motes) { const y = ((m[1] + t * 0.05 * (0.4 + m[3]) + 1.8) % 3.6) - 1.8; g.add(m[0] + 0.05 * sin(t * 0.5 + m[3] * 9), y, m[2], 0.5, 0.75, 0.95, 0.1 + 0.3 * m[3] * (0.5 + 0.5 * sin(t + m[3] * 50))); }
      g.draw(R, { glow: true });
    },
  };
});

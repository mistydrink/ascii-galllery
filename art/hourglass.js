ASCII.register("hourglass", (opts = {}) => {
  const { ss, rng, kit: { clamp, cloud, camera, lathe } } = ASCII;
  const { sin, cos, sqrt, abs, max, min, floor, ceil, exp, PI } = Math, TAU = PI * 2;
  const r = rng(6), live = !!opts.interactive, D = live ? 24 : 14;
  const prof = []; for (let i = 0; i <= 80; i++) { const y = i / 40 - 1, a = abs(y); prof.push([0.05 + 0.5 * sin(PI / 2 * clamp(a * 1.35) ** 1.15) ** 1.35 * sqrt(max(0.05, 1 - ss(0.62, 1.04, a) * 0.72)), y]); }
  const rad = (y) => { const f = (clamp(y, -1, 1) + 1) * 40, i = min(79, floor(f)); return prof[i][0] + (prof[i + 1][0] - prof[i][0]) * (f - i); };
  const inner = (y) => max(0.01, rad(y) - 0.028);
  const vol = (a, b) => { let v = 0; for (let k = 0; k < 80; k++) { const q = inner(a + (b - a) * (k + 0.5) / 80); v += q * q; } return v * abs(b - a) / 80; };
  const V0 = vol(0.02, 0.64), top = [], bot = [];
  { let y = 0.64, z = -0.97; for (let i = 0; i <= 200; i++) { const f = i / 200; while (y > 0.03 && vol(0.02, y) > V0 * (1 - f)) y -= 0.003; while (z < 0 && vol(-0.97, z) < V0 * f) z += 0.003; top.push(y); bot.push(z); } }
  const CAP = [[0, 1], [0.6, 1], [0.63, 1.02], [0.63, 1.05], [0.58, 1.07], [0.58, 1.09], [0.66, 1.11], [0.66, 1.15], [0.62, 1.17], [0, 1.17]];
  const POST = []; for (let i = 0; i <= 60; i++) { const y = i / 30 - 1, a = abs(y); POST.push([0.026 + 0.018 * exp(-((a / 0.09) ** 2)) + 0.012 * exp(-(((a - 0.22) / 0.03) ** 2)) + 0.014 * exp(-(((a - 0.86) / 0.05) ** 2)) + 0.008 * ss(0.28, 0.5, a) * (1 - ss(0.62, 0.8, a)), y]); }
  const motes = Array.from({ length: 260 }, () => [r() * 6 - 3, r() * 3.2 - 1.6, r()]);
  let den = 0, cap, post, glass, s, g, t0 = 0, base = 0, flipT = -9, sfx = null, wasFlip = false;

  const flip = (t) => { if (t - flipT < 1.7) return; base = clamp((t - t0) / D); flipT = t; wasFlip = true; sfx?.hit({ wave: "white", filter: "bandpass", cut: 260, cut2: 900, q: 1, dur: 0.95, attack: 0.35, gain: 0.16, wet: 0.2 }); sfx?.hit({ wave: "white", filter: "highpass", cut: 3200, dur: 0.9, attack: 0.4, gain: 0.05, at: 0.3 }); for (const [f, k] of [[150, 0.5], [390, 0.2], [2200, 0.03]]) sfx?.hit({ f, f2: f * 0.8, dur: 0.14, gain: k, at: 1.28, wet: 0.3 }); };
  return {
    volume: 1.8,
    render: { fontSize: opts.fontSize || 7, ramp: " .,:;-=+*xo%#&@", message: " ", glitchUntil: 1.2, bloom: 0.6 },
    scale: 1.02, still: 7,
    click: flip,
    frame(R, t, st) {
      sfx = st.sfx;
      const d = R.px / R.cw;
      if (d !== den) { den = d; cap = lathe(CAP, d * 1.2); post = lathe(POST, d * 1.5); glass = lathe(prof, d * 0.8); s = cloud(ceil(42000 * (d / 40) ** 2) + 9000, 0.6); g = cloud(ceil(glass.length / 6) + 4000, 1, 1.3); }
      const q2 = (d / 40) ** 2;
      if (t - t0 > D + 2 && flipT < t0) flip(t);
      let f = clamp((t - t0) / D), an = 0;
      if (flipT >= t0) { const e = (t - flipT) / 1.35; if (e >= 1) { t0 = t - (1 - base) * D; flipT = t0 - 1; f = 1 - base; } else { an = PI * (e * e * (3 - 2 * e)); f = base; } }
      const flow = an === 0 && f < 0.997;
      sfx.loop("sand", { wave: "white", filter: "bandpass", cut: 5200 - 1400 * f, q: 0.9, gain: flow ? 0.05 : 0, glide: 0.08, wet: 0.1 });
      sfx.loop("sand2", { wave: "white", filter: "bandpass", cut: 1500, q: 1.4, gain: flow ? 0.012 : 0, glide: 0.08 });
      const W = camera(t * 0.22 + st.drag.x * 0.01, clamp(0.17 + st.drag.y * 0.004, -0.3, 0.9), 0, 0, 0.3), O = W(0, 0, 0), ca = cos(an), sa = sin(an), rot = (p) => [p[0] * ca - p[1] * sa, p[0] * sa + p[1] * ca, p[2]], V = (x, y, z) => rot(W(x, y, z)), Nn = (x, y, z) => { const p = W(x, y, z); return rot([p[0] - O[0], p[1] - O[1], p[2] - O[2]]); };
      const LD = [-0.55, 0.55, 0.63], solid = (m, sg, ox, oz, col, grain) => {
        for (let i = 0; i < m.length; i += 6) {
          const n = Nn(m[i + 3], m[i + 4] * sg, m[i + 5]); if (n[2] < -0.2) continue;
          const y = m[i + 1] * sg, p = V(m[i] + ox, y, m[i + 2] + oz), df = max(0, n[0] * LD[0] + n[1] * LD[1] + n[2] * LD[2]), rim = (1 - abs(n[2])) ** 3 * 0.18, gr = 0.8 + 0.2 * sin((m[i] + ox) * grain + 3 * sin((m[i + 2] + oz) * 6)), warm = 0.16 * max(0, 1 - abs(abs(y) - 1) * 9) * (y * sg > 0 ? 1 : 0);
          s.add(p[0], p[1], p[2], min(1, col[0] + df ** 20), min(1, col[1] + df ** 20), min(1, col[2] + df ** 20), (0.09 + 0.5 * df) * gr + rim + df ** 20 * 0.6 + warm * 0);
        }
      };
      solid(cap, 1, 0, 0, [0.72, 0.4, 0.2], 34); solid(cap, -1, 0, 0, [0.72, 0.4, 0.2], 34);
      for (let c = 0; c < 4; c++) { const a = c * PI / 2 + 0.4; solid(post, 1, cos(a) * 0.535, sin(a) * 0.535, [0.82, 0.48, 0.24], 60); }
      const Up = an > PI / 2;
      for (let i = 0; i < glass.length; i += 6) {
        const n = Nn(glass[i + 3], glass[i + 4], glass[i + 5]), rim = (1 - abs(n[2])) ** 3.2, sp = max(0, n[0] * -0.62 + n[1] * 0.36 + n[2] * 0.7) ** 46, sp2 = max(0, n[0] * 0.7 + n[1] * -0.2 + n[2] * 0.66) ** 60, l = rim * 0.2 + (n[2] > 0 ? sp * 0.7 + sp2 * 0.3 : sp * 0.12);
        if (l > 0.012) { const p = V(glass[i], glass[i + 1], glass[i + 2]); g.add(p[0], p[1], p[2], 0.68 + sp * 0.3, 0.88, 1, l); }
      }
      const fi = f * 200, k = min(199, floor(fi)), u0 = fi - k, T = top[k] + (top[k + 1] - top[k]) * u0, B = bot[k] + (bot[k + 1] - bot[k]) * u0;
      const grain = (i) => ((i * 7919) % 101) / 101;
      const body = (y0, y1, m) => { for (let i = 0; i < m; i++) { const th = i * 2.39996, y = y0 + (y1 - y0) * ((i * 0.618034) % 1), q = inner(y), n = Nn(cos(th), 0, sin(th)); if (n[2] < -0.1) continue; const p = V(cos(th) * q, y, sin(th) * q), df = max(0, n[0] * LD[0] + n[1] * LD[1] + n[2] * LD[2]), e = grain(i); s.add(p[0], p[1], p[2], 1, 0.68 + e * 0.12, 0.3 + e * 0.16, 0.13 + 0.62 * df + e * 0.13); } };
      const surf = (y, hf, m, slope) => { const Rr = inner(y); for (let i = 0; i < m; i++) { const u = sqrt((i + 0.5) / m), th = i * 2.39996, q = u * Rr, h = hf(q), n = Nn(-cos(th) * slope, 1, -sin(th) * slope), p = V(cos(th) * q, y + h, sin(th) * q), df = max(0, (n[0] * LD[0] + n[1] * LD[1] + n[2] * LD[2]) / sqrt(1 + slope * slope)), e = grain(i), rip = 0.9 + 0.1 * sin(q * 90 - (flow ? t * 6 : 0)); s.add(p[0], p[1], p[2] + 0.004, 1, 0.76 + e * 0.12, 0.42 + e * 0.16, (0.24 + 0.72 * df) * rip + e * 0.1); } };
      if (f < 0.997) { const dip = min(0.3, T * 0.5), rr = inner(T); body(0.0, T, ceil(9000 * q2 * (0.25 + T))); surf(T, (q) => -dip * (1 - q / rr) * ss(0, 0.05, f) * (an ? 1 : 1), ceil(5200 * q2 * rr / 0.5), 0.6); }
      if (f > 0.002) { const rr = inner(B), pk = min(0.24, rr * 0.5) * ss(0, 0.04, f); body(-0.985, B, ceil(9000 * q2 * (0.1 + B + 1))); surf(B, (q) => pk * (1 - (q / rr)) ** 1.15, ceil(5600 * q2 * rr / 0.5), -0.5);
        if (flow) { const land = B + pk; for (let i = 0; i < 900; i++) { const u = (i * 0.618034 + t * 1.35) % 1, y = 0.06 - (0.06 - land) * u * u, w = 0.007 + 0.011 * u, a = i * 2.39996, p = V(cos(a) * w, y, sin(a) * w); s.add(p[0], p[1], p[2] + 0.02, 1, 0.84, 0.5, 0.75 + 0.25 * grain(i)); }
          for (let i = 0; i < 110; i++) { const a = r() * TAU, e = r(), q = e * 0.15, p = V(cos(a) * q, land - q * 0.4 + sin(e * PI) * 0.06, sin(a) * q); s.add(p[0], p[1], p[2] + 0.03, 1, 0.86, 0.55, 0.85 - e * 0.5); }
          for (let q = rr * ((t * 0.7) % 1), i = 0; i < 90; i++) { const a = i / 90 * TAU, p = V(cos(a) * q, B + pk * (1 - q / rr) ** 1.15 + 0.004, sin(a) * q); s.add(p[0], p[1], p[2] + 0.01, 1, 0.9, 0.6, 0.6 * (1 - q / rr)); } } }
      for (const q of motes) { const y = ((q[1] - t * 0.035 * (0.3 + q[2]) + 1.6) % 3.2 + 3.2) % 3.2 - 1.6, x = q[0] + 0.07 * sin(t * 0.35 + q[2] * 20), w = exp(-(((x + y * 0.35 + 0.5) / 0.9) ** 2)); g.add(x, y, -0.7, 1, 0.78, 0.5, 0.04 + 0.42 * q[2] ** 2 * w); }
      const floorY = -1.17; for (let i = 0, m = ceil(9000 * q2); i < m; i++) { const u = sqrt((i + 0.5) / m), th = i * 2.39996, x = cos(th) * u * 2.1, z = sin(th) * u * 2.1, p = W(x, floorY, z), sd = clamp((Math.hypot(x - 0.18, z + 0.1) - 0.5) * 2.2), wood = 0.7 + 0.3 * sin(z * 26 + 2.5 * sin(x * 2.2)); s.add(p[0], p[1], p[2], 0.62, 0.36, 0.2, 0.15 * (1 - u) ** 1.2 * sd * wood); }
      s.draw(R, {}); g.draw(R, { glow: true });
    },
  };
});

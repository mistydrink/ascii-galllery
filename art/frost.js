ASCII.register("frost", (opts = {}) => {
  const { ss, rng, kit: { clamp, cloud, noise, paint, ramp } } = ASCII;
  const { sin, cos, sqrt, abs, max, min, floor, ceil, hypot, exp, atan2, PI } = Math, TAU = PI * 2;
  const OPEN = 1.4, WAKE = 2.7, BLINK1 = 4.6, SPIN_UP = 5.1, BLINK2 = 6.9, HOLD = 8.2, ARMS = 6, IRIS = 0.47, PUPIL = 0.13;
  const BRANCHES = [[0.36, 0.36], [0.56, 0.32], [0.76, 0.22]];
  const r = rng(7), nz = noise(19), LX = -0.42, LY = 0.55, LZ = 0.72;
  const lids = (x, b) => { const u = clamp(x, -1, 1), w = 1 - u * u, shut = -0.12 * w + 0.03 * u; return [shut + b * (0.56 * w ** 0.7 - 0.06 * u - shut), shut + b * (-0.34 * w ** 0.95 + 0.02 * u - shut)]; };
  const opened = (t) => { let b = ss(OPEN, OPEN + 1.2, t); for (const at of [BLINK1, BLINK2]) b *= 1 - ss(at - 0.18, at, t) * (1 - ss(at, at + 0.28, t)); return b; };
  const fbm = (x, y) => nz(x, y) * 0.55 + nz(x * 2.1 + 9, y * 2.1 + 4) * 0.3 + nz(x * 4.3 + 20, y * 4.3 + 8) * 0.15;
  const lash = [];
  for (let i = 0; i < 64; i++) { const x = -0.94 + i / 63 * 1.92 + (r() - 0.5) * 0.02; lash.push([x, 1, (0.17 + 0.2 * ss(-0.9, 0.75, x) + r() * 0.05) * (1 - 0.35 * ss(0.8, 1, abs(x))), x * 0.62 + (r() - 0.5) * 0.14, r()]); }
  for (let i = 0; i < 44; i++) { const x = -0.82 + i / 43 * 1.72; lash.push([x, -1, 0.07 + 0.06 * ss(-0.6, 0.8, x) + r() * 0.03, x * 0.5 + (r() - 0.5) * 0.18, r()]); }
  const flakes = Array.from({ length: 230 }, () => [r() * 5.6 - 2.8, r() * 3.4 - 1.7, r()]);
  const shards = Array.from({ length: 260 }, () => [r() * TAU, 0.6 + r() * 1.7, r(), r()]);
  let gaze = [0, 0], spin = 0, last = 0, key = "", W, FERN, pts = null, glow = null, played = {}, sac = [0, 0, 0], irisT = null;

  const build = (R, hw, hh) => {
    const n = R.cols * R.rows; FERN = new Float32Array(n * 2);
    const seeds = []; const fr = rng(5);
    for (let i = 0; i < 46; i++) { const a = i / 46 * TAU + fr() * 0.1, x = cos(a) * 1.02, w = lids(clamp(x, -1, 1), 1), y = sin(a) > 0 ? w[0] + 0.05 : w[1] - 0.05; seeds.push([x * 1.03, y, atan2(sin(a) * 1.1, cos(a)) + (fr() - 0.5) * 0.35, 0.5 + fr() * 0.75, 0]); }
    const plot = (x, y, l, d) => { const i = floor((x + hw) / (2 * hw) * R.cols), j = floor((hh - y) / (2 * hh) * R.rows); if (i < 0 || j < 0 || i >= R.cols || j >= R.rows) return; const o = (j * R.cols + i) * 2; if (l > FERN[o]) { FERN[o] = l; FERN[o + 1] = d; } };
    const grow = (x, y, a, len, lv, d0) => {
      const st = 0.007, m = ceil(len / st), curl = (fr() - 0.5) * 0.9;
      for (let k = 0; k < m; k++) {
        const u = k / m; a += curl * st; x += cos(a) * st; y += sin(a) * st; plot(x, y, (lv ? 0.34 : 0.55) * (1 - u * 0.75) / (1 + lv * 0.3), d0 + u * len);
        if (lv < 2 && k % (lv ? 6 : 7) === 3) for (const s of [-1, 1]) grow(x, y, a + s * (1.0 + fr() * 0.12), (len * 0.34) * (1 - u) * (0.75 + fr() * 0.4), lv + 1, d0 + u * len);
      }
    };
    for (const [x, y, a, len] of seeds) grow(x, y, a, len, 0, 0);
  };
  const seg = (px, py, x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, k = clamp(((px - x0) * dx + (py - y0) * dy) / (dx * dx + dy * dy + 1e-9)); return hypot(px - x0 - k * dx, py - y0 - k * dy); };
  const crystal = (rho, ang, grown, burst) => {
    const st = TAU / ARMS, k = ((Math.round((ang - spin) / st) % ARMS) + ARMS) % ARMS, g = grown[k];
    if (g <= 0) return 0;
    let a = ang - spin - Math.round((ang - spin) / st) * st;
    const x = rho * cos(a), y = abs(rho * sin(a)), r0 = PUPIL + 0.015, R1 = 0.27 + 0.05 * burst, end = r0 + R1 * g;
    let d = seg(x, y, r0, 0, end, 0) - 0.007 - 0.006 * (1 - clamp((x - r0) / R1));
    for (const [f, len] of BRANCHES) if (g > f) { const x0 = r0 + R1 * f, l = len * R1 * min(1, (g - f) / 0.2) * 1.15; d = min(d, seg(x, y, x0, 0, x0 + l * 0.5, l * 0.866) - 0.0045); }
    if (g > 0.96) d = min(d, abs(x + y * 0.58 - end - 0.004) + max(0, y - 0.035) - 0.004);
    return clamp(1 - d / 0.011);
  };

  return {
    volume: 1.7,
    render: { fontSize: opts.fontSize || 7, ramp: " .,:;-=+*xo%#&@", message: " ", typed: "", glitchUntil: 0, bloom: 0.75 },
    scale: 1.2, still: 9,
    frame(R, t, st) {
      const hw = R.w / 2 / R.px, hh = R.h / 2 / R.px, k0 = `${R.cols}x${R.rows}x${R.w}`, dt = clamp(t - last, 0, 0.06); last = t;
      if (k0 !== key) { key = k0; build(R, hw, hh); W = ramp(R, " .,:;-=+*xo%#&@"); pts = cloud(60000, 0.7); glow = cloud(12000, 1, 1.2); }
      const sfx = st.sfx, once = (n, at, f) => { if (t >= at && !played[n]) { played[n] = 1; if (t < at + 0.5) f(); } };
      let b = opened(min(t, HOLD));
      const after = t - HOLD;
      if (after > 0) { const k = (after + 4.5) % 6.7; b *= 1 - ss(0, 0.11, k) * (1 - ss(0.12, 0.34, k)); }
      const out = ss(0.6, 1.5, t), wake = ss(WAKE, WAKE + 1.2, t), up = ss(SPIN_UP, BLINK2 - 0.3, t) * (1 - ss(BLINK2, BLINK2 + 0.9, t)), burst = ss(BLINK2 - 0.05, BLINK2 + 0.08, t), kick = exp(-max(0, t - BLINK2 - 0.1) / 0.45) * burst;
      spin -= dt * TAU * (0.018 * wake + 0.5 * up);
      const grown = Array.from({ length: ARMS }, (_, k) => ss(WAKE + 0.2 * k, WAKE + 0.2 * k + 0.9, t));
      if (t > sac[2]) sac = [(r() - 0.5) * 0.035, (r() - 0.5) * 0.02, t + 0.25 + r() * 0.8];
      const p = st.pointer, on = p.on && t > HOLD - 1.5, gx = (on ? clamp(p.x, -1.15, 1.15) * 0.5 : 0.12 * sin(t * 0.55)) + sac[0], gy = (on ? clamp(p.y, -1.15, 1.15) * 0.3 : 0.05 * sin(t * 0.8)) + sac[1], e0 = 1 - exp(-dt * 9);
      gaze[0] += (gx - gaze[0]) * e0; gaze[1] += (gy - gaze[1]) * e0;
      sfx.loop("cold", { wave: "white", filter: "bandpass", cut: 520 + 140 * sin(t * 0.4), q: 4, gain: 0.035 + 0.02 * sin(t * 0.27), glide: 0.4, wet: 0.3 });
      sfx.loop("glass", { f: 987.8, gain: 0.004 + 0.012 * up + 0.004 * sin(t * 0.8), wet: 1, glide: 0.3 });
      sfx.loop("glass2", { f: 1318.5 + 3 * sin(t), gain: 0.003 + 0.009 * up, wet: 1, glide: 0.3 });
      sfx.loop("whirl", { wave: "white", filter: "bandpass", cut: 900 + 2600 * up, q: 3, gain: 0.07 * up, glide: 0.1 });
      for (let k = 0; k < ARMS; k++) once("a" + k, WAKE + 0.2 * k, () => { for (let q = 0; q < 5; q++) sfx.hit({ wave: "white", filter: "highpass", cut: 3500 + r() * 4000, dur: 0.02 + r() * 0.03, gain: 0.07, at: q * 0.05 + r() * 0.05, wet: 0.5 }); sfx.hit({ f: [880, 987.8, 1174.7, 1318.5, 1568, 1760][k], dur: 1.6, gain: 0.05, wet: 1 }); });
      once("b", BLINK2, () => { for (const f of [440, 659.3, 987.8, 1318.5, 1975.5]) sfx.hit({ f, dur: 3, gain: 0.07, wet: 1 }); for (let q = 0; q < 26; q++) sfx.hit({ wave: "white", filter: "highpass", cut: 2500 + r() * 6000, dur: 0.02 + r() * 0.05, gain: 0.12, at: r() * 0.5, pan: r() * 1.6 - 0.8, wet: 0.6 }); sfx.hit({ wave: "brown", cut: 300, cut2: 60, dur: 1.4, gain: 0.9, wet: 0.4 }); });

      const cx = cos(gaze[0]), sx = sin(gaze[0]), cy = cos(gaze[1]), sy = sin(gaze[1]), pup = PUPIL * (1.18 - 0.28 * wake + 0.05 * sin(t * 1.1) - 0.3 * kick), sT = t - BLINK2 - 0.1, lk = t - WAKE - 2;
      const gl = ss(0, 7, t - 1.2), reach = 0.02 + gl * 0.95 + burst * 0.35 * ss(0, 1.2, sT);
      for (let j = 0; j < R.rows; j++) for (let i = 0; i < R.cols; i++) {
        const o = j * R.cols + i, x = (i + 0.5) / R.cols * 2 * hw - hw, y = hh - (j + 0.5) / R.rows * 2 * hh - 0.02, [top, bot] = lids(x, b);
        let cr = 0, cg = 0, cb = 0;
        if (abs(x) < 1 && y < top && y > bot) {
          const yy = y - 0.06, z = sqrt(max(0.02, 1.25 - x * x - yy * yy)) / 1.118, nx = x / 1.118, ny = yy / 1.118;
          const x1 = nx * cx - z * sx, z1 = nx * sx + z * cx, ly = ny * cy + z1 * sy, rho = hypot(x1, ly) * 1.06, ang = atan2(ly, x1);
          const df = 0.35 + 0.65 * max(0, nx * LX + ny * LY + z * LZ), sh = (0.3 + 0.7 * ss(0, 0.2, top - y)) * (0.7 + 0.3 * ss(0, 0.09, y - bot)) * (0.55 + 0.45 * ss(1.02, 0.72, abs(x)));
          if (rho < IRIS) {
            const u = clamp((rho - pup) / (IRIS - pup)), wob = 0.5 * nz(cos(ang) * 3 + 9, sin(ang) * 3 + rho * 9), f1 = nz(ang * 13 + 90 + wob * 2, rho * 5) , f2 = nz(ang * 31 + 200, rho * 9 + 7), fib = 0.45 + 0.5 * f1 + 0.35 * f2, col = 0.36 + 0.06 * nz(ang * 5 + 50, 3), collar = exp(-(((u - col) / 0.07) ** 2)), crypt = ss(0.62, 0.8, nz(cos(ang) * 7 + 30, sin(ang) * 7 + rho * 15)) * ss(0.35, 0.6, u) * 0.6, limb = 1 - ss(0.76, 1, u) * 0.82, caus = max(0, (x1 * -LX + ly * -LY) / (rho + 0.05)) ** 1.5 * ss(0.15, 0.7, u) * 0.75;
            const br = (0.2 + 0.62 * fib + 0.4 * collar) * limb * (1 - crypt) * (0.75 + 0.5 * wake) * (1 + caus) * (1 + kick * 0.9), hot = exp(-u * 3.4) * 0.75 + collar * 0.35 + caus * 0.25;
            cr = br * (0.05 + 0.5 * hot); cg = br * (0.3 + 0.55 * hot); cb = br * (0.92 + 0.08 * hot);
            let c = crystal(rho, ang, grown, burst);
            if (up > 0.05) { const d = up * 0.09; c = (c + crystal(rho, ang + d, grown, burst) + crystal(rho, ang + d * 2, grown, burst)) / 3; }
            const spark = 0.8 + 0.3 * sin(ang * 6 + t * 2 + rho * 30); cr += (0.95 * spark - cr) * c; cg += (1.05 * spark - cg) * c; cb += (1.15 * spark - cb) * c;
            const pu = ss(pup + 0.012, pup - 0.012, rho); cr *= 1 - pu; cg *= 1 - pu; cb *= 1 - pu;
            const ring = exp(-(((rho - pup - 0.012) / 0.009) ** 2)) * wake * 0.8; cr += ring * 0.7; cg += ring * 0.95; cb += ring;
          } else {
            const v = fbm(x1 * 5 + 40, ly * 9 + 20), vein = ss(0.035, 0.0, abs(nz(x1 * 4 + 9, ly * 11 + 60) - 0.5)) * ss(0.55, 0.95, rho) * 0.3, e = ss(IRIS, IRIS + 0.045, rho), pink = ss(0.7, 1, abs(x));
            const w = (0.4 + 0.14 * v) * e * 0.85; cr = w * (0.8 + 0.18 * pink + vein * 0.4); cg = w * (0.87 - vein * 0.9 - 0.12 * pink); cb = w * (1 - vein * 0.6 - 0.05 * pink); if (x < -0.9 + 0.04 * y) { cr = 0.42; cg = 0.27; cb = 0.32; }
          }
          cr *= df * sh; cg *= df * sh; cb *= df * sh;
          const wx = nx + 0.2, wy = ny - 0.2, win = max(abs(wx) / 0.062, abs(wy + wx * 0.1) / 0.085); if (win < 1 && b > 0.5 && abs(wx) > 0.007 && abs(wy) > 0.009) { cr = cr * 0.2 + 0.95; cg = cg * 0.2 + 1; cb = cb * 0.2 + 1; }
          const s2 = exp(-(((nx - 0.2) ** 2 + (ny + 0.19) ** 2) / 0.0011)) * 0.55; cr += s2 * 0.7; cg += s2 * 0.85; cb += s2;
          const wet = exp(-(((y - bot - 0.014) / 0.01) ** 2)) * 0.45 * b * (0.4 + 0.6 * nz(x * 24, 2)); cr += wet * 0.8; cg += wet * 0.95; cb += wet;
        } else {
          const u = clamp(abs(x) / 1.02), dT = y - (y > (top + bot) / 2 ? top : 9e9), dB = (y <= (top + bot) / 2 ? bot : -9e9) - y, dd = abs(x) < 1 ? max(0, y > (top + bot) / 2 ? y - top : bot - y) : hypot(abs(x) - 1, y - 0.02);
          const fy = 0.13 + 0.6 * max(0, 1 - x * x) ** 0.62 - 0.05 * x + 0.05 * b, fold = abs(x) < 1.05 ? exp(-(((y - fy) / 0.02) ** 2)) * 0.6 * (1 - u ** 3) : 0, lidm = abs(x) < 1 && y > top && y < fy ? 1 : 0;
          const tex = 0.75 + 0.5 * fbm(x * 9 + 30, y * 9 + 30), skin = (0.1 + 0.13 * lidm * ss(0, 0.16, y - top)) * exp(-dd * 1.35) * tex * (0.75 + 0.5 * clamp(-x * 0.4 + y * 0.8 + 0.4)) * (1 - fold), rim = abs(x) < 1.01 ? exp(-((dd / 0.014) ** 2)) * 0.36 * (1 - u ** 4) : 0;
          cr = skin * 0.62 + rim * 0.75; cg = skin * 0.72 + rim * 0.72; cb = skin + rim * 0.85;
          const f = FERN[o * 2]; if (f > 0) { const g = ss(FERN[o * 2 + 1], FERN[o * 2 + 1] + 0.08, reach), tw = 0.7 + 0.5 * nz(x * 11 + t * 0.5, y * 11) ** 2 + kick * 0.7, edge = exp(-(((FERN[o * 2 + 1] - reach) / 0.06) ** 2)) * 0.5, l = f * (g * tw + edge * g); cr += l * 0.55; cg += l * 0.85; cb += l * 1.05; }
        }
        for (const [q, sz] of [[lk, 0.4], [sT, 1]]) if (q > 0 && q < 1.8) { const rad = 0.5 + 2.6 * sz * q ** 0.7, w = 0.75 * sz * exp(-q / 0.42) * exp(-(((hypot(x, y / 0.78) - rad) / 0.07) ** 2)); cr += w * 0.6; cg += w * 0.88; cb += w; }
        cr *= out; cg *= out; cb *= out;
        paint(R, o, cr, cg, cb, 0.28 * cr + 0.48 * cg + 0.26 * cb, W);
      }
      const d = R.px / R.cw * 1.2;
      for (const [x, s, len, dir, q] of lash) {
        const [top, bot] = lids(x, b), y0 = s > 0 ? top + 0.01 : bot - 0.008, m = ceil(len * d * 1.8), up2 = s > 0 ? -0.35 + 1.35 * b : -1, tilt = dir + sin(t * 1.1 + x * 3) * 0.02;
        for (let k = 0; k < m; k++) { const u = k / m, X = x + sin(tilt) * len * (u + 0.25 * u * u), Y = y0 + len * up2 * (u - 0.32 * u * u) + (s > 0 ? 0.045 * u : 0), fr = u > 0.45 ? 1 : 0.55; pts.add(X, Y + 0.02, 0, 0.62 + 0.38 * fr, 0.8 + 0.2 * fr, 1, (s > 0 ? 0.5 + 0.4 * u : 0.3) * out * (0.8 + 0.3 * q)); if (s > 0 && u < 0.4) pts.add(X + 0.009, Y + 0.02, 0, 0.7, 0.85, 1, 0.4 * out); }
        if (s > 0 && q > 0.45) { const X = x + sin(tilt) * len * 1.25, Y = y0 + len * up2 * 0.68 + 0.065; glow.add(X, Y, 0, 0.85, 0.97, 1, out * (0.15 + 0.4 * max(0, sin(t * 1.7 + q * 90)) ** 6)); }
      }
      if (sT > 0 && sT < 2.4) for (const q of shards) { const e = sT * (1 + q[2]), rd = 0.35 + q[1] * (1 - exp(-e * 1.5)), X = cos(q[0]) * rd * 1.35, Y = sin(q[0]) * rd - sT * sT * 0.12; for (let k = 0; k < 4; k++) glow.add(X - cos(q[0]) * k * 0.014, Y - sin(q[0]) * k * 0.014, 0, 0.75, 0.93, 1, 0.55 * exp(-sT * 1.4) * (1 - k * 0.2) * (0.5 + 0.5 * sin(t * 20 + q[3] * 60))); }
      for (const f of flakes) { const y = 1.7 - ((1.7 - f[1] + t * (0.06 + 0.13 * f[2])) % 3.4), x = f[0] + 0.12 * sin(t * 0.5 + f[2] * 40); glow.add(x, y, 0, 0.75, 0.9, 1, (0.06 + 0.34 * f[2] ** 3) * out); }
      pts.draw(R, {}); glow.draw(R, { glow: true });
    },
  };
});

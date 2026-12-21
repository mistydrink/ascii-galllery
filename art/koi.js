ASCII.register("koi", (opts = {}) => {
  const { rng, kit: { clamp, cloud, noise, paint, ramp } } = ASCII;
  const { sin, cos, sqrt, abs, max, min, floor, ceil, hypot, atan2, exp, PI } = Math, TAU = PI * 2;
  const r = rng(77), nz = noise(5), rings = [], CREAM = [1, 0.95, 0.88], RED = [1, 0.26, 0.1], GOLD = [1, 0.66, 0.16], INK = [0.16, 0.19, 0.27];
  const COATS = [[CREAM, RED], [GOLD, [1, 0.84, 0.42]], [CREAM, INK], [RED, CREAM], [[0.9, 0.92, 0.95], [0.62, 0.7, 0.8]], [CREAM, [1, 0.42, 0.14]], [INK, [1, 0.5, 0.18]], [CREAM, RED]];
  const J = 26;
  const fish = COATS.map((c, i) => { const x = -2.1 + i * 0.6, y = (i % 2 ? 0.7 : -0.7) + r() * 0.3, a = r() * TAU; return { c, a, w: 0, sp: 0.28, k: i * 7.3, sz: 0.85 + r() * 0.45, z: 0.25 - i * 0.03, ph: r() * 9, B: Array.from({ length: J }, (_, q) => [x - cos(a) * q * 0.03, y - sin(a) * q * 0.03]) }; });
  const pads = [[-1.95, -0.85, 0.3, 0.6, 1], [-2.25, -0.25, 0.22, 2.4, 0], [-1.55, -1.12, 0.2, 4, 0], [1.95, 0.75, 0.31, 3.6, 0], [2.25, 0.2, 0.2, 1, 0], [1.45, 1.08, 0.22, 5, 1], [2.35, -1.0, 0.27, 2, 0], [-2.3, 1.1, 0.24, 3, 0]];
  const petals = Array.from({ length: 13 }, () => [r() * 6 - 3, r() * 3 - 1.5, r() * TAU, 0.6 + r() * 0.8]);
  let last = 0, S = null, nd = 1, sfx = null, drip = 0, s = null, den = 0, sh = null, W, floorA, floorB, floorC;
  const drop = (x, y, t, a) => { rings.push([x, y, t, a]); if (rings.length > 14) rings.shift(); };
  const plop = (g, f, pan) => { sfx?.hit({ f: f, f2: f * 2.3, dur: 0.11, gain: g, pan, wet: 0.45 }); sfx?.hit({ wave: "white", filter: "bandpass", cut: 1300, q: 1, dur: 0.12, gain: g * 0.35, pan, wet: 0.3 }); };

  return {
    volume: 2.6,
    render: { fontSize: opts.fontSize || 7, ramp: " .,:;~=+*xo%#&@", message: " ", glitchUntil: 1.2, bloom: 0.42 },
    scale: 1, still: 5,
    click(t) {
      if (!S) return;
      const x = S.pointer.x * S.hw, y = -S.pointer.y * S.hh;
      drop(x, y, t, 1); plop(0.4, 210, S.pointer.x * 0.8);
      for (const f of fish) { const dx = f.B[0][0] - x, dy = f.B[0][1] - y, d = hypot(dx, dy); if (d < 1.5) { f.flee = atan2(dy, dx); f.sp = 1.5 + (1.5 - d) * 0.6; } }
    },
    frame(R, t, st) {
      const dt = clamp(t - last, 0, 0.05), hw = R.w / 2 / R.px, hh = R.h / 2 / R.px, { cols, rows } = R, n = cols * rows, d0 = R.px / R.cw;
      last = t; S = st; S.hw = hw; S.hh = hh; sfx = st.sfx;
      if (d0 !== den || sh.length !== n) { den = d0; s = cloud(ceil(26000 * (d0 / 40) ** 2) + 30000, 0.8); sh = new Float32Array(n); W = ramp(R, " .,:;~=+*xo%#&@");
        floorA = new Float32Array(n); floorB = new Float32Array(n); floorC = new Float32Array(n);
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
          const o = j * cols + i, X = (i + 0.5) / cols * 2 * hw - hw, Y = hh - (j + 0.5) / rows * 2 * hh;
          const px = X * 7 + 40, py = Y * 9 + 40, fx = floor(px), fy = floor(py); let m1 = 9, idp = 0;
          for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const k = nz(fx + u + 0.01, fy + v + 0.01), l = nz(fx + u + 20.01, fy + v + 7.01), q = hypot(fx + u + 0.2 + k * 0.6 - px, fy + v + 0.2 + l * 0.6 - py); if (q < m1) { m1 = q; idp = k; } }
          const st1 = clamp(1.1 - m1 * 1.35) ** 0.7, tone = 0.45 + idp * 0.75, deep = 0.45 + 0.75 * nz(X * 0.9, Y * 0.9 + 4);
          floorA[o] = st1; floorB[o] = tone; floorC[o] = deep;
        }
      }
      sfx.loop("stream", { wave: "white", filter: "bandpass", cut: 1100 + 260 * sin(t * 1.7) + 180 * sin(t * 4.1), q: 1.6, gain: 0.022, glide: 0.1 });
      sfx.loop("stream2", { wave: "white", filter: "bandpass", cut: 2300 + 500 * sin(t * 2.9), q: 3, gain: 0.008, glide: 0.08 });
      if (t > drip) { drip = t + 0.12 + r() * 0.5; sfx.hit({ f: 500 + r() * 900, f2: 900 + r() * 1300, dur: 0.05, gain: 0.012 + r() * 0.014, pan: -0.6 + r() * 0.3, wet: 0.5 }); }
      if (t > nd) { nd = t + 1.2 + r() * 2.4; const f = fish[floor(r() * fish.length)]; if (r() < 0.4 && abs(f.B[0][0]) < hw) { drop(f.B[0][0], f.B[0][1], t, 0.6); plop(0.1, 320, f.B[0][0] / hw); } else drop((r() * 2 - 1) * hw, (r() * 2 - 1) * hh, t, 0.32); }
      while (rings.length && t - rings[0][2] > 4) rings.shift();

      sh.fill(1);
      const stamp = (x, y, rd, k) => { const c0 = floor((x - rd + hw) / (2 * hw) * cols), c1 = ceil((x + rd + hw) / (2 * hw) * cols), r0 = floor((hh - y - rd) / (2 * hh) * rows), r1 = ceil((hh - y + rd) / (2 * hh) * rows); for (let j = max(0, r0); j < min(rows, r1); j++) for (let i = max(0, c0); i < min(cols, c1); i++) { const a = (i + 0.5) / cols * 2 * hw - hw - x, b = hh - (j + 0.5) / rows * 2 * hh - y, q = hypot(a, b) / rd; if (q < 1) sh[j * cols + i] = min(sh[j * cols + i], 1 - k * (1 - q ** 3)); } };

      for (const f of fish) {
        const h = f.B[0]; f.sp += (0.26 + 0.12 * sin(t * 0.3 + f.k) - f.sp) * dt * 0.8;
        let turn = (nz(f.k, t * 0.3) - 0.5) * 2.6;
        const ex = max(0, abs(h[0]) - hw * 0.72) / (hw * 0.28), ey = max(0, abs(h[1]) - hh * 0.6) / (hh * 0.4), e = min(1, max(ex, ey));
        if (e > 0) turn = turn * (1 - e) + sin(atan2(-h[1] * 1.4, -h[0]) - f.a) * 2.6 * e;
        for (const o of fish) if (o !== f) { const dx = h[0] - o.B[4][0], dy = h[1] - o.B[4][1], q = hypot(dx, dy); if (q < 0.55) turn += sin(atan2(dy, dx) - f.a) * (0.55 - q) * 6; }
        if (f.flee !== undefined) { turn += sin(f.flee - f.a) * 9; if (f.sp < 0.8) f.flee = undefined; }
        f.w += (turn - f.w) * dt * 5; f.a += clamp(f.w, -3.4, 3.4) * dt * (0.6 + f.sp); f.ph += dt * (4 + f.sp * 8);
        h[0] += cos(f.a) * f.sp * dt; h[1] += sin(f.a) * f.sp * dt;
        const sg = 0.033 * f.sz, B = f.B;
        for (let i = 1; i < J; i++) { const p = B[i - 1], q = B[i], d = hypot(q[0] - p[0], q[1] - p[1]) || 1e-5; q[0] = p[0] + (q[0] - p[0]) / d * sg; q[1] = p[1] + (q[1] - p[1]) / d * sg; }
        f.N = B.map((_, i) => { const a = B[max(0, i - 1)], b = B[min(J - 1, i + 1)], dx = a[0] - b[0], dy = a[1] - b[1], d = hypot(dx, dy) || 1; return [dx / d, dy / d]; });
        f.at = (u) => { const v = clamp(u, 0, 1) * (J - 1), i = min(J - 2, floor(v)), k = v - i, o = sin(u * 7 - f.ph) * 0.05 * u ** 1.5 * f.sz * (0.7 + f.sp), a = f.N[i], b = f.N[i + 1], tx = a[0] + (b[0] - a[0]) * k, ty = a[1] + (b[1] - a[1]) * k; return [B[i][0] + (B[i + 1][0] - B[i][0]) * k - ty * o, B[i][1] + (B[i + 1][1] - B[i][1]) * k + tx * o, tx, ty]; };
        for (let q = 0; q <= 8; q++) { const p = f.at(q / 8); stamp(p[0] + 0.1, p[1] - 0.14, (0.1 * sin(PI * (0.12 + q / 8 * 0.8)) + 0.03) * f.sz * 1.25, 0.62); }
      }
      const PD = pads.map(([x, y, rd, a, fl]) => [x * hw / 2.55 + 0.02 * sin(t * 0.6 + a), y * hh / 1.43 + 0.015 * cos(t * 0.5 + a), rd, a + 0.05 * sin(t * 0.3 + a), fl]);
      for (const [x, y, rd] of PD) stamp(x + 0.08, y - 0.12, rd * 1.05, 0.6);

      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const o = j * cols + i, x = (i + 0.5) / cols * 2 * hw - hw, y = hh - (j + 0.5) / rows * 2 * hh;
        let gx = 0, gy = 0, hi = 0;
        for (const q of rings) { const dx = x - q[0], dy = y - q[1], d = hypot(dx, dy) || 1e-4, e = t - q[2], w = d - e * 0.6; if (w > 0.12 || w < -0.75) continue; const a = sin(w * 34) * exp(-(((w + 0.18) / 0.22) ** 2)) * q[3] * exp(-e * 0.85); gx += dx / d * a; gy += dy / d * a; hi += max(0, a); }
        const X = x + gx * 0.1, Y = y + gy * 0.1;
        const a = nz(X * 2.4 + t * 0.2, Y * 2.4 - t * 0.11), b = nz(X * 2.7 - t * 0.16 + 30, Y * 2.7 + t * 0.18 + 9), c = max(0, 1 - abs(a - b) * 6) ** 3 * (0.35 + 0.9 * nz(X * 1.3 - t * 0.1 + 60, Y * 1.3));
        const st1 = floorA[o], tone = floorB[o], deep = floorC[o];
        const l0 = (0.02 + 0.15 * st1 * tone + c * 0.26) * sh[o] * deep, l = l0 + hi * 0.75 + max(0, gx * -0.6 + gy * 0.7) * 0.28;
        paint(R, o, 0.12 + st1 * tone * 0.22 + c * 0.25 + hi * 0.7, 0.5 + c * 0.35 + hi * 0.4, 0.56 + c * 0.25 + hi * 0.4, l, W, 0.7);
        R.Z[o] = -2;
      }
      const cx = d0 * 1.25, cyd = R.px / R.ch * 1.3;
      for (const f of fish) {
        const len = sg0(f), nu = ceil(len * cx), wm = 0.105 * f.sz, nv = ceil(wm * 2 * cx);
        for (let i = 0; i < nu; i++) {
          const u = i / nu, [x, y, tx, ty] = f.at(u), w = wm * (u < 0.16 ? sqrt(1 - ((0.16 - u) / 0.17) ** 2) : 1 - 0.86 * ((u - 0.16) / 0.84) ** 1.35) + 0.004;
          for (let j = 0; j <= nv; j++) {
            const v = j / nv * 2 - 1, b = sqrt(max(0, 1 - v * v)), pat = nz(u * 4.6 + f.k, v * 1.1 + f.k * 3) > 0.5 && u > 0.06, c = pat ? f.c[1] : f.c[0], sc = 0.86 + 0.14 * sin(u * 110 + (j % 2) * PI), eye = abs(u - 0.085) < 0.018 && abs(abs(v) - 0.72) < 0.2 ? 0.05 : 1, sp = abs(v + 0.3) < 0.14 && u > 0.08 && u < 0.75 ? 0.22 : 0;
            const l = (0.3 + 0.55 * b) * (u > 0.2 ? sc : 1) * eye + sp;
            s.add(x - ty * v * w, y + tx * v * w, f.z + 0.3 + 0.06 * b, min(1, c[0] + sp), min(1, c[1] + sp), min(1, c[2] + sp), l);
          }
        }
        const fan = (p, dx, dy, ln, spr, sw, z, fork) => { const na = ceil(spr * 2 * ln * cx * 1.4) + 4, nr = ceil(ln * cx * 1.3); for (let a = 0; a <= na; a++) for (let q = 1; q < nr; q++) { const o = a / na * 2 - 1, e = q / nr, an = o * spr + sw * e, d = e * ln * (fork ? 0.62 + 0.38 * abs(o) : 1 - 0.25 * o * o), ex = dx * cos(an) - dy * sin(an), ey = dx * sin(an) + dy * cos(an); s.add(p[0] + ex * d, p[1] + ey * d, z, f.c[0][0], f.c[0][1], f.c[0][2], (0.62 - 0.34 * e) * (abs(sin(o * 11)) < 0.3 ? 1.25 : 0.72)); } };
        const T = f.at(1), T2 = f.at(0.9), dx = T[0] - T2[0], dy = T[1] - T2[1], dl = hypot(dx, dy) || 1;
        fan(T, dx / dl, dy / dl, 0.25 * f.sz, 0.6, sin(-f.ph + 5.6) * 0.5, f.z + 0.2, 1);
        for (let c = -1; c < 2; c += 2) { const p = f.at(0.24), q = f.at(0.6), sw = 0.25 * sin(f.ph * 0.4 + c); fan([p[0] - p[3] * c * wm * 0.8, p[1] + p[2] * c * wm * 0.8], -p[2] * 0.6 - p[3] * c * 0.8, -p[3] * 0.6 + p[2] * c * 0.8, 0.17 * f.sz, 0.45, sw * c, f.z + 0.2, 0); fan([q[0] - q[3] * c * wm * 0.5, q[1] + q[2] * c * wm * 0.5], -q[2] * 0.8 - q[3] * c * 0.6, -q[3] * 0.8 + q[2] * c * 0.6, 0.09 * f.sz, 0.35, 0, f.z + 0.2, 0); }
        const D = f.at(0.42); for (let i = 0; i < 40; i++) { const q = f.at(0.3 + i / 40 * 0.3); s.add(q[0], q[1], f.z + 0.4, 1, 1, 1, 0.55); }
        const H = f.at(0.01); for (let c = -1; c < 2; c += 2) for (let i = 0; i < 12; i++) { const e = i / 12 * 0.06 * f.sz; s.add(H[0] + H[2] * e * 0.6 - H[3] * c * (0.03 + e * 0.5), H[1] + H[3] * e * 0.6 + H[2] * c * (0.03 + e * 0.5), f.z + 0.35, 1, 0.9, 0.75, 0.6); }
      }
      for (const [x, y, rd, a, fl] of PD) {
        const m = ceil(rd * rd * PI * cx * cyd * 1.6);
        for (let i = 0; i < m; i++) { const d = sqrt((i + 0.5) / m), th = i * 2.39996, w = ((th - a) % TAU + TAU) % TAU; if (w < 0.36 * (0.4 + d)) continue; const vein = abs(sin(w * 6.5)) < 0.12 + 0.05 / (d + 0.2), lt = 0.8 + 0.3 * (cos(th) * -0.5 + sin(th) * 0.6), e = d > 0.93; s.add(x + cos(th) * d * rd, y + sin(th) * d * rd, 0.75, e ? 0.5 : 0.2, vein ? 0.86 : 0.62, e ? 0.3 : 0.32, (e ? 0.75 : vein ? 0.62 : 0.3 + 0.2 * d) * lt); }
        for (let i = 0; i < 5; i++) { const q = i * 2.4 + a + 1, dd = rd * (0.35 + 0.1 * i); s.add(x + cos(q) * dd, y + sin(q) * dd, 0.8, 0.9, 1, 1, 1); }
        if (fl) for (let k = 0; k < 4; k++) { const np = 11 - k * 2, L = rd * (0.78 - k * 0.17); for (let p = 0; p < np; p++) { const an = p / np * TAU + k * 0.4 + a, nr = ceil(L * cx * 1.4); for (let q = 1; q <= nr; q++) { const e = q / nr, w = sin(e * PI) ** 0.8 * L * 0.27, nw = ceil(w * 2 * cx * 1.3) + 1; for (let v = 0; v <= nw; v++) { const o = v / nw * 2 - 1; s.add(x + cos(an) * e * L - sin(an) * o * w, y + sin(an) * e * L + cos(an) * o * w, 0.82 + k * 0.05 + e * 0.02, 1, 0.42 + 0.45 * e * (1 - k * 0.1) + k * 0.06, 0.62 + 0.3 * e, (0.5 + 0.45 * e) * (abs(o) > 0.75 ? 0.6 : 1)); } } } }
        if (fl) for (let i = 0; i < 60; i++) { const q = i * 2.4, e = sqrt(i / 60) * rd * 0.13; s.add(x + cos(q) * e, y + sin(q) * e, 1.1, 1, 0.82, 0.25, 0.95); }
      }
      for (const p of petals) {
        p[0] += dt * 0.035 * p[3]; p[1] -= dt * 0.012 * p[3]; p[2] += dt * 0.12;
        if (p[0] > hw + 0.1) { p[0] = -hw - 0.1; p[1] = (r() * 2 - 1) * hh; }
        for (let i = 0; i < 90; i++) { const e = sqrt((i + 0.5) / 90), th = i * 2.39996, a = cos(th) * e * 0.055, b = sin(th) * e * 0.034 * (1 - cos(th) * 0.4); s.add(p[0] + a * cos(p[2]) - b * sin(p[2]), p[1] + a * sin(p[2]) + b * cos(p[2]), 0.7, 1, 0.74, 0.82, 0.75 + 0.2 * e); }
      }
      s.draw(R, {});
      function sg0(f) { return 0.033 * f.sz * (J - 1); }
    },
  };
});

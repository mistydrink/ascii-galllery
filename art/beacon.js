ASCII.register("beacon", (opts = {}) => {
  const { ss, rng, kit: { clamp, noise } } = ASCII;
  const { sin, cos, sqrt, abs, min, max, exp, floor, hypot, atan2, PI } = Math;
  const TAU = PI * 2, small = (opts.quality || 1) < 0.6;
  const M = small ? 128 : 256, SPAN = 24, INV = M / SPAN, MASK = M - 1;
  const H = new Float32Array(M * M), LUT = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) LUT[i] = 2 * ((1 + cos(i / 1024 * TAU)) / 2) ** 2.1 - 0.72;
  const WAVES = [[1, -3, 0.3], [-2, -3, 0.24], [2, -4, 0.15], [-1, -5, 0.12], [4, -5, 0.075], [-5, -4, 0.06], [3, -8, 0.05], [-6, -8, 0.036], [9, -7, 0.026], [-4, -13, 0.022], [13, -9, 0.015], [-14, -12, 0.012]]
    .map(([x, z, a], i) => ({ x, z, a: a * 1.4, w: sqrt(3.4 * TAU * hypot(x, z) / SPAN), p: i * 1.7 }));
  const nz = noise(21), r = rng(4);
  const SEA = " .,-~;=+*xo%#@", SKY = " .,:;=+*o#", ROCK = " .:;=x%#@";
  const LX = 5.4, LZ = 15, TOP = 4.75, dist = hypot(LX, LZ), nxL = LX / dist, nzL = LZ / dist;
  const drops = Array.from({ length: small ? 90 : 260 }, () => [r(), r(), 0.7 + r() * 0.6]);
  let bolt = null, next = 5, flash = 0, last = 0, S = null, T = null, lift = 0.4, boatA = 0, horn = 3, bell = 0, tilt = 0;

  const field = (t) => {
    H.fill(0);
    const st = 1024 / M;
    for (const w of WAVES) {
      const ph = (w.p + t * w.w) / TAU * 1024;
      for (let j = 0; j < M; j++) {
        let k = floor(((w.z * j * st + ph) % 1024 + 1024) % 1024);
        const o = j * M, dx = w.x * st + 1024, a = w.a;
        for (let i = 0; i < M; i++) { H[o + i] += LUT[k & 1023] * a; k += dx; }
      }
    }
  };
  const at = (x, z) => {
    const X = x * INV + 4096, Y = z * INV + 4096, i = X | 0, j = Y | 0, u = X - i, v = Y - j, a = (j & MASK) * M, b = ((j + 1) & MASK) * M, c = i & MASK, d = (i + 1) & MASK;
    return (H[a + c] * (1 - u) + H[a + d] * u) * (1 - v) + (H[b + c] * (1 - u) + H[b + d] * u) * v;
  };

  const tower = (u, y, t) => {
    const env = max(0, sin(t * 0.9 + 0.6 * sin(t * 0.37))) ** 3, sp = nz(u * 3.2 + 40, y * 2.4 - t * 2.6);
    const spray = (abs(u) < 3.6 && y < (0.5 + env * 2.2) * (1 - (u / 3.8) ** 2) * (0.35 + nz(u * 1.7, 9)) && sp > 0.4 + y * 0.16) ? 1 : 0;
    const top = 1.25 * (1 - (abs(u) / 3.1) ** 1.8) * (0.62 + 0.55 * nz(u * 1.9 + 7, 3)) + 0.12;
    if (spray && y > top - 0.5) return [0.8, 0.9, 0.95, 0.5 + 0.4 * sp, 1];
    if (y < top) { const f = nz(u * 4 + 11, y * 5) * 0.6 + nz(u * 11, y * 12 + 5) * 0.4; return [0.5, 0.52, 0.58, 0.08 + 0.36 * f * ss(0, 0.3, top - y + 0.12) + 0.12 * (1 - ss(0, 0.12, top - y)), 0]; }
    const w = 0.46 - (y - 0.8) * 0.052, sh = (e) => 0.2 + 0.75 * max(0, sin((1 - (e + 1) / 2) * PI * 0.95 + 0.1)) ** 1.3;
    if (y < 4.3 && abs(u) < w) { const e = u / w, red = floor((y - 0.8) / 0.7) % 2, win = abs(e - 0.1) < 0.16 && ((y - 1.55) % 1.4 + 1.4) % 1.4 < 0.2; return win ? [1, 0.8, 0.45, 0.95, 2] : red ? [0.92, 0.22, 0.18, sh(e), 0] : [0.92, 0.94, 0.98, sh(e), 0]; }
    if (y >= 4.3 && y < 4.44 && abs(u) < 0.5) return [0.62, 0.66, 0.72, 0.62, 0];
    if (y >= 4.44 && y < 4.62 && abs(u) < 0.48 && (abs(u) > 0.43 || abs(((u + 9) * 9) % 1 - 0.5) < 0.16)) return [0.6, 0.64, 0.7, 0.4, 0];
    if (y >= 4.44 && y < 5 && abs(u) < 0.27) return [1, 0.92, 0.66, 1, 2];
    if (y >= 5 && y < 5.5 && abs(u) < 0.36 * (1 - (y - 5) / 0.52)) return [0.85, 0.2, 0.17, 0.5 - u * 0.7, 0];
    if (y < 1.62 && y > 0.7 && u > -1.75 && u < -0.72) { if (abs(u + 1.5) < 0.1 && y > 1.05 && y < 1.3 || abs(u + 1) < 0.1 && y > 1.05 && y < 1.3) return [1, 0.76, 0.36, 1, 2]; return y > 1.42 ? [0.5, 0.2, 0.18, 0.42, 0] : [0.75, 0.76, 0.8, 0.42, 0]; }
    return null;
  };

  const boat = (u, y) => {
    const bow = u > 0 ? u * u * 0.16 : u * u * 0.05, len = 0.86 + y * 0.35;
    if (y > -0.2 && y < 0.17 + bow && u > -0.78 - y * 0.1 && u < len) return y > 0.1 + bow ? [0.95, 0.93, 0.88, 0.8, 0] : y > 0.02 + bow ? [0.8, 0.26, 0.16, 0.72, 0] : [0.18, 0.36, 0.5, 0.55, 0];
    if (u > -0.5 && u < 0.08 && y >= 0.12 && y < 0.6) return y > 0.54 ? [0.8, 0.26, 0.16, 0.7, 0] : y > 0.34 && y < 0.49 && abs(((u + 0.5) / 0.19) % 1 - 0.5) < 0.34 ? [1, 0.82, 0.45, 1, 2] : [0.9, 0.9, 0.88, 0.62, 0];
    if (abs(u + 0.16) < 0.02 && y >= 0.6 && y < 1.32) return [0.7, 0.68, 0.62, 0.6, 0];
    if (hypot(u + 0.16, y - 1.35) < 0.055) return [1, 0.9, 0.6, 1, 2];
    const rope = 1.3 - abs(u + 0.16) * 1.12;
    if (y > 0.2 && abs(y - rope) < 0.018 && u < 0.86 && u > -0.8) return [0.6, 0.6, 0.6, 0.3, 0];
    return null;
  };

  const strike = (t, x) => {
    const pts = [];
    const fork = (a, b, n, dx) => { for (let k = 0; k < n; k++) { const x1 = a + (r() - 0.5) * 0.05 + dx, y1 = b + 0.018 + r() * 0.022; pts.push([a, b, x1, y1]); if (r() < 0.16 && n > 7) fork(x1, y1, 5, (r() - 0.5) * 0.05); a = x1; b = y1; } };
    fork(x, 0, 13, 0);
    if (S) { const far = 0.25 + r() * 0.9, pan = x * 2 - 1; S.sfx.hit({ wave: "white", cut: 5200, cut2: 300, dur: 0.35, gain: 0.16, at: far * 0.6, pan, wet: 0.5 }); S.sfx.hit({ wave: "brown", cut: 420, cut2: 60, dur: 3.6, gain: 1.1, attack: 0.05, at: far, pan, wet: 0.8 }); S.sfx.hit({ wave: "brown", cut: 160, cut2: 50, dur: 5, gain: 0.8, attack: 0.6, at: far + 0.5, pan: -pan * 0.4, wet: 0.8 }); }
    bolt = { t, pts }; flash = 1; next = t + 7 + r() * 9;
  };

  return {
    render: { fontSize: opts.fontSize || 7, ramp: ".:;=+*xo%#&@" + "-~,", message: " ", glitchUntil: 1.2, bloom: 0.5 },
    still: 6,
    click(t) { strike(t, S ? clamp((S.pointer.x + 1) / 2, 0.05, 0.95) : 0.4); },
    frame(R, t, st) {
      S = st;
      const { cols, rows, cw, ch, w, h, index } = R, n = cols * rows, dt = clamp(t - last, 0, 0.1);
      last = t;
      if (!T || T.length !== n) T = new Float32Array(n);
      if (t > next) strike(t, 0.12 + r() * 0.76);
      if (bolt && t - bolt.t > 0.16 && t - bolt.t < 0.24) flash = max(flash, 0.8);
      flash *= exp(-dt * 7);
      field(t);
      const id = (s) => [...s].map((c) => (c === " " ? -1 : index.get(c))), sea = id(SEA), sky = id(SKY), rock = id(ROCK);
      const F = h * 0.95, cz = t * 0.25, want = max(at(0, cz), at(0, cz + 1) * 0.9);
      lift += (want - lift) * min(1, dt * 1.6);
      const CY = lift + 0.98, yaw = (st.drag.x || 0) * 0.0024, pitch = clamp(-0.1 + 0.018 * sin(t * 0.8) + (st.drag.y || 0) * 0.0012, -0.45, 0.22), roll = 0.022 * sin(t * 0.63) + 0.012 * sin(t * 1.1);
      const cyw = cos(yaw), syw = sin(yaw), cp = cos(pitch), sp = sin(pitch), cr = cos(roll), sr = sin(roll);
      const ba = t * 0.8, bx = [cos(ba), cos(ba + PI)], bz = [sin(ba), sin(ba + PI)], lampY = TOP - 0.1;
      const mx = -0.42, my = 0.3, mz = 0.86;
      const BZ = 6.6, BX = -2.3 + 0.5 * sin(t * 0.13), bh = at(BX, BZ + cz), slope = (at(BX + 0.6, BZ + cz) - at(BX - 0.6, BZ + cz)) / 1.2;
      st.sfx.loop("swell", { wave: "brown", cut: 330 + 260 * clamp(want), gain: 0.5 + 0.45 * clamp(want + 0.2), wet: 0.15, glide: 0.5 });
      st.sfx.loop("wash", { wave: "white", filter: "bandpass", cut: 900 + 500 * sin(t * 0.7), q: 0.5, gain: 0.03 + 0.05 * clamp(want), glide: 0.6 });
      st.sfx.loop("rain", { wave: "white", filter: "highpass", cut: 4200, gain: 0.018 });
      st.sfx.loop("wind", { wave: "white", filter: "bandpass", cut: 420 + 170 * sin(t * 0.31) + 90 * sin(t * 0.83), q: 5, gain: 0.05 + 0.03 * sin(t * 0.47), glide: 0.4 });
      if (t > horn) { horn = t + 24; for (const [f, g2] of [[98, 0.2], [123.5, 0.13], [196, 0.05]]) st.sfx.hit({ wave: "sawtooth", f, cut: 420, dur: 2.9, attack: 0.5, gain: g2, pan: 0.35, wet: 0.9 }); }
      if (slope * tilt < 0 && abs(slope) > 0.02 && t > bell) { bell = t + 1.6; for (const [f, g2] of [[1318, 0.03], [2637, 0.014], [3550, 0.008]]) st.sfx.hit({ f, dur: 1.4, gain: g2, pan: -0.35, wet: 0.5 }); }
      tilt = slope;
      boatA += (Math.atan(slope) * 0.85 - boatA) * min(1, dt * 4);
      const cb = cos(boatA), sb = sin(boatA), flare = max(0, (-bx[0] * nxL - bz[0] * nzL)) ** 60 + max(0, (-bx[1] * nxL - bz[1] * nzL)) ** 60;
      const put = (o, cr2, cg, cb2, l, ramp) => {
        if (l < 0.02) return;
        const m = max(cr2, cg, cb2) || 1, q = min(1, l) ** 0.62, c = ramp[min(ramp.length - 1, floor(q * ramp.length))], k = (0.3 + 0.8 * q) / m;
        if (c < 0) return;
        R.L[o] = 0.5; R.CR[o] = min(1, cr2 * k); R.CG[o] = min(1, cg * k); R.CB[o] = min(1, cb2 * k); R.force[o] = c;
      };
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const o = j * cols + i, px = ((i + 0.5) * cw + R.ox - w / 2) / F, py = (h / 2 - (j + 0.5) * ch - R.oy) / F, sx = px * cr - py * sr, sy = px * sr + py * cr;
        const a = sy * cp + sp, b = cp - sy * sp, dx0 = sx * cyw + b * syw, dz0 = -sx * syw + b * cyw, il = 1 / hypot(dx0, a, dz0), dx = dx0 * il, dy = a * il, dz = dz0 * il;
        let hit = 1e9, hh = 0;
        if (dy < 0.2) {
          let s = 0.6;
          for (let k = 0; k < 46 && s < 46; k++) {
            const y = CY + dy * s;
            if (dy > 0 && y > 2.1) break;
            const g = y - at(dx * s, dz * s + cz);
            if (g < 0.006 + s * 0.0008) { hit = s; break; }
            s += g * 0.62 + s * 0.011;
          }
          if (hit === 1e9 && dy < -0.008) hit = min(60, -CY / dy);
        }
        T[o] = hit;
        let cR, cG, cB, l, ramp = sea, solid = null, lit = 0;
        const den = dx * nxL + dz * nzL;
        if (den > 0.2) {
          const s = dist / den;
          if (s < hit) { const u = (dx * s - LX) * nzL - (dz * s - LZ) * nxL, y = CY + dy * s - 0.15; if (abs(u) < 3.9 && y < 5.6 && y > -0.6) solid = tower(u, y, t); if (solid) hit = s; }
        }
        if (dz > 0.1) {
          const s = BZ / dz;
          if (s < hit) { const u = dx * s - BX, y = CY + dy * s - bh - 0.1; if (abs(u) < 1.5 && y > -0.8 && y < 1.7) { const q = boat(u * cb + y * sb, -u * sb + y * cb); if (q) { solid = q; hit = s; } } }
        }
        if (solid) { [cR, cG, cB, l] = solid; if (solid[4] !== 2) l = l * (0.75 + flash * 0.9); ramp = rock; }
        else if (hit < 1e8) {
          const x = dx * hit, z = dz * hit + cz, e = 0.1 + hit * 0.006;
          hh = at(x, z);
          let gx = (at(x + e, z) - at(x - e, z)) / (2 * e), gz = (at(x, z + e) - at(x, z - e)) / (2 * e);
          const df = 0.34 * exp(-hit * 0.07), q = 4.7, qx = x * q + t * 0.5, qz = z * q, d0 = at(qx, qz);
          gx += (at(qx + 0.2, qz) - d0) * df * 3; gz += (at(qx, qz + 0.2) - d0) * df * 3;
          const inv = 1 / sqrt(gx * gx + gz * gz + 1), nx = -gx * inv, ny = inv, nz2 = -gz * inv;
          const vd = -(dx * nx + dy * ny + dz * nz2), fr = 0.04 + 0.96 * (1 - clamp(vd)) ** 5;
          const rx = dx + 2 * vd * nx, ry = dy + 2 * vd * ny, rz = dz + 2 * vd * nz2, mo = max(0, rx * mx + ry * my + rz * mz);
          const crest = ss(0.2, 1.5, hh + d0 * 0.22), spec = mo ** 60 * 0.75 + mo ** 9 * 0.1, back = clamp(0.4 + nz2 * 1.25 - nx * 0.75) ** 1.4;
          const st2 = nz(x * 1.3 + nx * 2, z * 4.2), lace = abs(nz(x * 2.6 + 9, z * 2.6 + t * 0.12) - nz(x * 2.6 + 30, z * 2.6 - t * 0.1)), foam = max(ss(0.95, 1.55, hh + (st2 - 0.5) * 0.95 + d0 * 0.3), (lace < 0.05 ? 0.5 : 0) * ss(-0.4, 0.8, hh + st2 * 0.3) * exp(-hit * 0.08));
          const lx = x - LX, lz = z - cz - LZ, ld = hypot(lx, lz), la = atan2(lz, lx);
          for (let k = 0; k < 2; k++) { const dA = abs(((la - ba - k * PI) % TAU + TAU * 1.5) % TAU - PI); lit = max(lit, 1 - dA / (0.13 + 0.25 / (ld + 0.4))); }
          lit = clamp(lit) ** 0.8 * clamp(1.25 - ld * 0.035) * clamp(0.35 + (-(nx * lx + nz2 * lz) / (ld + 0.1)) * 1.6 + foam * 0.6);
          const path = exp(-(((dx * nzL - dz * nxL) * 11) ** 2)) * max(0, ry) * 0.16 * (0.4 + flare);
          const fog = exp(-hit * 0.035);
          cR = 0.02 + 0.03 * back + fr * 0.2 + spec * 0.8 + foam * 0.62 + lit * 0.95 + path + flash * 0.3 * (0.3 + back);
          cG = 0.035 + 0.17 * back + crest * 0.34 * back + fr * 0.27 + spec * 0.95 + foam * 0.74 + lit * 0.78 + path * 0.8 + flash * 0.36 * (0.3 + back);
          cB = 0.06 + 0.24 * back + crest * 0.27 * back + fr * 0.34 + spec + foam * 0.8 + lit * 0.45 + path * 0.45 + flash * 0.42 * (0.3 + back);
          cR = cR * fog + 0.045 * (1 - fog); cG = cG * fog + 0.075 * (1 - fog); cB = cB * fog + 0.1 * (1 - fog);
          l = 0.25 * cR + 0.55 * cG + 0.2 * cB;
        } else {
          const e = 1 / (dy + 0.16), ux = dx * e, uz = dz * e, c = nz(ux * 1.6 + t * 0.045, uz * 1.6 + 5) * 0.6 + nz(ux * 4.1 + t * 0.08 + 9, uz * 4.1) * 0.28 + nz(ux * 9 + t * 0.1, uz * 9 + 30) * 0.12, md = dx * mx + dy * my + dz * mz, halo = max(0, md) ** 26, disc = md > 0.9996 ? 1 : 0;
          const v = max(0, c - 0.36) * (0.24 + halo * 0.95 + flash * 1.5) + halo * 0.07 + disc * 0.9 * ss(0.62, 0.42, c);
          cR = v * 0.72; cG = v * 0.86; cB = v; l = v * 0.9; ramp = sky;
        }
        let vol = 0;
        for (let k = 0; k < 2; k++) {
          const wx = -LX, wy = CY - lampY, wz = -LZ, B = dx * bx[k] + dz * bz[k], D = dx * wx + dy * wy + dz * wz, E = bx[k] * wx + bz[k] * wz;
          const ub = max(0, (E - B * D) / (1 - B * B + 1e-5)), sb2 = min(hit, max(0.2, B * ub - D));
          const ex = wx + dx * sb2 - bx[k] * ub, ey = wy + dy * sb2, ez = wz + dz * sb2 - bz[k] * ub, dd = hypot(ex, ey, ez), wd = 0.1 + ub * 0.045;
          vol += exp(-((dd / wd) ** 2)) * (0.62 / (1 + ub * 0.055)) * (1 + 1.6 * max(0, -B) ** 8);
        }
        const gl = dx * nxL + dz * nzL > 0 ? hypot((dx * nzL - dz * nxL), dy - (lampY - CY) / dist) : 9, halo2 = exp(-gl * 32) * 0.55 + flare * (exp(-gl * 9) * 0.8), bl = exp(-hypot(dx * BZ / max(0.1, dz) - BX + 0.16 * cb + 1.35 * sb, CY + dy * BZ / max(0.1, dz) - bh - 0.1 - 1.35 * cb) * 3.4) * 0.4;
        const add = min(1, vol + halo2 + bl);
        if (add > 0.012) { cR += add; cG += add * 0.84; cB += add * 0.55; l += add * 0.8; if (l > 0.25 && !solid && hit > 1e8) ramp = sky; }
        put(o, cR, cG, cB, l, ramp);
        if (j > 0 && T[o] < 1e8 && !solid) { const up = T[o - cols]; if (up > T[o] * 1.3 + 0.35 && T[o] < 24) { const f = ss(0.4, 1.4, hh); if (r() < 0.75) put(o, 0.45 + 0.45 * f + lit * 0.4, 0.68 + 0.25 * f, 0.76 + 0.2 * f, 0.28 + 0.5 * f + lit * 0.4, sea); if (f > 0.5 && r() < 0.2) for (let k = 1; k < 3; k++) if (j > k && r() < 0.6) put(o - cols * k + (r() * 3 | 0) - 1, 0.8, 0.9, 0.95, 0.1 + 0.16 * r(), rock); } }
      }
      if (bolt && t - bolt.t < 0.3 && (t - bolt.t < 0.09 || t - bolt.t > 0.15)) for (const [x0, y0, x1, y1] of bolt.pts) {
        const m = Math.ceil(max(abs(x1 - x0) * cols, abs(y1 - y0) * rows)) + 1;
        for (let k = 0; k <= m; k++) { const x = floor((x0 + (x1 - x0) * k / m) * cols), y = floor((y0 + (y1 - y0) * k / m) * rows), o = y * cols + x; if (x < 0 || x >= cols || y >= rows || T[o] < 1e8) continue; R.L[o] = 1; R.CR[o] = 0.92; R.CG[o] = 0.95; R.CB[o] = 1; R.force[o] = index.get(abs(x1 - x0) * cols < 0.7 ? "#" : "%"); }
      }
      const sl = index.get("/");
      for (const d of drops) {
        d[1] += dt * 1.9 * d[2]; d[0] -= dt * 0.28 * d[2];
        if (d[1] > 1) { d[1] -= 1; d[0] = r() * 1.2; }
        for (let k = 0; k < 3; k++) { const x = floor(d[0] * cols) + k, y = floor(d[1] * rows) - k, o = y * cols + x; if (x < 0 || x >= cols || y < 0 || y >= rows || R.CR[o] + R.CG[o] > 0.75) continue; R.L[o] = 0.5; R.CR[o] = R.CR[o] * 0.5 + 0.12 + flash * 0.2; R.CG[o] = R.CG[o] * 0.5 + 0.16 + flash * 0.2; R.CB[o] = R.CB[o] * 0.5 + 0.2 + flash * 0.2; R.force[o] = sl; }
      }
    },
  };
});

ASCII.register("blackhole", (opts = {}) => {
  const { ss, rng, kit: { clamp, noise, paint, ramp } } = ASCII;
  const { sin, cos, sqrt, abs, max, min, floor, hypot, exp, log, atan2, PI } = Math, TAU = PI * 2;
  const RIN = 2.5, ROUT = 10.5, DIST = 17, COLLAPSE = 3.2, FORM = 3.7, HITS = 3;
  const nz = noise(42), live = !!opts.interactive;
  const HEAT = [[0.34, 0.03, 0.02], [0.72, 0.13, 0.03], [1, 0.38, 0.09], [1, 0.7, 0.34], [1, 0.92, 0.76], [0.82, 0.9, 1]];
  const heat = (u, o) => { u = clamp(u) * 5; const i = min(4, floor(u)), f = u - i, a = HEAT[i], b = HEAT[i + 1]; o[0] = a[0] + (b[0] - a[0]) * f; o[1] = a[1] + (b[1] - a[1]) * f; o[2] = a[2] + (b[2] - a[2]) * f; };
  let key = "", pitch = 9, n = 0, HR, HP, HD, HC, DX, DY, DZ, FX, FY, FZ, FALL, W, food = null, flare = -9, sfx = null, boomed = false, last = 0, clicks = [];

  const trace = (R, pt) => {
    const { cols, rows, cw, ch } = R, F = R.h * 1.18, cp = cos(pt), sp = sin(pt);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const o = j * cols + i, sx = ((i + 0.5) * cw + R.ox - R.w / 2) / F, sy = (R.h / 2 - (j + 0.5) * ch - R.oy) / F, l = 1 / hypot(sx, sy, 1);
      let vx = sx * l, vy = (sy * cp - sp) * l, vz = (-sy * sp - cp) * l, x = 0, y = DIST * sp, z = DIST * cp;
      FX[o] = vx; FY[o] = vy; FZ[o] = vz;
      const hx = y * vz - z * vy, hy = z * vx - x * vz, hz = x * vy - y * vx, h2 = hx * hx + hy * hy + hz * hz;
      let c = 0, fall = 0;
      for (let s = 0; s < 190; s++) {
        const r2 = x * x + y * y + z * z, r = sqrt(r2);
        if (r < 1.01) { fall = 1; break; }
        if (r > DIST * 1.25 && x * vx + y * vy + z * vz > 0) break;
        const dt = min(1.1, max(0.035, (r - 0.9) * 0.13)), k = -1.5 * h2 / (r2 * r2 * r), y0 = y, x0 = x, z0 = z;
        const ax = k * x, ay = k * y, az = k * z;
        x += vx * dt + 0.5 * ax * dt * dt; y += vy * dt + 0.5 * ay * dt * dt; z += vz * dt + 0.5 * az * dt * dt;
        const q2 = x * x + y * y + z * z, k2 = -1.5 * h2 / (q2 * q2 * sqrt(q2));
        vx += (ax + k2 * x) * 0.5 * dt; vy += (ay + k2 * y) * 0.5 * dt; vz += (az + k2 * z) * 0.5 * dt;
        if (y0 * y < 0 && c < HITS) {
          const f = y0 / (y0 - y), hx2 = x0 + (x - x0) * f, hz2 = z0 + (z - z0) * f, rr = hypot(hx2, hz2);
          if (rr > RIN * 0.8 && rr < ROUT) { const e = o * HITS + c, vl = hypot(vx, vy, vz); HR[e] = rr; HP[e] = atan2(hz2, hx2); HD[e] = (-hz2 * vx + hx2 * vz) / (rr * vl); c++; }
        }
      }
      const vl = hypot(vx, vy, vz) || 1;
      HC[o] = c; FALL[o] = fall; DX[o] = vx / vl; DY[o] = vy / vl; DZ[o] = vz / vl;
    }
  };
  const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const sky = (x, y, z, t, out) => {
    const lon = atan2(z, x), lat = Math.asin(clamp(y, -1, 1)), S = 135, u = lon * S * cos(floor(lat * S) / S) , v = lat * S, a = floor(u), b = floor(v), h = hash(a, b, 7);
    let l = 0;
    if (h > 0.965) { const m = (h - 0.965) / 0.035; l = 0.12 + m ** 5 * 0.95; l *= 0.75 + 0.25 * sin(t * 2.4 + h * 900); const w = hash(a, b, 3); out[0] = w < 0.25 ? 0.65 : 1; out[1] = w < 0.25 ? 0.78 : w > 0.75 ? 0.78 : 0.94; out[2] = w < 0.25 ? 1 : w > 0.75 ? 0.55 : 0.9; }
    const g = y * 0.86 + x * 0.36 - z * 0.36, band = exp(-((g / 0.24) ** 2)), dust = nz(lon * 5 + 40, lat * 7 + 40) * 0.6 + nz(lon * 14 + 9, lat * 17 + 60) * 0.4, m = band * max(0, dust - 0.36) * 0.36;
    if (m > l) { l = m; out[0] = 0.72; out[1] = 0.68; out[2] = 0.9; } 
    return l;
  };

  return {
    render: { fontSize: opts.fontSize || 7, ramp: " .,:;-=+*xo%#&@", message: " ", typed: "", glitchUntil: 1, bloom: 0.75 },
    scale: 1, still: 9,
    click(t) {
      if (t < FORM + 2 || food) return;
      food = { t, a: -t * 0.0 + 2.2, r: ROUT * 1.02 };
      sfx?.hit({ f: 70, f2: 420, dur: 6.4, attack: 2.5, gain: 0.14, wet: 0.7 }); sfx?.hit({ wave: "brown", cut: 120, cut2: 1400, dur: 6.4, attack: 4, gain: 0.8, wet: 0.5 });
    },
    frame(R, t, st) {
      sfx = st.sfx;
      const dt = clamp(t - last, 0, 0.06); last = t;
      const k = `${R.cols}x${R.rows}x${R.w}`, pt = clamp(0.17 + st.drag.y * 0.004, -1.35, 1.35), pp = abs(pt) < 0.02 ? 0.02 : pt;
      if (k !== key) { key = k; n = R.cols * R.rows; HR = new Float32Array(n * HITS); HP = new Float32Array(n * HITS); HD = new Float32Array(n * HITS); HC = new Uint8Array(n); FALL = new Uint8Array(n); DX = new Float32Array(n); DY = new Float32Array(n); DZ = new Float32Array(n); FX = new Float32Array(n); FY = new Float32Array(n); FZ = new Float32Array(n); W = ramp(R, " .,:;-=+*xo%#&@"); pitch = 9; }
      if (abs(pp - pitch) > 0.002) { pitch = pp; trace(R, pp); }
      const yaw = t * 0.035 + st.drag.x * 0.005, cy = cos(yaw), sy = sin(yaw), hole = t > COLLAPSE, col = [0, 0, 0], hc = [0, 0, 0];
      const age = t - COLLAPSE, form = ss(0, 2.6, t - FORM), burst = exp(-max(0, t - flare) * 0.75) * (t > flare ? 1 : 0);
      sfx.loop("drone", { wave: "brown", cut: hole ? 95 + burst * 260 : 200, gain: hole ? 0.75 + burst : 0.35, glide: 0.3 });
      sfx.loop("sub", { f: hole ? 41 + burst * 9 : 61, gain: hole ? 0.16 : 0.05, wet: 0.4, glide: 0.2 });
      sfx.loop("ring", { f: 123 + 2 * sin(t * 0.7), gain: hole ? 0.018 + burst * 0.05 : 0, wet: 0.9, glide: 0.4 });
      sfx.loop("hiss", { wave: "white", filter: "bandpass", cut: 700 + 320 * sin(t * 0.33), q: 2.4, gain: hole ? 0.012 + burst * 0.05 : 0.004, glide: 0.3, wet: 0.4 });
      if (hole && !boomed) { boomed = true; if (age < 0.4) { sfx.hit({ wave: "brown", cut: 700, cut2: 45, dur: 3.6, gain: 1.8, wet: 0.7 }); sfx.hit({ f: 130, f2: 27, dur: 2.2, gain: 0.7 }); sfx.hit({ wave: "white", cut: 7000, cut2: 200, dur: 0.8, gain: 0.2, wet: 0.8 }); } }

      if (food) { food.a += dt * 3.6 * (RIN / food.r) ** 1.5 * 2.3; food.r -= dt * (0.62 + 2.6 * (RIN / food.r) ** 2); if (food.r < RIN * 0.92) { food = null; flare = t; sfx.hit({ wave: "brown", cut: 900, cut2: 50, dur: 3.2, gain: 1.8, wet: 0.7 }); sfx.hit({ f: 210, f2: 30, dur: 1.9, gain: 0.6 }); } }
      const TC = 9, p1 = (t % TC) / TC, p2 = ((t + TC / 2) % TC) / TC, w1 = 1 - abs(p1 * 2 - 1);
      const F = R.h * 1.18, starR = 0.2 * ss(0.3, 1.3, t) * (1 - ss(COLLAPSE - 0.4, COLLAPSE, t)) * (1 + 0.03 * sin(t * 8)), shock = age > 0 ? 0.04 + 0.62 * age ** 0.72 : 0, sk = age > 0 ? exp(-age / 0.6) : 0, flash = age > 0 ? exp(-age / 0.16) : 0;
      for (let j = 0; j < R.rows; j++) for (let i = 0; i < R.cols; i++) {
        const o = j * R.cols + i, sx = ((i + 0.5) * R.cw + R.ox - R.w / 2) / F, sY = (R.h / 2 - (j + 0.5) * R.ch - R.oy) / F, rs = hypot(sx, sY);
        let cr = 0, cg = 0, cb = 0, tr = 1;
        if (hole) {
          for (let c = 0; c < HC[o] && tr > 0.05; c++) {
            const e = o * HITS + c, rr = HR[e], u = (rr - RIN) / (ROUT - RIN);
            if (u < -0.02 || rr > RIN + (ROUT - RIN) * form * 1.02) continue;
            const ph = HP[e] - yaw, om = 1.7 * (RIN / rr) ** 1.5, L = log(rr) * 9, tex = (p) => { const a = ph - om * p * TC, ca = cos(a) * (2.2 + rr * 0.55), sa = sin(a) * (2.2 + rr * 0.55); return nz(ca + 30, sa + 30 + L) * 0.55 + nz(ca * 2.7 + 9, sa * 2.7 + L * 2.6) * 0.45; };
            const m = tex(p1) * w1 + tex(p2) * (1 - w1), band = 0.62 + 0.38 * sin(rr * 7 + 2.4 * nz(rr * 2, 5)), dens = ss(-0.02, 0.05, u) * (1 - ss(0.55, 1, u)) * (0.24 + 1.7 * max(0, m - 0.2)) * (0.6 + 0.4 * band);
            const beta = 0.56 * sqrt(RIN / rr), g = sqrt(1 - beta * beta) / (1 + beta * HD[e] * -1), gr = sqrt(max(0.05, 1 - 1.05 / rr)), D = g * gr * 1.22;
            let em = (RIN / rr) ** 1.25 * dens * D ** 2.4 * (1 + burst * 2.4 * exp(-u * 2)) * 1.4, T = (0.3 + 0.62 * (RIN / rr) ** 0.9) * D + burst * 0.2;
            if (food) { let da = ((ph - (food.a - yaw * 0) + yaw * 0) % TAU + TAU) % TAU; if (da > PI) da -= TAU; const tail = -da, lag = tail > 0 ? tail : 0, wr = 0.32 + lag * 0.24, str = exp(-(((rr - food.r - lag * 0.34) / wr) ** 2)) * (tail > 0 ? exp(-lag * 0.85) : exp(-((da / (0.42 / food.r * 2)) ** 2))); em += str * 1.5; T += str * 0.45; }
            heat(T, hc);
            const op = clamp(dens * 1.15 + 0.1) * 0.93;
            cr += hc[0] * em * tr; cg += hc[1] * em * tr; cb += hc[2] * em * tr; tr *= 1 - op;
          }
          if (!FALL[o]) { const x = DX[o] * cy + DZ[o] * sy, z = -DX[o] * sy + DZ[o] * cy, l = sky(x, DY[o], z, t, col) * tr; cr += col[0] * l; cg += col[1] * l; cb += col[2] * l; }
          if (burst > 0.02) { const ay = abs(sY) / max(0.25, cos(pitch)), wj = 0.012 + ay * 0.05, jl = exp(-((sx / wj) ** 2)) * ss(0.05, 0.1, ay) * exp(-ay * 2.2) * burst * ss(0, 0.5, (t - flare) * 1.6 - ay) * (0.7 + 0.5 * nz(ay * 22 - t * 9, 3)); cr += jl * 0.5; cg += jl * 0.75; cb += jl * 1.1; }
        } else {
          const x = FX[o] * cy + FZ[o] * sy, z = -FX[o] * sy + FZ[o] * cy, l = sky(x, FY[o], z, t, col) * ss(0, 0.8, t); cr = col[0] * l; cg = col[1] * l; cb = col[2] * l;
          if (starR > 0.002) {
            const q = rs / starR, hot = ss(COLLAPSE - 0.7, COLLAPSE, t);
            if (q < 1) { const zq = sqrt(1 - q * q), a = sx / starR, b = sY / starR, gx = atan2(a, zq) * 5 + t * 0.5, gy = Math.asin(clamp(b, -1, 1)) * 5, gran = nz(gx * 2.2 + 20, gy * 2.2 + t * 0.4 + 20) * 0.5 + nz(gx * 5 + 5, gy * 5 - t * 0.6 + 40) * 0.5, sp = nz(gx * 0.9 + 3, gy * 0.9 + 9) > 0.74 ? 0.45 : 1, v = (0.3 + 0.7 * zq ** 0.6) * (0.55 + 0.75 * gran) * sp; cr = 1 * v; cg = (0.66 + 0.28 * hot) * v; cb = (0.26 + 0.7 * hot) * v; }
            else { const an = atan2(sY, sx), ray = 0.45 + 0.75 * nz(an * 6 + 20, q * 1.3 - t * 0.9 + 9), v = exp(-(q - 1) * 2.1) * 0.85 * ray; cr += v; cg += v * (0.55 + 0.3 * hot); cb += v * (0.2 + 0.7 * hot); }
          }
        }
        if (sk > 0.01) { const v = sk * exp(-(((hypot(sx, sY * 1.05) - shock) / (0.012 + shock * 0.05)) ** 2)) * (0.6 + 0.7 * nz(atan2(sY, sx) * 9 + 30, age * 4)) + flash * exp(-rs * 4); cr += v * 0.6; cg += v * 0.82; cb += v; }
        paint(R, o, cr, cg, cb, 0.32 * cr + 0.5 * cg + 0.24 * cb, W);
      }
    },
  };
});

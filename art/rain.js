ASCII.register("rain", (opts = {}) => {
  const { ss, rng, kit: { clamp, cloud, camera, noise, scene, paint, ramp } } = ASCII;
  const { sin, cos, sqrt, abs, max, min, floor, ceil, hypot, exp, atan2, PI } = Math, TAU = PI * 2;
  const live = !!opts.interactive, nz = noise(26), r = rng(11), WY = -1.62, FL = -1.12, GR = -1.5;
  const PX = 0.55, PZ = -3.3, inPond = (x, z) => hypot((x - PX) / 2.5, (z - PZ) / 1.35) + 0.16 * (nz(x * 1.4 + 9, z * 1.4 + 9) - 0.5) * 2 < 1;
  const hgt = (x, z) => GR + 0.16 * nz(x * 0.9 + 5, z * 0.9 + 5) + 0.35 * ss(-4.8, -8, z) + 0.03 * nz(x * 5, z * 5);
  const LAMP = [-1.2, -0.62, -2.35], ANDON = [1.42, -0.8, 2.25], HOUSE = [-0.35, -0.55, -6.6], SHOJI = [-2.05, -0.1, 1.5], TIP = [1.75, -1.12, -1.15];
  const LIGHTS = [[...LAMP, 1, 0.66, 0.3, 0.42, 0.1], [...ANDON, 1, 0.7, 0.36, 0.55, 0.12], [HOUSE[0], HOUSE[1], HOUSE[2] + 0.8, 1, 0.62, 0.28, 0.5, 0.2], [-1.5, -0.2, 1.05, 1, 0.68, 0.34, 0.6, 0.35]];
  let key = "", S, M2, V, W, LI, base, s, g, last = 0, bolt = -9, next = live ? 9 : 5, fill = 0, tip = 0, chime = 0, chV = 0, ring = [], flash = 0, sfx = null, tick = 0, wet = [], deck = [], pings = [];
  const drops = Array.from({ length: 560 }, (_, i) => [r(), r(), 0.6 + r() * 0.9, i < 90 ? 2 : i < 260 ? 1 : 0]);
  const eave = Array.from({ length: 34 }, (_, i) => [-3.1 + i * 0.19 + (r() - 0.5) * 0.05, r() * 2, 0.7 + r() * 1.5, 0]);
  const knock = (f, gain, at = 0) => { sfx?.hit({ f, f2: f * 0.72, dur: 0.13, gain, at, pan: 0.45, wet: 0.7 }); sfx?.hit({ f: f * 2.7, f2: f * 2.2, dur: 0.05, gain: gain * 0.5, at, pan: 0.45, wet: 0.5 }); };

  const build = (R) => {
    V = camera(0, 0.13, 0, 0.3, -0.55);
    const mirror = (x, y, z) => V(x, 2 * WY - y, z);
    S = scene(R, V); M2 = scene(R, mirror);
    const d = R.px / R.cw * 1.35, jr = rng(3), both = (...a) => { S.add(...a); if (a[1] > WY) M2.add(...a); };
    const quad = (o, u, v, n, k, f, add = S.add) => { const lu = hypot(...u), lv = hypot(...v), nu = ceil(lu * d * k), nv = ceil(lv * d * k); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu, b = j / nv, c = f(a, b); if (c) add(o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b, o[2] + u[2] * a + v[2] * b, n[0], n[1], n[2], c[0], c[1], c[2], c[3] || 1); } };
    const ball = (x, y, z, a, b, c, k, f, add = both, half = false) => { const m = ceil(4 * PI * max(a * b, b * c, a * c) * d * d * k * k); for (let i = 0; i < m; i++) { const Y = 1 - 2 * (i + 0.5) / m, w = sqrt(1 - Y * Y), th = i * 2.39996; if (half && Y < -0.1) break; const nx = cos(th) * w, nq = sin(th) * w, q = f(nx, Y, nq); if (!q) continue; const e = q[4] ?? 1; add(x + nx * a * e, y + Y * b * e, z + nq * c * e, nx, Y, nq, q[0], q[1], q[2], q[3] || 1); } };
    const tube = (p, q, r0, r1, k, col, add = both, m = 1) => { const D = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = hypot(...D), nl = ceil(L * d * k), na = max(4, ceil(TAU * r0 * d * k)); let ax = [0, 0, 1]; if (abs(D[2]) > 0.9 * L) ax = [1, 0, 0]; let u = [D[1] * ax[2] - D[2] * ax[1], D[2] * ax[0] - D[0] * ax[2], D[0] * ax[1] - D[1] * ax[0]], ul = hypot(...u); u = u.map((e) => e / ul); const v = [(D[1] * u[2] - D[2] * u[1]) / L, (D[2] * u[0] - D[0] * u[2]) / L, (D[0] * u[1] - D[1] * u[0]) / L]; for (let i = 0; i <= nl; i++) { const f = i / nl, rd = r0 + (r1 - r0) * f, c = typeof col === "function" ? col(f) : col; for (let j = 0; j < na; j++) { const a = j / na * TAU, n = [u[0] * cos(a) + v[0] * sin(a), u[1] * cos(a) + v[1] * sin(a), u[2] * cos(a) + v[2] * sin(a)]; add(p[0] + D[0] * f + n[0] * rd, p[1] + D[1] * f + n[1] * rd, p[2] + D[2] * f + n[2] * rd, ...n, c[0], c[1], c[2], m); } } };

    for (let z = 0.95; z > -9; z -= 0.8 / (d * 5 / (5 - z))) { const k = 5 / (5 - z), hw = R.w / 2 / R.px / k * 1.08, st = 0.8 / (d * k); for (let x = -hw; x < hw; x += st) {
      if (inPond(x, z)) { S.add(x, WY, z, 0, 1, 0, 0.1, 0.16, 0.2, 5); continue; }
      const h = hgt(x, z), e = 0.05, a = (hgt(x + e, z) - hgt(x - e, z)) / (2 * e), b = (hgt(x, z + e) - hgt(x, z - e)) / (2 * e), m = 1 / hypot(a, 1, b), path = abs(x + 0.15 + 0.35 * sin(z * 1.7)) < 0.42 && z > -1.75, bank = inPond(x + 0.12, z) || inPond(x - 0.12, z) || inPond(x, z - 0.14) || inPond(x, z + 0.14), t = nz(x * 9, z * 9) * 0.5 + nz(x * 24, z * 24) * 0.5;
      path || bank ? S.add(x, h - (bank ? 0.06 : 0), z, -a * m, m, -b * m, 0.4 * (0.5 + t), 0.41 * (0.5 + t), 0.42 * (0.5 + t), 2) : S.add(x, h, z, -a * m, m, -b * m, 0.13 + 0.14 * t, 0.3 + 0.24 * t, 0.12 + 0.08 * t, 2);
    } }
    const stone = (x, z, a, c, h) => ball(x, hgt(x, z) - 0.02, z, a, h, c, 1.1, (nx, y, nq) => { const t = nz(nx * 4 + x * 9, nq * 4 + z * 9) * 0.6 + nz(nx * 11 + 5, nq * 11 + y * 9) * 0.4; return [0.42 * (0.55 + t * 0.8), 0.44 * (0.55 + t * 0.8), 0.46 * (0.55 + t * 0.8), 3, 0.9 + 0.22 * t]; }, both, true);
    for (const [x, z, a] of [[-0.05, 0.55, 0.3], [-0.42, 0.0, 0.25], [-0.1, -0.52, 0.27], [0.2, -1.05, 0.22], [-0.15, -1.5, 0.24]]) stone(x, z, a, a * 0.72, 0.085);
    for (let i = 0; i < 34; i++) { const a = i / 34 * TAU, x = PX + cos(a) * 2.58, z = PZ + sin(a) * 1.42; stone(x + (jr() - 0.5) * 0.15, z + (jr() - 0.5) * 0.12, 0.13 + jr() * 0.17, 0.12 + jr() * 0.12, 0.1 + jr() * 0.14); }
    stone(1.75, -2.9, 0.42, 0.3, 0.34); stone(2.15, -3.2, 0.3, 0.25, 0.22); stone(-2.4, -1.4, 0.4, 0.3, 0.3);
    const bush = (x, z, a, h, c0) => ball(x, hgt(x, z), z, a, h, a * 0.8, 1.05, (nx, y, nq) => { const t = nz(nx * 9 + x * 5, nq * 9 + y * 9); return [c0[0] * (0.45 + t), c0[1] * (0.45 + t), c0[2] * (0.45 + t), 4, 0.93 + 0.13 * t]; }, both, true);
    for (const [x, z, a, h] of [[-2.95, -0.7, 0.62, 0.62], [-1.95, -2.9, 0.5, 0.48], [2.95, -1.7, 0.75, 0.72], [2.5, -0.35, 0.5, 0.42], [-3.6, -3, 0.9, 0.8], [3.8, -3.9, 0.9, 0.85], [-1.4, -5.2, 0.5, 0.4], [1.6, -5.5, 0.55, 0.42], [2.5, -5.4, 0.4, 0.34]]) bush(x, z, a, h, [0.14, 0.4, 0.17]);
    const pad = (x, y, z, a, h, c0, seed) => ball(x, y, z, a, h, a * 0.75, 1.0, (nx, Y, nq) => { const t = nz(nx * 6 + seed, nq * 6 + Y * 5 + seed), u = nz(nx * 17 + seed, nq * 17 + Y * 15); if (Y < -0.35 || u < 0.27) return null; return [c0[0] * (0.35 + 0.75 * t + 0.35 * u), c0[1] * (0.35 + 0.75 * t + 0.35 * u), c0[2] * (0.35 + 0.75 * t + 0.35 * u), 4, 0.8 + 0.3 * t]; });
    const bark = [0.2, 0.15, 0.12], P = [[2.75, -1.45, -4.3], [2.55, -0.8, -4.3], [2.85, -0.15, -4.4], [2.45, 0.5, -4.4], [2.6, 1.0, -4.4]];
    for (let i = 0; i < 4; i++) tube(P[i], P[i + 1], 0.13 - i * 0.022, 0.108 - i * 0.022, 1, bark);
    for (const [x, y, z, a, p] of [[1.55, -0.32, -4.0, 0.62, 1], [3.75, -0.05, -4.4, 0.66, 2], [1.7, 0.42, -4.4, 0.55, 2], [3.45, 0.78, -4.5, 0.6, 3], [2.5, 1.22, -4.4, 0.68, 4], [2.2, 0.0, -3.7, 0.36, 2]]) { tube(P[p], [x, y - 0.04, z], 0.05, 0.022, 1, bark); for (let q = 0; q < 3; q++) pad(x + (jr() - 0.5) * a, y + (jr() - 0.3) * 0.12, z + (jr() - 0.5) * 0.3, a * (0.5 + jr() * 0.28), 0.14, [0.16, 0.42, 0.24], x * 3 + q); }
    const Q = [[-2.75, -1.45, -3.7], [-2.6, -0.7, -3.7], [-2.85, 0.1, -3.8], [-2.5, 0.8, -3.8]];
    for (let i = 0; i < 3; i++) tube(Q[i], Q[i + 1], 0.1 - i * 0.022, 0.078 - i * 0.022, 1, bark);
    for (const [x, y, z, a, p] of [[-1.55, 0.35, -3.5, 0.6, 1], [-3.6, 0.35, -3.8, 0.6, 1], [-2.0, 0.95, -3.7, 0.72, 2], [-3.2, 1.1, -3.9, 0.7, 2], [-1.25, 0.72, -3.4, 0.42, 2], [-2.6, 1.45, -3.8, 0.72, 3]]) { tube(Q[p], [x, y, z], 0.045, 0.014, 1, bark); for (let q = 0; q < 5; q++) pad(x + (jr() - 0.5) * a * 1.2, y + (jr() - 0.5) * 0.3, z + (jr() - 0.5) * 0.5, a * (0.32 + jr() * 0.28), 0.13 + jr() * 0.09, [0.92, 0.23 + jr() * 0.16, 0.08], x * 5 + q * 3); }
    for (let i = 0; i < 300; i++) { const a = jr() * TAU, q = jr() * 1.5, x = -2.2 + cos(a) * q, z = -3.0 + sin(a) * q * 0.9, y = inPond(x, z) ? WY + 0.006 : hgt(x, z) + 0.012; for (let k = 0; k < 10; k++) S.add(x + (jr() - 0.5) * 0.05, y, z + (jr() - 0.5) * 0.05, 0, 1, 0, 0.75, 0.2, 0.07, 2); }
    for (let x = -5.6; x < 5.8; x += 0.1) { const hh = 0.72 + 0.04 * sin(x * 31); tube([x, GR + 0.2, -7.6], [x, GR + 0.35 + hh, -7.6], 0.036, 0.034, 0.9, (f) => { const n = abs(((f * 3) % 1) - 0.5) > 0.47 ? 0.5 : 1; return [0.42 * n, 0.36 * n, 0.2 * n]; }); }
    for (const y of [0.45, 0.85]) quad([-5.8, GR + y, -7.54], [11.6, 0, 0], [0, 0.045, 0], [0, 0, 1], 1, () => [0.2, 0.15, 0.1], both);
    { const [x, y, z] = HOUSE, G0 = GR + 0.3; quad([x - 0.95, G0, z + 0.55], [1.9, 0, 0], [0, 0.95, 0], [0, 0, 1], 1, (a, b) => { const u = (a * 6) % 1, v = (b * 5) % 1; if (b < 0.14 || a < 0.02 || a > 0.98) return [0.24, 0.15, 0.1]; if (a > 0.16 && a < 0.84) return u < 0.07 || v < 0.09 ? [0.32, 0.2, 0.1] : [1, 0.74, 0.38, 9]; return [0.34, 0.3, 0.25]; }, both); quad([x + 0.95, G0, z + 0.55], [0, 0, -1.1], [0, 0.95, 0], [1, 0, 0], 1, () => [0.26, 0.23, 0.2], both);
      const st = 60; for (let i = 0; i <= st * 3; i++) for (let j = 0; j <= st; j++) { const a = i / (st * 3) * 2 - 1, b = j / st, w = 1.42 - 0.75 * b ** 0.75, yy = G0 + 0.9 + 0.82 * b ** 1.25 + 0.05 * abs(a) ** 6 * (1 - b), t = 0.7 + 0.3 * sin(b * 60) * 0.5 + 0.3 * nz(a * 40, b * 9); both(x + a * w, yy, z + 1.0 * (1 - b) + 0.05, a * 0.2, 0.7, 0.7, 0.24 * t, 0.2 * t, 0.17 * t, 3); }
      quad([x - 0.72, G0 + 1.68, z + 0.08], [1.44, 0, 0], [0, 0.09, 0], [0, 0.4, 0.9], 1, () => [0.16, 0.13, 0.12], both); }
    { const [x, , z] = LAMP, y0 = hgt(x, z) - 0.02, st = (h, w, y, tp = 1) => { for (const [nx, nq] of [[0, 1], [1, 0], [-1, 0]]) quad([x - (nq ? w : -nx * w), y, z + (nq ? w : w)], nq ? [2 * w, 0, 0] : [0, 0, -2 * w], [0, h, 0], [nx, 0.1, nq], 1.3, (a, b) => { const t = 0.55 + 0.6 * nz(a * 9 + y * 9, b * 9 + nx * 3), e = 1 - b * (1 - tp); return abs(a * 2 - 1) > e ? null : [0.5 * t, 0.51 * t, 0.5 * t, 3]; }, both); quad([x - w, y + h, z + w], [2 * w, 0, 0], [0, 0, -2 * w], [0, 1, 0], 1, () => [0.42, 0.46, 0.4, 3], both); };
      st(0.09, 0.2, y0); st(0.42, 0.075, y0 + 0.09); st(0.07, 0.17, y0 + 0.51); st(0.2, 0.115, y0 + 0.58);
      quad([x - 0.075, y0 + 0.61, z + 0.118], [0.15, 0, 0], [0, 0.14, 0], [0, 0, 1], 1.6, (a) => (abs(a - 0.5) < 0.05 ? [0.3, 0.2, 0.1] : [1, 0.8, 0.42, 9]), both);
      for (let i = 0; i < 2600; i++) { const b = (i * 0.618034) % 1, a = i * 2.39996, w = 0.29 * (1 - b) ** 0.7 + 0.02, sq = 1 / max(abs(cos(a)), abs(sin(a))) ** 0.7, t = 0.6 + 0.5 * nz(a * 3, b * 9); both(x + cos(a) * w * sq, y0 + 0.78 + b * 0.17 + 0.035 * (1 - b) * (sq - 1) * 2, z + sin(a) * w * sq, cos(a) * 0.5, 0.8, sin(a) * 0.5, 0.45 * t, 0.49 * t, 0.42 * t, 3); }
      ball(x, y0 + 0.99, z, 0.045, 0.055, 0.045, 1.4, () => [0.46, 0.48, 0.44, 3]); }
    for (let i = 0; i <= 260; i++) for (let j = 0; j <= 44; j++) { const u = i / 260, a = (u - 0.5) * 1.9, y = WY + 0.42 + 0.34 * cos(a) - 0.2, x = 1.0 + (u - 0.5) * 1.75, z = -3.0 - j / 44 * 0.42, pl = abs((u * 26) % 1 - 0.5) > 0.42 ? 0.5 : 1; both(x, y, z, sin(a) * 0.4, 0.9, 0, 0.62 * pl, 0.2 * pl, 0.12 * pl, 3); if (j < 3) both(x, y - 0.03 - j * 0.02, -3.0, 0, 0, 1, 0.68, 0.16, 0.1, 3); if (j < 4) both(x, y + 0.3 + j * 0.011, -2.98, 0, 0.5, 0.8, 0.85, 0.2, 0.12, 3); }
    for (let i = 0; i <= 6; i++) { const u = i / 6, a = (u - 0.5) * 1.9, y = WY + 0.22 + 0.34 * cos(a), x = 1.0 + (u - 0.5) * 1.75; tube([x, y, -2.98], [x, y + 0.37, -2.98], 0.024, 0.024, 1.2, [0.85, 0.2, 0.12]); }
    tube([TIP[0] - 0.16, hgt(TIP[0], TIP[2]), TIP[2] + 0.02], [TIP[0] - 0.16, -0.95, TIP[2] + 0.02], 0.02, 0.02, 1.2, [0.4, 0.38, 0.2]); tube([TIP[0] + 0.62, hgt(TIP[0], TIP[2]), TIP[2] - 0.1], [TIP[0] + 0.62, -0.58, TIP[2] - 0.1], 0.035, 0.035, 1.2, [0.42, 0.46, 0.22]); tube([TIP[0] + 0.62, -0.62, TIP[2] - 0.1], [TIP[0] + 0.3, -0.74, TIP[2]], 0.026, 0.024, 1.2, [0.46, 0.5, 0.24]); stone(TIP[0] - 0.42, TIP[2] + 0.02, 0.15, 0.13, 0.2);

    const wood = (a, b, k, n) => { const t = 0.72 + 0.35 * nz(a * n * 26 + k * 7, b * 1.5 + k * 3) + 0.12 * nz(a * n * 70, b * 6 + k); return [0.42 * t, 0.26 * t, 0.15 * t]; };
    quad([-3.4, FL, 4.3], [6.8, 0, 0], [0, 0, -3.35], [0, 1, 0], 2.3, (a, b) => { const v = b * 15, k = floor(v), f = v - k; if (f < 0.045) return [0.03, 0.02, 0.015, 6]; const t = 0.62 + 0.5 * nz(a * 7 + k * 9, f * 4 + k * 5) + 0.15 * nz(a * 40 + k, f * 9); return [0.44 * t, 0.27 * t, 0.155 * t, 6]; });
    quad([-3.4, FL - 0.16, 0.95], [6.8, 0, 0], [0, 0.16, 0], [0, 0, 1], 1.5, () => [0.2, 0.12, 0.08]);
    quad([-3.4, 1.42, 4.2], [6.8, 0, 0], [0, -0.2, -3.7], [0, -1, 0.05], 2, (a, b) => { const u = abs(((a * 17) % 1) - 0.5); return u < 0.14 ? null : [0.17, 0.105, 0.065, 7]; });
    for (let i = 0; i < 18; i++) { const x = -3.4 + (i + 0.5) * 0.4; quad([x - 0.045, 1.32, 4.2], [0.09, 0, 0], [0, -0.2, -3.75], [0, -1, 0.05], 2, (a, b) => wood(a, b * 6, i, 1), S.add); quad([x - 0.045, 1.1, 0.45], [0.09, 0, 0], [0, 0.1, 0], [0, 0, 1], 1.4, () => [0.36, 0.24, 0.15]); }
    quad([-3.4, 1.16, 0.4], [6.8, 0, 0], [0, 0.05, 0], [0, 0, 1], 1.4, () => [0.26, 0.17, 0.11]);
    quad([-3.4, 0.98, 1.0], [6.8, 0, 0], [0, 0.15, 0], [0, 0, 1], 1.4, (a, b) => wood(b, a * 9, 5, 0.3));
    for (const x of [-1.02, 2.02]) for (const [ox, u, n] of [[x - 0.075, [0.15, 0, 0], [0, 0, 1]], [x + (x < 0 ? 0.075 : -0.075), [0, 0, -0.14], [x < 0 ? 1 : -1, 0, 0]]]) quad([ox, FL, 1.08], u, [0, 2.2, 0], n, 1.5, (a, b) => wood(a, b * 4, x * 9, 0.6));
    const shoji = (x0, wd, z, pn) => quad([x0, FL, z], [wd, 0, 0], [0, 2.14, 0], [0, 0, 1], 1.7, (a, b) => { const p = (a * pn) % 1, y = b; if (p < 0.045 || p > 0.955 || y < 0.03 || y > 0.965) return [0.24, 0.14, 0.085]; if (y < 0.3) return y > 0.272 ? [0.24, 0.14, 0.085] : [0.3 * (0.8 + 0.3 * nz(a * 60, y * 9)), 0.18, 0.1]; const u = ((p - 0.045) / 0.91 * 4) % 1, v = ((y - 0.3) / 0.665 * 6) % 1; if (u < 0.05 || u > 0.95 || v < 0.055) return [0.4, 0.25, 0.13, 8]; const gl = 0.62 + 0.55 * exp(-(((a - 0.6) / 0.35) ** 2) - (((y - 0.45) / 0.35) ** 2)), t = 0.93 + 0.1 * nz(a * 50, y * 60); return [gl * t, 0.76 * gl * t, 0.45 * gl * t, 9]; });
    shoji(-3.6, 2.5, 1.02, 2); shoji(2.1, 1.6, 1.02, 1);
    { const [x, y, z] = ANDON, w = 0.17; for (const [o, u, n] of [[[x - w, FL + 0.06, z + w], [2 * w, 0, 0], [0, 0, 1]], [[x - w, FL + 0.06, z - w], [0, 0, 2 * w], [-1, 0, 0]]]) quad(o, u, [0, 0.52, 0], n, 2.6, (a, b) => (a < 0.06 || a > 0.94 || b < 0.05 || b > 0.94 || abs(b - 0.5) < 0.02 || abs(a - 0.5) < 0.02 ? [0.14, 0.08, 0.05] : [1, 0.78 - 0.1 * abs(b - 0.4), 0.42 * (1 - 0.4 * abs(b - 0.4)), 9])); quad([x - w, FL + 0.58, z + w], [2 * w, 0, 0], [0, 0, -2 * w], [0, 1, 0], 2, (a, b) => (hypot(a - 0.5, b - 0.5) < 0.26 ? [1, 0.9, 0.6, 9] : [0.16, 0.09, 0.05])); for (const c of [-1, 1]) quad([x + c * w - 0.012, FL, z + w], [0.024, 0, 0], [0, 0.07, 0], [0, 0, 1], 2.5, () => [0.14, 0.08, 0.05]); }
    { const x = 0.5, z = 2.55; for (let i = 0; i < 9000; i++) { const a = i * 2.39996, b = (i * 0.618034) % 1, q = 0.085 * (0.72 + 0.28 * b ** 0.5); S.add(x + cos(a) * q, FL + 0.025 + b * 0.105, z + sin(a) * q, cos(a), 0.1, sin(a), 0.4 + 0.2 * nz(a, b * 5), 0.48, 0.5, 3); if (i < 2600) { const u = sqrt(i / 2600); S.add(x + cos(a) * u * 0.08, FL + 0.112, z + sin(a) * u * 0.08, 0, 1, 0, 0.3, 0.42, 0.14, 3); S.add(x + cos(a) * u * 0.17, FL + 0.022, z + sin(a) * u * 0.17, 0, 1, 0, 0.3, 0.1, 0.06, 3); } } }

    LI = LIGHTS.map(([lx, ly, lz, , , , pw, soft], q) => { const f = new Float32Array(S.n); for (let i = 0; i < S.n; i++) { if (!S.M[i]) continue; const j = i * 3, z = S.P[j + 2]; if (q === 1 && z < 0.4 || q === 3 && z < -1.6 || (q === 0 || q === 2) && z > 0.9) continue; const a = lx - S.P[j], b = ly - S.P[j + 1], c = lz - z, dd = a * a + b * b + c * c, l = sqrt(dd) + 1e-3, nd = (a * S.N[j] + b * S.N[j + 1] + c * S.N[j + 2]) / l; f[i] = pw * (0.18 + 0.82 * max(0, nd)) / (dd + soft) * 1.15 * (S.M[i] === 4 ? 0.8 : 1); } return f; });
    wet = []; deck = []; for (let i = 0; i < S.n; i++) { const m = S.M[i], z = S.P[i * 3 + 2]; if (m === 5) wet.push(i); else if ((m === 2 || m === 3) && z < 0.95 && S.N[i * 3 + 1] > 0.6) deck.push(i); }
    s = cloud(9000, 0.7); g = cloud(14000, 1, 1.2);
  };

  return {
    render: { fontSize: opts.fontSize || 7, ramp: " .,:;-=+*xo%#&@|/'", message: " ", typed: "", glitchUntil: 1.2, bloom: 0.55 },
    scale: 1.12, still: 4,
    click(t) { chV += 5; pings.push(t); for (const [f, k] of [[2093, 0.09], [3135, 0.045], [4699, 0.02]]) sfx?.hit({ f, dur: 2.4, gain: k, pan: 0.25, wet: 0.9 }); },
    frame(R, t, st) {
      sfx = st.sfx;
      const k0 = `${R.cols}x${R.rows}x${R.w}`, dt = clamp(t - last, 0, 0.06), { cols, rows } = R; last = t;
      if (k0 !== key) { key = k0; W = ramp(R, " .,:;-=+*xo%#&@"); build(R); }
      sfx.loop("rain", { wave: "white", filter: "bandpass", cut: 2600, q: 0.35, gain: 0.055 + 0.012 * sin(t * 0.3), glide: 0.5 });
      sfx.loop("roof", { wave: "white", filter: "highpass", cut: 5200, gain: 0.02 });
      sfx.loop("body", { wave: "brown", cut: 480, gain: 0.3, glide: 0.5 });
      if (t > tick) { tick = t + 0.05 + r() * 0.16; sfx.hit({ f: 700 + r() * 1500, f2: 1100 + r() * 1900, dur: 0.03 + r() * 0.03, gain: 0.008 + r() ** 3 * 0.05, pan: r() * 1.8 - 0.9, wet: 0.35 }); }
      if (t > next) { next = t + 22 + r() * 24; bolt = t; const at = 0.9 + r() * 1.6; sfx.hit({ wave: "brown", cut: 260, cut2: 50, dur: 5, attack: 0.25, gain: 0.95, at, pan: r() - 0.5, wet: 0.7 }); sfx.hit({ wave: "brown", cut: 130, cut2: 45, dur: 4.5, attack: 1, gain: 0.7, at: at + 1.1, wet: 0.7 }); }
      const e0 = t - bolt; flash = e0 < 0 ? 0 : exp(-e0 / 0.08) + 0.75 * (e0 > 0.17 ? exp(-(e0 - 0.17) / 0.22) : 0);
      const wind = 0.5 + 0.5 * sin(t * 0.37 + sin(t * 0.13) * 2), FK = [0.94 + 0.09 * sin(t * 7.3) * sin(t * 3.1), 0.95 + 0.06 * sin(t * 5.1 + 1) * sin(t * 2.3), 0.97 + 0.03 * sin(t * 1.7), 1];
      const { M, N, A, P, Z } = S, mis = (x, z) => 0.6 + 0.8 * nz(x * 0.45 - t * 0.09 + 30, z * 0.5 + 30);
      const shade = (SC, i, out, dim) => {
        const j = i * 3, m = SC.M[i];
        if (!m) { const y = floor(i / cols) / rows; const c = 0.05 + 0.05 * ss(0.05, 0.5, y) * mis(i % cols * 0.05, 3); out[0] = c * 0.62 + flash * 0.42; out[1] = c * 0.85 + flash * 0.5; out[2] = c * 1.2 + flash * 0.62; return; }
        const r0 = SC.A[j], g0 = SC.A[j + 1], b0 = SC.A[j + 2], z = SC.P[j + 2];
        if (m === 9) { const f = z < -5 ? FK[2] * 0.85 : z < 0 ? FK[0] : z > 1.8 ? FK[1] : 0.86; out[0] = r0 * f; out[1] = g0 * f; out[2] = b0 * f; return; }
        const nx = SC.N[j], ny = SC.N[j + 1], nq = SC.N[j + 2], outd = z < 0.6 ? 1 : ss(1.7, 0.6, z) * 0.6, sky = (0.1 + 0.34 * max(0, ny) + 0.12 * max(0, nq)) * outd + 0.02, fl = flash * (0.3 + 0.7 * max(0, ny * 0.8 - nx * 0.3)) * outd * 1.05;
        let lr = sky * 0.75 + fl * 0.8, lg = sky * 1.0 + fl * 0.95, lb = sky * 1.45 + fl * 1.15;
        if (SC === S) for (let q = 0; q < 4; q++) { const v = LI[q][i] * FK[q]; if (v > 0.002) { const L = LIGHTS[q]; lr += v * L[3]; lg += v * L[4]; lb += v * L[5]; } }
        else for (const q of [0, 2]) { const L = LIGHTS[q], a = L[0] - SC.P[j], b = L[1] - SC.P[j + 1], c = L[2] - z, v = L[6] * 0.9 / (a * a + b * b + c * c + L[7]); lr += v * L[3]; lg += v * L[4]; lb += v * L[5]; }
        const fog = z < -1.5 ? (1 - exp((z + 1.5) * 0.1)) * mis(SC.P[j], z) : 0, sp = (m === 3 || m === 2) && ny > 0.7 && z < 0.9 ? 0.05 * (0.4 + nz(SC.P[j] * 14, z * 14)) : 0;
        out[0] = (r0 * lr + sp * 0.6) * (1 - fog) + fog * (0.05 + flash * 0.3); out[1] = (g0 * lg + sp * 0.8) * (1 - fog) + fog * (0.08 + flash * 0.36); out[2] = (b0 * lb + sp) * (1 - fog) + fog * (0.115 + flash * 0.44);
      };
      const c = [0, 0, 0];
      while (ring.length && t - ring[0][2] > 1.5) ring.shift();
      for (let i = 0; i < S.n; i++) {
        const m = M[i];
        if (m === 5) {
          const j = i * 3, x = P[j], z = P[j + 2]; let ox = 0.5 * (nz(x * 5 + t * 0.8, z * 9) - 0.5), oy = 1.6 * (nz(x * 4, z * 14 - t * 1.1) - 0.5), hi = 0;
          for (const q of ring) { const dx = x - q[0], dz = z - q[1], dd = hypot(dx, dz), e = t - q[2], w = dd - e * 0.34; if (abs(w) < 0.045) { const k = (1 - abs(w) / 0.045) * (1 - e / 1.5); hi += k * 0.2; ox += dx / dd * k * 3; oy += k * 2; } }
          const X = clamp(i % cols + Math.round(ox * 2.2), 0, cols - 1), Y = clamp(floor(i / cols) + Math.round(oy), 0, rows - 1), fr = 0.5 + 0.35 * ss(-2.4, -4.4, z);
          shade(M2, Y * cols + X, c); c[0] = c[0] * fr + 0.012 + hi * 0.55; c[1] = c[1] * fr + 0.022 + hi * 0.7; c[2] = c[2] * fr + 0.034 + hi * 0.8;
        } else shade(S, i, c);
        if (m === 6) { const j = i * 3, x = P[j], z = P[j + 2], w = ss(2.0, 1.0, z) * 0.28, gl = exp(-(((x + 1.9) / 1.0) ** 2)) * 0.22 * ss(3, 1.2, z); c[0] += w * (0.05 + flash * 0.4) + gl * A[j] * 1.6; c[1] += w * (0.08 + flash * 0.45) + gl * A[j + 1] * 1.4; c[2] += w * (0.12 + flash * 0.5) + gl * A[j + 2]; }
        paint(R, i, c[0], c[1], c[2], 0.32 * c[0] + 0.5 * c[1] + 0.22 * c[2], W); R.Z[i] = m ? Z[i] : -50;
      }
      fill += dt / 7.5; let ta = 0.42 * (1 - fill * 0.35);
      if (fill > 1) { const e = (fill - 1) * 7.5; ta = e < 0.28 ? 0.27 - 0.85 * (e / 0.28) ** 2 : e < 0.75 ? -0.58 : e < 1.0 ? -0.58 + 1.0 * ((e - 0.75) / 0.25) ** 1.6 : 0.42; if (e > 0.28 && tip === 0) { tip = 1; for (let k = 0; k < 5; k++) sfx.hit({ wave: "white", filter: "bandpass", cut: 900 + r() * 800, q: 1.5, dur: 0.2, gain: 0.05, at: k * 0.05, pan: 0.45 }); } if (e >= 1.0) { knock(540, 0.42); knock(520, 0.1, 0.12); fill = 0; tip = 0; } }
      { const [x, y, z] = TIP, ca = cos(ta), sa = sin(ta), L = 0.42, m = ceil(L * R.px / R.cw * 2.2); for (let i = 0; i <= m; i++) for (let k = 0; k < 14; k++) { const u = i / m * 2 - 1, a = k / 14 * TAU, q = 0.045, b = cos(a) * q, X = x - 0.02 + u * L * ca - b * sa, Y = y + 0.12 + u * L * sa * 1 + b * ca, n = abs(abs(u) - 0.33) < 0.03 ? 0.45 : 1, p = V(X, Y, z + 0.04 + sin(a) * q); s.add(p[0], p[1], p[2] + 0.05, 0.56 * n, 0.66 * n, 0.3 * n, 0.24 + 0.4 * max(0, cos(a)) + flash * 0.3); }
        for (let i = 0; i < 50; i++) { const u = (i / 50 + t * 2) % 1, p = V(TIP[0] + 0.3 - u * 0.05, -0.76 - u * u * 0.22, TIP[2] + 0.02); g.add(p[0], p[1], p[2], 0.7, 0.85, 1, 0.22); }
        if (ta < -0.3) for (let i = 0; i < 90; i++) { const u = r(), p = V(x - L * ca - u * 0.12 + r.normal() * 0.02, y + 0.12 - L * sa * -1 * -1 - u * 0.4, z + 0.05); g.add(p[0], p[1] + 0.0, p[2], 0.75, 0.88, 1, 0.25 * (1 - u)); } }
      chV += (-chime * 26 - chV * 0.9 + (wind > 0.8 ? sin(t * 5) * 3.2 : 0)) * dt; chime += chV * dt;
      if (wind > 0.86 && r() < dt * 0.9) { const f = [2093, 2349, 2637][floor(r() * 3)]; sfx.hit({ f, dur: 1.9, gain: 0.028, pan: 0.25, wet: 0.9 }); sfx.hit({ f: f * 1.5, dur: 1.2, gain: 0.012, pan: 0.25, wet: 0.9 }); }
      { const x0 = 1.02, y0 = 1.0, z0 = 1.25, sw = chime * 0.22; for (let i = 0; i < 40; i++) { const p = V(x0 + sw * i / 40 * 0.3, y0 - i / 40 * 0.16, z0); s.add(p[0], p[1], p[2], 0.6, 0.6, 0.6, 0.3); } for (let i = 0; i < 1500; i++) { const v = i / 1500 * 1.9, a = i * 2.39996, q = 0.085 * sin(v + 0.25), Y = 0.085 * cos(v), p = V(x0 + sw * 0.4 + cos(a) * q, y0 - 0.24 + Y, z0 + sin(a) * q), rim = 1 - abs(sin(a)); s.add(p[0], p[1], p[2], v > 1.2 && sin(a * 2) > 0.2 ? 0.95 : 0.5, v > 1.2 && sin(a * 2) > 0.2 ? 0.3 : 0.8, v > 1.2 && sin(a * 2) > 0.2 ? 0.25 : 0.95, 0.12 + 0.35 * rim ** 2 + (cos(a) < -0.6 && v < 0.9 ? 0.4 : 0)); } for (let i = 0; i < 30; i++) for (let k = 0; k < 26; k++) { const u = i / 29, tw = sw * (0.6 + u * 0.9) + 0.02 * sin(u * 4 + t * 3), p = V(x0 + tw + (k / 25 - 0.5) * 0.075 * cos(chime * 0.6 + t * 0.5), y0 - 0.38 - u * 0.24, z0 + 0.01); s.add(p[0], p[1], p[2], 0.95, 0.9, 0.8, 0.5 + flash * 0.3); } for (let i = 0; i < 20; i++) { const p = V(x0 + sw * (0.4 + i / 60), y0 - 0.26 - i / 20 * 0.12, z0); s.add(p[0], p[1], p[2], 0.7, 0.7, 0.7, 0.35); } }
      for (let i = 0; i < 60; i++) { const u = (i / 60 + t * 0.16) % 1, p = V(0.5 + 0.05 * sin(u * 9 + t * 1.2) * (0.4 + u), FL + 0.14 + u * 0.5, 2.55); g.add(p[0] + r.normal() * 0.012 * (1 + u * 2), p[1], p[2], 0.85, 0.85, 0.9, 0.09 * sin(u * PI)); }
      for (let k = 0; k < 3; k++) if (wet.length && r() < dt * 30) { const j = wet[floor(r() * wet.length)] * 3; ring.push([P[j], P[j + 2], t]); }
      if (ring.length > 44) ring.splice(0, ring.length - 44);
      const I = (q) => R.index.get(q), put = (o, a, b, d2, l, ch) => { R.L[o] = 0.5; R.CR[o] = min(1, R.CR[o] * (1 - l) + a * l); R.CG[o] = min(1, R.CG[o] * (1 - l) + b * l); R.CB[o] = min(1, R.CB[o] * (1 - l) + d2 * l); if (l > 0.2) R.force[o] = ch; };
      const bar = I("|"), sl = I("/"), co = I(","), ap = I("'"), dot = I(".");
      s.draw(R, {});
      for (let k = 0, m = ceil(deck.length * dt * 0.35); k < m; k++) { const i = deck[floor(r() * deck.length)]; put(i, 0.62, 0.72, 0.82, 0.55, r() < 0.5 ? ap : co); if (r() < 0.5 && i > cols) put(i - cols + (r() < 0.5 ? 1 : 0), 0.6, 0.7, 0.8, 0.3, dot); }
      for (const q of drops) {
        q[1] += dt * (q[3] === 2 ? 3.2 : q[3] ? 2.1 : 1.3) * q[2]; if (q[1] > 1.05) { q[1] = -0.08; q[0] = r() * 1.05; }
        const len = q[3] === 2 ? 7 : q[3] ? 4 : 2, zz = q[3] === 2 ? 0.3 : q[3] ? -2 : -5;
        for (let k = 0; k < len; k++) { const y = floor(q[1] * rows) - k, x = floor((q[0] - q[1] * 0.02 * wind) * cols + k * 0.12 * wind); if (x < 0 || y < 0 || x >= cols || y >= rows) continue; const o = y * cols + x; if (R.Z[o] > zz + 0.05 || M[o] === 9 && P[o * 3 + 2] > 0.9) continue; put(o, 0.55 + flash * 0.4, 0.66 + flash * 0.3, 0.8, (q[3] === 2 ? 0.5 : q[3] ? 0.36 : 0.22) * (1 - k / len * 0.8), wind > 0.75 && q[3] ? sl : bar); }
      }
      for (const q of eave) {
        const p = (t + q[1]) % q[2], fall = p - 0.35 * q[2];
        if (fall < 0) { const o = S.cell(q[0], 1.08, 0.4); if (o >= 0) put(o, 0.8, 0.92, 1, 0.5 + 0.4 * p, dot); q[3] = 0; continue; }
        const y = 1.08 - 2.6 * fall * fall - 0.3 * fall;
        if (y > GR) for (let k = 0; k < 5; k++) { const o = S.cell(q[0], y + k * 0.05, 0.4); if (o >= 0 && R.Z[o] < 0.6) put(o, 0.78, 0.9, 1, 0.8 - k * 0.15, bar); }
        else if (!q[3]) { q[3] = 1; for (let k = 0; k < 7; k++) { const o = S.cell(q[0] + (r() - 0.5) * 0.16, GR + 0.03 + r() * 0.1, 0.42); if (o >= 0) put(o, 0.8, 0.9, 1, 0.8, k % 2 ? ap : co); } if (r() < 0.12) sfx.hit({ f: 900 + r() * 700, f2: 1700 + r() * 900, dur: 0.05, gain: 0.03, pan: q[0] / 3, wet: 0.4 }); }
      }
      g.draw(R, { glow: true });
    },
    reset() { ring = []; bolt = -9; },
  };
});

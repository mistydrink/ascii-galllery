ASCII.register("checkmate", (opts = {}) => {
  const { ss, kit: { clamp, cloud, camera, lathe } } = ASCII;
  const { sin, cos, sqrt, abs, max, min, floor, hypot, PI } = Math;
  const live = !!opts.interactive, S = 0.31, K = 0.6;
  const MOVES = "e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 b1c3 c7c6 c1g5 b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 b3b8 d7b8 d1d8".split(" ");
  const base = [[0, 0], [0.2, 0], [0.215, 0.05], [0.17, 0.09], [0.185, 0.12], [0.12, 0.17]];
  const PROF = {
    k: [...base, [0.08, 0.4], [0.075, 0.68], [0.145, 0.71], [0.09, 0.75], [0.135, 0.93], [0.05, 0.99], [0, 1.01]],
    q: [...base, [0.08, 0.38], [0.07, 0.62], [0.135, 0.65], [0.08, 0.69], [0.15, 0.87], [0.1, 0.84], [0.04, 0.88], [0.035, 0.94], [0, 0.96]],
    r: [...base, [0.1, 0.3], [0.1, 0.45], [0.15, 0.49], [0.15, 0.62], [0.09, 0.62], [0.09, 0.56], [0, 0.56]],
    b: [...base, [0.07, 0.38], [0.065, 0.5], [0.115, 0.53], [0.07, 0.56], [0.105, 0.66], [0.05, 0.78], [0.026, 0.8], [0, 0.84]],
    p: [...base, [0.06, 0.3], [0.105, 0.34], [0.05, 0.37], [0.095, 0.45], [0.065, 0.53], [0, 0.56]],
    n: [...base, [0.11, 0.2], [0, 0.2]],
  };
  const HORSE = [[-0.1, 0.16], [-0.14, 0.34], [-0.13, 0.52], [-0.07, 0.68], [-0.02, 0.74], [0.0, 0.82], [0.04, 0.73], [0.11, 0.67], [0.2, 0.54], [0.21, 0.47], [0.16, 0.45], [0.09, 0.51], [0.05, 0.5], [0.09, 0.4], [0.12, 0.28], [0.1, 0.16]];
  let den = 0, M = {}, s = null, bd = null, men = null, ply = 0, skip = 0, t0 = 0, end = 0, sfx = null;

  const horse = (d) => {
    const out = [], st = 1 / d;
    for (let y = 0.16; y < 0.83; y += st) for (let x = -0.15; x < 0.22; x += st) {
      let ins = false, best = 9, ex = 0, ey = 0;
      for (let i = 0, j = HORSE.length - 1; i < HORSE.length; j = i++) {
        const [ax, ay] = HORSE[i], [bx, by] = HORSE[j];
        if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) ins = !ins;
        const u = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)), dx = x - ax - u * (bx - ax), dy = y - ay - u * (by - ay), e = hypot(dx, dy);
        if (e < best) { best = e; ex = dx / (e || 1); ey = dy / (e || 1); }
      }
      if (!ins) continue;
      const f = min(1, best / 0.07), w = 0.09 * sqrt(1 - (1 - f) ** 2) * (1 - 0.35 * ss(0.4, 0.8, y)), nz = f, mane = x < -0.05 && sin(y * 70) > 0.3 ? 0.4 : 1, eye = hypot(x - 0.055, y - 0.625) < 0.016 ? 0.1 : 1;
      for (const c of [-1, 1]) for (let k = 0; k < (f < 0.5 ? 3 : 1); k++) out.push(x, y, c * w * (1 - k / 3), -ex * (1 - nz) * 0.9, -ey * (1 - nz) * 0.9, c * (0.2 + nz) * mane * eye);
    }
    return Float32Array.from(out);
  };
  const setup = () => {
    men = [];
    [..."rnbqkbnr"].forEach((k, f) => { men.push({ k, w: 1, f, r: 0 }, { k: "p", w: 1, f, r: 1 }, { k: "p", w: 0, f, r: 6 }, { k, w: 0, f, r: 7 }); });
    for (const m of men) { m.x = m.f; m.z = m.r; m.a = 1; m.dead = -1; m.go = null; }
    ply = 0;
  };
  const sq = (c) => [c.charCodeAt(0) - 97, +c[1] - 1];
  const play = (t, quick) => {
    const mv = MOVES[ply++], [f0, r0] = sq(mv), [f1, r1] = sq(mv.slice(2));
    const m = men.find((q) => q.dead < 0 && q.f === f0 && q.r === r0), cap = men.find((q) => q.dead < 0 && q.f === f1 && q.r === r1);
    const send = (q, f, r) => { q.go = quick ? null : [q.f, q.r, f, r, t]; q.f = f; q.r = r; if (quick) { q.x = f; q.z = r; } };
    if (cap) { cap.dead = quick ? -2 : t; if (quick) { cap.a = 0; cap.dead = 0; } }
    if (!quick) { const pan = f1 / 5 - 0.7, k = m.k === "p" ? 1.25 : 1; for (const [f, g, w] of [[310, 0.3, 0.09], [890, 0.13, 0.05], [1740, 0.05, 0.03]]) sfx?.hit({ f: f * k, f2: f * k * 0.8, dur: w, gain: g, at: 0.5, pan, wet: 0.18 }); sfx?.hit({ wave: "white", filter: "bandpass", cut: 1500 * k, q: 1.2, dur: 0.04, gain: 0.2, at: 0.5, pan, wet: 0.18 }); sfx?.hit({ wave: "white", filter: "bandpass", cut: 700, q: 0.8, dur: 0.35, attack: 0.1, gain: 0.02, pan }); if (cap) for (const [f, g] of [[240, 0.25], [640, 0.12]]) sfx?.hit({ f, f2: f * 0.8, dur: 0.1, gain: g, at: 0.39, pan, wet: 0.2 }); }
    if (mv === "e1c1") send(men.find((q) => q.k === "r" && q.w && q.f === 0), 3, 0);
    send(m, f1, r1);
  };
  const begin = (t) => { setup(); t0 = t + 0.9; end = 0; if (!live) while (ply < 27) play(t, true); };

  return {
    volume: 1.7,
    render: { fontSize: opts.fontSize || 7, ramp: " .,:;=+*xo%#&@", message: " ", glitchUntil: 1.2, bloom: 0.45 },
    scale: 1.12, still: 1,
    click(t) { if (end) begin(t); else t0 = min(t0, t); },
    frame(R, t, st) {
      const d = R.px / R.cw;
      if (d !== den) {
        den = d; const q = d * K * 1.3;
        for (const k in PROF) M[k] = lathe(PROF[k], q);
        const cross = []; for (let i = 0; i < 200; i++) { const v = i % 100 / 100; for (let c = -1; c < 2; c++) i < 100 ? cross.push(c * 0.014, 1 + v * 0.17, 0, 0, 0.6, 0.8) : cross.push((v - 0.5) * 0.14, 1.1 + c * 0.014, 0, 0, 0.6, 0.8); }
        M.k = Float32Array.from([...M.k, ...cross]);
        const crown = []; for (let i = 0; i < 8; i++) for (let j = 0; j < 30; j++) { const a = i / 8 * PI * 2, y = j / 30; crown.push(cos(a) * (0.15 + y * 0.012), 0.86 + y * 0.05, sin(a) * (0.15 + y * 0.012), cos(a), 0.4, sin(a)); }
        M.q = Float32Array.from([...M.q, ...crown]);
        const h = horse(q); const n = new Float32Array(M.n.length + h.length); n.set(M.n); n.set(h, M.n.length); M.n = n;
        const N = Math.ceil(8.7 * S * d * 1.35); bd = { N };
        s = cloud(N * N + 20 * M.p.length + 14 * M.q.length + 4000, 0.58);
      }
      sfx = st.sfx;
      if (!men) begin(t);
      if (t > t0 && ply < MOVES.length) { play(t); t0 = t + (live ? 1.05 : 1.5); if (ply === MOVES.length) { end = t; if (live) { for (let i = 0; i < 4; i++) sfx.hit({ f: [230, 260, 280, 290][i], f2: 190, dur: 0.13, gain: 0.4 / (1 + i * 1.3), at: [1.95, 2.33, 2.6, 2.78][i], wet: 0.35 }); sfx.hit({ wave: "white", filter: "bandpass", cut: 900, dur: 0.07, gain: 0.3, at: 1.95, wet: 0.35 }); sfx.hit({ f: 73.4, dur: 3.5, attack: 0.3, gain: 0.16, at: 2.1, wet: 0.8 }); } } }
      if (end && t > end + (live ? 14 : 8)) begin(t);
      const V = camera((live ? -0.35 : 2.2) + t * 0.085 + st.drag.x * 0.008, clamp(0.52 + st.drag.y * 0.005, 0.12, 1.35), 0, -0.16, 0.3);
      const LD = [-0.52, 0.66, 0.54], N = bd.N, G = 128, sh = new Float32Array(G * G), W = 8.7 * S;
      const lv = [-0.4, -0.35];
      for (const m of men) {
        if (m.go) { const [a, b, c, e, g0] = m.go, u = ss(0, 0.6, t - g0); m.x = a + (c - a) * u; m.z = b + (e - b) * u; m.y = sin(PI * u) * (m.k === "n" ? 0.42 : 0.1); if (u >= 1) m.go = null; } else m.y = 0;
        if (m.dead > 0) m.a = 1 - ss(0.35, 0.9, t - m.dead);
        m.X = (m.x - 3.5) * S; m.Z = (3.5 - m.z) * S;
        if (m.a <= 0) continue;
        const L = (m.k === "p" ? 0.5 : 0.85) * K;
        for (let k = 0; k < 9; k++) { const u = k / 8, cx = m.X - lv[0] * L * u, cz = m.Z + lv[1] * L * u, rd = (0.2 - u * 0.09) * K; const i0 = floor((cx - rd + W / 2) / W * G), i1 = Math.ceil((cx + rd + W / 2) / W * G), j0 = floor((cz - rd + W / 2) / W * G), j1 = Math.ceil((cz + rd + W / 2) / W * G); for (let j = max(0, j0); j < min(G, j1); j++) for (let i = max(0, i0); i < min(G, i1); i++) if (hypot((i + 0.5) / G * W - W / 2 - cx, (j + 0.5) / G * W - W / 2 - cz) < rd) sh[j * G + i] = max(sh[j * G + i], m.a * (1 - u * 0.35)); }
      }
      const lastMv = ply ? MOVES[ply - 1] : "", hl = ply ? [sq(lastMv), sq(lastMv.slice(2))] : [];
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const x = ((i + 0.5) / N - 0.5) * W, z = ((j + 0.5) / N - 0.5) * W, f = x / S + 4, r = 4 - z / S, p = V(x, 0, z);
        if (f < 0 || r < 0 || f >= 8 || r >= 8) { s.add(p[0], p[1], p[2] - 0.01, 0.62, 0.4, 0.24, 0.24); continue; }
        const lit = (floor(f) + floor(r)) & 1, k = 1 - 0.8 * sh[min(G - 1, floor(j / N * G)) * G + min(G - 1, floor(i / N * G))], on = hl.some((q) => q[0] === floor(f) && q[1] === floor(r)), gr = 0.9 + 0.1 * sin(x * 60 + sin(z * 9) * 3);
        lit ? s.add(p[0], p[1], p[2] - 0.01, on ? 1 : 0.86, on ? 0.76 : 0.72, on ? 0.4 : 0.54, 0.36 * k * gr + (on ? 0.08 : 0)) : s.add(p[0], p[1], p[2] - 0.01, on ? 0.8 : 0.34, on ? 0.56 : 0.34, on ? 0.28 : 0.38, (on ? 0.2 : 0.1) * k * gr);
      }
      const e = end ? t - end - 1.1 : -1, u = clamp(e / 0.85);
      const fall = e < 0 ? 0 : u < 1 ? 1.47 * u ** 2.2 : 1.47 - abs(sin((e - 0.85) * 8)) * 0.2 * Math.exp(-(e - 0.85) * 3.6);
      const col = [[0.36, 0.5, 0.78], [1, 0.9, 0.74]];
      for (const m of men) {
        if (m.a <= 0) continue;
        const a = M[m.k], c = col[m.w], tip = m.k === "k" && !m.w ? fall : 0, cf = cos(tip), sf = sin(tip), dir = m.k === "n" ? (m.w ? PI / 2 : -PI / 2) : 0, cd = cos(dir), sd = sin(dir), oy = m.y - (1 - m.a) * 0.15;
        const o0 = V(0, 0, 0);
        for (let i = 0; i < a.length; i += 6) {
          let x = a[i], y = a[i + 1], z = a[i + 2], nx = a[i + 3], ny = a[i + 4], nz = a[i + 5];
          if (dir) { const q = x * cd - z * sd * -1; z = -x * sd + z * cd; x = q; const w = nx * cd + nz * sd; nz = -nx * sd + nz * cd; nx = w; }
          if (tip) { x -= 0.2; const q = x * cf + y * sf; y = -x * sf + y * cf; x = q + 0.2; const w = nx * cf + ny * sf; ny = -nx * sf + ny * cf; nx = w; }
          const n = V(nx, ny, nz), n0 = n[0] - o0[0], n1 = n[1] - o0[1], n2 = n[2] - o0[2];
          if (n2 < -0.35) continue;
          const p = V(m.X + x * K, y * K + oy, m.Z + z * K), df = max(0, n0 * LD[0] + n1 * LD[1] + n2 * LD[2]), rim = (1 - min(1, abs(n2))) ** 3, sp = df ** 18;
          const ao = 0.55 + 0.45 * min(1, y * 3), l = (0.1 + 0.66 * df) * ao + 0.3 * rim + sp * 0.5;
          s.add(p[0], p[1], p[2], min(1, c[0] + (m.w ? 0 : rim * 0.35 + sp * 0.5)), min(1, c[1] + (m.w ? 0 : rim * 0.35 + sp * 0.5)), min(1, c[2] + (m.w ? 0 : rim * 0.4 + sp * 0.4)), l * m.a);
        }
      }
      s.draw(R, { outline: true });
    },
  };
});

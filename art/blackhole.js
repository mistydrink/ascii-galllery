ASCII.register("blackhole", (opts = {}) => {
  const { ss, rng } = ASCII;
  const q = opts.quality || 1;
  const RS = 0.4, E0 = RS * 1.32, RIN = RS * 1.75, ROUT = RS * 6.4;
  const COLLAPSE = 3.2, FORM = 4.0;
  const r = rng(42);

  const ND = Math.round(46000 * q);
  const DR = new Float32Array(ND), DT = new Float32Array(ND), DH = new Float32Array(ND), DY = new Float32Array(ND), OM = new Float32Array(ND), LR = new Float32Array(ND), SW = new Float32Array(ND);
  for (let i = 0; i < ND; i++) {
    const u = Math.pow(r(), 1.6);
    DR[i] = RIN + (ROUT - RIN) * u; DT[i] = r() * 6.2832; DH[i] = r();
    DY[i] = r.normal() * 0.012 * (DR[i] / RIN);
    OM[i] = 1.5 * Math.pow(RIN / DR[i], 1.5) * 2.2; LR[i] = Math.log(DR[i] / RIN);
  }
  const TEMP = [[1, 0.97, 0.9], [1, 0.82, 0.5], [1, 0.5, 0.16], [0.85, 0.2, 0.05], [0.45, 0.06, 0.03]];
  const temp = (u, out, o) => {
    u = Math.min(1, Math.max(0, u)) * 4;
    const i = Math.min(3, u | 0), f = u - i, a = TEMP[i], b = TEMP[i + 1];
    out[o] = a[0] + (b[0] - a[0]) * f; out[o + 1] = a[1] + (b[1] - a[1]) * f; out[o + 2] = a[2] + (b[2] - a[2]) * f;
  };

  const NS = Math.round(9000 * q);
  const SX = new Float32Array(NS), SY = new Float32Array(NS), SZ = new Float32Array(NS), SG = new Float32Array(NS);
  for (let k = 0; k < NS; k++) {
    const phi = Math.acos(1 - 2 * (k + 0.5) / NS), th = Math.PI * (1 + Math.sqrt(5)) * (k + 0.5);
    SX[k] = Math.sin(phi) * Math.cos(th); SY[k] = Math.cos(phi); SZ[k] = Math.sin(phi) * Math.sin(th); SG[k] = r();
  }

  const NB = 1800;
  const BX = new Float32Array(NB), BY = new Float32Array(NB), BL = new Float32Array(NB), BP = new Float32Array(NB), BC = new Float32Array(NB * 3);
  for (let i = 0; i < NB; i++) {
    BX[i] = (r() * 2 - 1) * 3.2; BY[i] = (r() * 2 - 1) * 1.9; BL[i] = Math.pow(r(), 3); BP[i] = r() * 6.28;
    const blue = r() < 0.3;
    BC.set(blue ? [0.7, 0.8, 1] : [1, 0.92, 0.85], i * 3);
  }

  const JN = Math.round(5000 * q);
  const JY = new Float32Array(JN), JS = new Float32Array(JN), JX = new Float32Array(JN), JP = new Float32Array(JN);
  for (let i = 0; i < JN; i++) { JY[i] = r(); JS[i] = r() < 0.5 ? -1 : 1; JX[i] = r.normal() * 0.02; JP[i] = r() * 6.28; }

  const cap = ND * 2 + NS * 2 + NB + JN + 6000;
  const X = new Float32Array(cap), Y = new Float32Array(cap), Z = new Float32Array(cap), L = new Float32Array(cap), C = new Float32Array(cap * 3), F = new Uint8Array(cap);
  const tmp = [0, 0, 0];

  let yaw = 0, pitch = 0.23;

  const lens = (x, y, z, k) => {
    if (z >= 0 || k <= 0) return 1;
    const E = E0 * k * Math.sqrt(Math.min(1, -z / 0.7));
    if (E <= 1e-4) return 1;
    const b = Math.hypot(x, y) + 1e-6, s = Math.sqrt(b * b + 4 * E * E);
    return (b + s) / 2 / b;
  };

  return {
    render: { fontSize: opts.fontSize || 8, ramp: " .:-=+*xo%#&@", message: "event horizon ", typed: "collapse()", glitchUntil: 2.6 },
    scale: 1,
    still: 8,
    frame(R, t, st) {
      if (t < 1.0) return;
      const d = st.drag;
      yaw = d.x * 0.006 + t * 0.04;
      pitch = Math.max(-1.35, Math.min(1.35, 0.23 + d.y * 0.005));
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const view = (x, y, z, o) => {
        const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
        o[0] = x1; o[1] = y * cp - z1 * sp; o[2] = y * sp + z1 * cp;
      };
      const hole = ss(COLLAPSE + 0.2, COLLAPSE + 0.6, t);
      let n = 0;

      for (let i = 0; i < NB; i++) {
        let x = BX[i], y = BY[i];
        const m = lens(x, y, -2, hole);
        x *= m; y *= m;
        if (hole > 0 && Math.hypot(x, y) < RS * 1.02) continue;
        X[n] = x; Y[n] = y; Z[n] = -2; L[n] = BL[i] * (0.6 + 0.4 * Math.sin(t * 2.2 + BP[i])) * 0.55;
        C[n * 3] = BC[i * 3]; C[n * 3 + 1] = BC[i * 3 + 1]; C[n * 3 + 2] = BC[i * 3 + 2]; n++;
      }
      R.points(n, X, Y, Z, C, L, { glow: true });

      const grow = ss(1.1, 1.9, t), crush = 1 - ss(COLLAPSE - 0.35, COLLAPSE, t);
      const rad = 0.6 * grow * crush * (1 + 0.03 * Math.sin(t * 7) * ss(2.2, 2.8, t));
      if (rad > 0.004) {
        const a = t * 0.35, ca = Math.cos(a), sa = Math.sin(a), heat = 1 - ss(COLLAPSE - 0.5, COLLAPSE, t);
        const col = [1 * heat + 0.75 * (1 - heat), 0.86 * heat + 0.88 * (1 - heat), 0.6 * heat + 1 * (1 - heat)];
        n = 0;
        for (let k = 0; k < NS; k++) {
          const x = SX[k] * ca - SZ[k] * sa, z = SX[k] * sa + SZ[k] * ca, y = SY[k];
          if (z < -0.05) continue;
          const mu = Math.max(0, z), boil = 0.75 + 0.25 * Math.sin(SG[k] * 40 + t * 3 + y * 9);
          X[n] = x * rad; Y[n] = y * rad; Z[n] = z * rad; L[n] = Math.min(0.92, (0.35 + 0.65 * Math.pow(mu, 0.6)) * boil * 0.86); n++;
        }
        R.points(n, X, Y, Z, col, L);
      }

      const fdt = t - COLLAPSE;
      if (fdt >= 0 && fdt < 1.6) {
        n = 0;
        const fr = rng(9);
        for (let i = 0; i < 2400; i++) { X[n] = fr.normal() * 0.12; Y[n] = fr.normal() * 0.12; Z[n] = 0; n++; }
        R.points(n, X, Y, Z, [0.85, 0.92, 1], 0.25 * Math.exp(-fdt / 0.18), { glow: true });
        n = 0;
        const rr = 0.15 + 2.6 * Math.pow(fdt, 0.75);
        for (let i = 0; i < 1600; i++) { const a = i / 1600 * 6.2832; X[n] = rr * Math.cos(a); Y[n] = rr * Math.sin(a) * 0.92; Z[n] = 0; n++; }
        R.points(n, X, Y, Z, [0.45, 0.72, 1], 0.5 * Math.exp(-fdt / 0.55), { glow: true });
      }

      if (t > FORM) {
        n = 0;
        for (let i = 0; i < ND; i++) {
          const form = ss(FORM + DH[i] * 1.6, FORM + 1.2 + DH[i] * 1.6, t);
          if (form <= 0) continue;
          const th = DT[i] + OM[i] * t - (1 - form) * 4.5;
          const rr = DR[i] * (1 + 2.2 * (1 - form) * (1 - form));
          const ct = Math.cos(th), sn = Math.sin(th);
          view(rr * ct, DY[i], rr * sn, tmp);
          let x = tmp[0], y = tmp[1], z = tmp[2];
          view(-sn, 0, ct, tmp);
          const dop = Math.min(1.6, Math.max(0.55, 1 + 0.45 * tmp[2]));
          const u = (rr - RIN) / (ROUT - RIN), uc = Math.min(1, Math.max(0, u));
          const lr = form < 1 ? Math.log(rr / RIN) : LR[i];
          const swirl = 0.5 + 0.5 * Math.sin(th * 3 - lr * 9 + t * 0.6 + DH[i] * 2);
          const fine = 0.75 + 0.25 * Math.sin(th * 17 + DH[i] * 40 - lr * 31);
          let lum = (1.25 - 0.8 * Math.pow(uc, 0.7)) * (0.45 + 0.55 * swirl) * fine * dop * form;
          temp(u * 1.05 - (dop - 1) * 0.35, C, n * 3);
          const db = dop - 1;
          C[n * 3] *= 1 - 0.075 * db; C[n * 3 + 1] *= 1 + 0.0125 * db; C[n * 3 + 2] *= 1 + 0.15 * db;
          if (z < 0) {
            const b = Math.hypot(x, y) + 1e-6;
            const E = E0 * Math.sqrt(Math.min(1, -z / 0.7));
            if (E > 1e-4) {
              const s = Math.sqrt(b * b + 4 * E * E), tp = (b + s) / 2, tm = (s - b) / 2;
              if (tm > RS * 1.02) {
                const m = -tm / b;
                X[n + ND] = x * m; Y[n + ND] = y * m; Z[n + ND] = z; L[n + ND] = Math.min(0.9, lum * 0.82 * 0.45 * (tm / tp));
                C[(n + ND) * 3] = C[n * 3]; C[(n + ND) * 3 + 1] = C[n * 3 + 1]; C[(n + ND) * 3 + 2] = C[n * 3 + 2];
              } else L[n + ND] = 0;
              const m = tp / b; x *= m; y *= m;
              lum *= 1 + 0.25 * Math.min(1, E / b);
            } else {
              L[n + ND] = 0;
              if (b < RS * 1.02) lum = 0;
            }
          } else L[n + ND] = 0;
          X[n] = x; Y[n] = y; Z[n] = z; L[n] = Math.min(0.95, lum * 0.82); n++;
        }
        R.points(n, X, Y, Z, C, L);
        R.points(n, X.subarray(ND), Y.subarray(ND), Z.subarray(ND), C.subarray(ND * 3), L.subarray(ND));
        const step = 5;
        let m = 0;
        for (let i = 0; i < n; i += step) { X[m] = X[i]; Y[m] = Y[i]; Z[m] = Z[i]; L[m] = L[i] * 0.06; C[m * 3] = C[i * 3]; C[m * 3 + 1] = C[i * 3 + 1]; C[m * 3 + 2] = C[i * 3 + 2]; m++; }
        R.points(m, X, Y, Z, C, L, { glow: true });

        const pk = ss(FORM, FORM + 1.5, t);
        n = 0;
        for (let i = 0; i < 1800; i++) {
          const a = i / 1800 * 6.2832, w = 1 + 0.01 * Math.sin(a * 5 + t * 3);
          X[n] = E0 * 0.98 * w * Math.cos(a); Y[n] = E0 * 0.98 * w * Math.sin(a); Z[n] = -0.01;
          L[n] = pk * (0.45 + 0.25 * Math.cos(a + yaw)); n++;
        }
        R.points(n, X, Y, Z, [1, 0.95, 0.85], L);
        for (let i = 0; i < n; i++) L[i] *= 0.18;
        R.points(n, X, Y, Z, [1, 0.9, 0.75], L, { glow: true });

        const jk = ss(6.0, 7.2, t);
        if (jk > 0) {
          n = 0;
          for (let i = 0; i < JN; i++) {
            const h = RS * 1.1 + Math.pow(JY[i], 1.4) * 1.5;
            const x0 = JX[i] * (1 + JY[i] * 3) + 0.03 * Math.sin(JY[i] * 8 + t * 2);
            view(x0, JS[i] * h, 0, tmp);
            X[n] = tmp[0]; Y[n] = tmp[1]; Z[n] = tmp[2];
            L[n] = jk * 0.05 * (0.6 + 0.4 * Math.sin(JP[i] + t * 9 - JY[i] * 14)) * Math.pow(1 - JY[i], 1.5);
            n++;
          }
          R.points(n, X, Y, Z, [0.55, 0.78, 1], L, { glow: true });
        }
      }
    },
  };
});

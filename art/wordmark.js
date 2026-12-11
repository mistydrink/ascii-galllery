ASCII.register("wordmark", (opts = {}) => {
  const { ss } = ASCII;
  const word = opts.word || "ascii";
  const off = document.createElement("canvas");
  const W = 1400, H = 420;
  off.width = W; off.height = H;
  const g = off.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `800 ${H * 0.92}px Archivo, "Arial Black", sans-serif`;
  g.fillText(word, W / 2, H * 0.53);
  const data = g.getImageData(0, 0, W, H).data;
  const xs = [], ys = [];
  const step = 3;
  let minX = W, maxX = 0, minY = H, maxY = 0;
  for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
    if (data[(y * W + x) * 4 + 3] > 128) {
      xs.push(x); ys.push(y);
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
  }
  const n = xs.length, cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, tw = maxX - minX || 1;
  const BX = new Float32Array(n), BY = new Float32Array(n), PH = new Float32Array(n);
  for (let i = 0; i < n; i++) { BX[i] = (xs[i] - cx) / tw; BY[i] = -(ys[i] - cy) / tw; PH[i] = Math.sin(i * 12.9898) * 43758.5453 % 1; }
  const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), L = new Float32Array(n), C = new Float32Array(n * 3);
  const hot = [0.88, 0.33, 0.4], ink = [0.94, 0.94, 0.94];
  const p = { x: 0, y: 0, k: 0 };

  return {
    render: { fontSize: opts.fontSize || 9, ramp: " .:-=+*#%@", message: `${word} `, typed: "", glitchUntil: 1.6 },
    scale: 1,
    still: 3,
    frame(R, t, st) {
      const halfW = (R.w / 2) / R.px, halfH = (R.h / 2) / R.px;
      const s = Math.min(halfW * 1.72, halfH * 2 * 3.0);
      const ptr = st.pointer || { x: 0, y: 0, on: false };
      const tx = ptr.on ? ptr.x * halfW : 99, ty = ptr.on ? -ptr.y * halfH : 99;
      p.x += (tx - p.x) * 0.2; p.y += (ty - p.y) * 0.2; p.k += ((ptr.on ? 1 : 0) - p.k) * 0.08;
      const appear = ss(0.1, 1.4, t), rad = 0.42 * s * 0.35;
      for (let i = 0; i < n; i++) {
        let x = BX[i] * s, y = BY[i] * s;
        let z = 0.08 * Math.sin(BX[i] * 7 + t * 1.3) + 0.05 * Math.sin(BY[i] * 11 - t * 0.9);
        const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy);
        let heat = 0;
        if (d < rad && p.k > 0.01) {
          const f = (1 - d / rad) ** 2 * p.k;
          heat = f;
          z += 0.55 * f;
          x += dx / (d + 1e-6) * 0.06 * f * s;
          y += dy / (d + 1e-6) * 0.06 * f * s;
        }
        const rise = ss(PH[i] * 0.8, PH[i] * 0.8 + 0.6, t);
        X[i] = x; Y[i] = y - (1 - rise) * 0.15; Z[i] = z;
        L[i] = (0.42 + 0.28 * (0.5 + 0.5 * Math.sin(BX[i] * 5 - t * 0.8 + BY[i] * 3)) + 0.35 * heat) * appear * rise;
        C[i * 3] = ink[0] + (hot[0] - ink[0]) * heat;
        C[i * 3 + 1] = ink[1] + (hot[1] - ink[1]) * heat;
        C[i * 3 + 2] = ink[2] + (hot[2] - ink[2]) * heat;
      }
      R.points(n, X, Y, Z, C, L, { outline: true });
    },
  };
});

ASCII.register("rain", (opts = {}) => {
  const { ss, rng } = ASCII;
  const live = !!opts.interactive;
  const SX = 4, SY = 8, SN = SX * SY, VW = 1.6;

  let key = "", G = null, GG = null, GI = null, grid = null;
  let baseCi, baseCol, warm, rainM, pondM, wetM, curCi, curCol, tf;

  const glyphs = (R) => {
    const a = R.atlas, actx = a.getContext("2d", { willReadFrequently: true });
    const d = actx.getImageData(0, 0, a.width, a.height).data;
    const cwp = R.cw * R.dpr, ids = [], vec = [], nrm = [];
    R.chars.forEach((ch, ci) => {
      if (ch === " " || ch === "_") return;
      const v = new Float32Array(SN);
      let n2 = 0;
      for (let gy = 0; gy < SY; gy++) for (let gx = 0; gx < SX; gx++) {
        const x0 = Math.floor(ci * R.gw + 1 + gx * cwp / SX), x1 = Math.max(x0 + 1, Math.floor(ci * R.gw + 1 + (gx + 1) * cwp / SX));
        const y0 = Math.floor(gy * R.gh / SY), y1 = Math.max(y0 + 1, Math.floor((gy + 1) * R.gh / SY));
        let s = 0, c = 0;
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { s += d[(y * a.width + x) * 4 + 3]; c++; }
        v[gy * SX + gx] = s / c / 255; n2 += (s / c / 255) ** 2;
      }
      if (n2 > 0.01) { ids.push(ci); vec.push(v); nrm.push(n2); }
    });
    GI = Int16Array.from(ids); GG = Float32Array.from(nrm);
    G = new Float32Array(ids.length * SN);
    vec.forEach((v, i) => G.set(v, i * SN));
  };

  const match = (data, w, cx, cy, o) => {
    const s = match.s || (match.s = new Float32Array(SN));
    let r = 0, g = 0, b = 0, s2 = 0;
    for (let gy = 0; gy < SY; gy++) for (let gx = 0; gx < SX; gx++) {
      const p = ((cy * SY + gy) * w + cx * SX + gx) * 4;
      const R = data[p] / 255, Gc = data[p + 1] / 255, B = data[p + 2] / 255;
      r += R; g += Gc; b += B;
      const l = 0.2126 * R + 0.7152 * Gc + 0.0722 * B;
      const v = Math.max(0, (l - 0.05) / 0.95);
      s[gy * SX + gx] = v; s2 += v * v;
    }
    r /= SN; g /= SN; b /= SN;
    let best = -1, err = s2, bb = 0;
    for (let j = 0; j < GI.length; j++) {
      let dot = 0;
      const off = j * SN;
      for (let k = 0; k < SN; k++) dot += s[k] * G[off + k];
      if (dot <= 0) continue;
      const e = s2 - dot * dot / GG[j];
      if (e < err) { err = e; best = j; bb = dot / GG[j]; }
    }
    const ml = Math.max(0.02, 0.2126 * r + 0.7152 * g + 0.0722 * b), k = Math.min(1.6, bb) / ml / 1.1;
    baseCi[o] = best < 0 ? -1 : GI[best];
    baseCol[o * 3] = Math.min(1, r * k); baseCol[o * 3 + 1] = Math.min(1, g * k); baseCol[o * 3 + 2] = Math.min(1, b * k);
  };

  const rgb = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

  const treeline = (c, r, y0, amp, col, spikes, step = 0.006) => {
    const ph = [r() * 9, r() * 9, r() * 9];
    c.fillStyle = col;
    c.beginPath(); c.moveTo(0, 1);
    for (let x = 0; x <= VW + step; x += step) {
      let y = y0 - amp * (0.5 + 0.25 * Math.sin(x * 5 + ph[0]) + 0.15 * Math.sin(x * 13 + ph[1]) + 0.1 * Math.sin(x * 31 + ph[2]));
      if (spikes && r() < spikes) y -= amp * (0.4 + r() * 0.9);
      c.lineTo(x, y);
    }
    c.lineTo(VW, 1); c.closePath(); c.fill();
  };

  const pad = (c, r, x, y, rx, ry, dark, light) => {
    const g = c.createRadialGradient(x, y - ry * 0.6, ry * 0.1, x, y, rx);
    g.addColorStop(0, light); g.addColorStop(1, dark);
    c.fillStyle = g;
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill();
    c.lineWidth = 0.0016; c.lineCap = "round";
    for (let i = 0; i < rx * 900; i++) {
      const a = r() * Math.PI, d = Math.sqrt(r());
      const px = x + Math.cos(a) * rx * d * (r() < 0.5 ? 1 : -1), py = y - Math.sin(a) * ry * d * 0.95;
      c.strokeStyle = r() < 0.55 ? light : dark;
      c.beginPath(); c.moveTo(px, py); c.lineTo(px + (r() - 0.5) * 0.008, py + 0.006 + r() * 0.006); c.stroke();
    }
  };

  const glow = (c, x, y, rad, col, a) => {
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill();
  };

  const paint = (c) => {
    const r = rng(2611);
    let g = c.createLinearGradient(0, 0, 0, 0.62);
    g.addColorStop(0, rgb(30, 40, 52)); g.addColorStop(0.7, rgb(58, 72, 84)); g.addColorStop(1, rgb(70, 84, 94));
    c.fillStyle = g; c.fillRect(0, 0, VW, 1);
    treeline(c, r, 0.36, 0.14, rgb(48, 60, 70), 0.05);
    treeline(c, r, 0.43, 0.12, rgb(38, 50, 57), 0.07);
    for (let i = 0; i < 7; i++) {
      const x = 0.5 + r() * 1.1, h = 0.18 + r() * 0.12, w = 0.012 + r() * 0.01;
      c.fillStyle = rgb(28, 38, 42);
      c.fillRect(x - w / 2, 0.5 - h * 0.3, w, h * 0.35);
      for (let k = 0; k < 5; k++) pad(c, r, x + (r() - 0.5) * 0.06, 0.5 - h + k * h * 0.13, 0.05 - k * 0.004, 0.022, rgb(24, 36, 38), rgb(46, 62, 62));
    }
    g = c.createLinearGradient(0, 0.4, 0, 0.56);
    g.addColorStop(0, "rgba(90,104,114,0)"); g.addColorStop(1, "rgba(90,104,114,0.55)");
    c.fillStyle = g; c.fillRect(0, 0.4, VW, 0.16);

    const hx = 1.02, hy = 0.5;
    glow(c, hx, hy - 0.03, 0.16, "255,176,96", 0.22);
    c.fillStyle = rgb(26, 24, 22); c.fillRect(hx - 0.1, hy - 0.06, 0.2, 0.065);
    g = c.createLinearGradient(0, hy - 0.05, 0, hy);
    g.addColorStop(0, rgb(255, 214, 150)); g.addColorStop(1, rgb(230, 150, 76));
    c.fillStyle = g; c.fillRect(hx - 0.085, hy - 0.05, 0.11, 0.045); c.fillRect(hx + 0.04, hy - 0.05, 0.04, 0.045);
    c.strokeStyle = rgb(60, 42, 30); c.lineWidth = 0.003;
    for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(hx - 0.085 + i * 0.11 / 6, hy - 0.05); c.lineTo(hx - 0.085 + i * 0.11 / 6, hy - 0.005); c.stroke(); }
    c.beginPath(); c.moveTo(hx - 0.085, hy - 0.028); c.lineTo(hx + 0.025, hy - 0.028); c.stroke();
    c.fillStyle = rgb(20, 20, 22);
    c.beginPath(); c.moveTo(hx - 0.15, hy - 0.055); c.quadraticCurveTo(hx - 0.06, hy - 0.07, hx - 0.03, hy - 0.115); c.lineTo(hx + 0.03, hy - 0.115); c.quadraticCurveTo(hx + 0.06, hy - 0.07, hx + 0.15, hy - 0.055); c.lineTo(hx + 0.15, hy - 0.047); c.lineTo(hx - 0.15, hy - 0.047); c.closePath(); c.fill();

    c.fillStyle = rgb(44, 54, 44); c.fillRect(0, 0.51, VW, 0.4);
    c.fillStyle = rgb(70, 66, 52);
    for (let x = 0.44; x < VW; x += 0.009) { c.fillRect(x, 0.505 + Math.sin(x * 40) * 0.001, 0.005, 0.05); }
    c.fillStyle = rgb(40, 36, 30); c.fillRect(0.44, 0.515, VW, 0.004); c.fillRect(0.44, 0.535, VW, 0.004);

    for (let i = 0; i < 1600; i++) {
      const x = r() * VW, y = 0.55 + r() * 0.32;
      c.fillStyle = r() < 0.5 ? rgb(62, 78, 56, 0.8) : rgb(30, 40, 32, 0.8);
      c.fillRect(x, y, 0.004, 0.003);
    }

    const pond = new Path2D();
    pond.moveTo(0.6, 0.62);
    pond.bezierCurveTo(0.7, 0.57, 1.0, 0.565, 1.22, 0.585);
    pond.bezierCurveTo(1.45, 0.6, 1.62, 0.62, 1.62, 0.66);
    pond.lineTo(1.62, 0.74);
    pond.bezierCurveTo(1.4, 0.75, 1.2, 0.72, 1.0, 0.735);
    pond.bezierCurveTo(0.8, 0.75, 0.55, 0.7, 0.6, 0.62);
    g = c.createLinearGradient(0, 0.57, 0, 0.75);
    g.addColorStop(0, rgb(86, 100, 110)); g.addColorStop(0.5, rgb(44, 56, 66)); g.addColorStop(1, rgb(26, 34, 42));
    c.fillStyle = g; c.fill(pond);
    c.save(); c.clip(pond);
    for (let i = 0; i < 40; i++) { c.fillStyle = rgb(120, 136, 146, 0.25); c.fillRect(0.6 + r() * 1, 0.58 + r() * 0.14, 0.04 + r() * 0.1, 0.002); }
    g = c.createLinearGradient(0, 0.6, 0, 0.73);
    g.addColorStop(0, "rgba(255,180,100,0.7)"); g.addColorStop(1, "rgba(255,180,100,0)");
    c.fillStyle = g;
    for (let k = 0; k < 14; k++) c.fillRect(hx - 0.06 + r() * 0.1, 0.59 + k * 0.009, 0.02 + r() * 0.05, 0.003);
    for (let k = 0; k < 12; k++) c.fillRect(0.8 - 0.02 + r() * 0.03, 0.63 + k * 0.008, 0.01 + r() * 0.03, 0.003);
    c.restore();
    c.strokeStyle = rgb(30, 34, 32); c.lineWidth = 0.004; c.stroke(pond);

    const rock = (x, y, w, h, hi) => {
      const g2 = c.createLinearGradient(0, y - h, 0, y + h);
      g2.addColorStop(0, hi); g2.addColorStop(1, rgb(30, 32, 34));
      c.fillStyle = g2;
      c.beginPath(); c.ellipse(x, y, w, h, (r() - 0.5) * 0.2, Math.PI, 0); c.lineTo(x + w, y + h * 0.25); c.lineTo(x - w, y + h * 0.25); c.fill();
    };
    for (let i = 0; i < 12; i++) { const t = i / 11; rock(0.62 + t * 0.95 + (r() - 0.5) * 0.03, 0.735 + Math.sin(t * 9) * 0.008, 0.02 + r() * 0.025, 0.012 + r() * 0.012, rgb(110, 116, 118)); }
    rock(0.66, 0.62, 0.035, 0.025, rgb(120, 124, 124));
    rock(1.4, 0.6, 0.03, 0.02, rgb(110, 114, 116));

    const lx = 0.8, ly = 0.635;
    c.fillStyle = rgb(92, 96, 98);
    c.fillRect(lx - 0.035, ly - 0.012, 0.07, 0.014);
    c.fillRect(lx - 0.009, ly - 0.07, 0.018, 0.06);
    c.fillRect(lx - 0.03, ly - 0.082, 0.06, 0.014);
    glow(c, lx, ly - 0.1, 0.09, "255,186,104", 0.35);
    c.fillStyle = rgb(70, 74, 76); c.fillRect(lx - 0.024, ly - 0.118, 0.048, 0.036);
    c.fillStyle = rgb(255, 206, 130); c.fillRect(lx - 0.012, ly - 0.112, 0.024, 0.022);
    c.fillStyle = rgb(104, 108, 110);
    c.beginPath(); c.moveTo(lx - 0.055, ly - 0.115); c.quadraticCurveTo(lx - 0.02, ly - 0.125, lx, ly - 0.15); c.quadraticCurveTo(lx + 0.02, ly - 0.125, lx + 0.055, ly - 0.115); c.lineTo(lx + 0.05, ly - 0.108); c.lineTo(lx - 0.05, ly - 0.108); c.closePath(); c.fill();
    c.beginPath(); c.arc(lx, ly - 0.155, 0.008, 0, 7); c.fill();

    c.strokeStyle = rgb(40, 30, 24); c.lineCap = "round";
    const px = 1.3;
    c.lineWidth = 0.022;
    c.beginPath(); c.moveTo(px + 0.02, 0.62); c.bezierCurveTo(px - 0.06, 0.52, px + 0.1, 0.42, px - 0.02, 0.3); c.stroke();
    c.lineWidth = 0.009;
    const br = [[px - 0.02, 0.5, px - 0.16, 0.44], [px + 0.03, 0.44, px + 0.18, 0.4], [px, 0.36, px - 0.13, 0.31], [px - 0.01, 0.32, px + 0.12, 0.24], [px + 0.01, 0.55, px + 0.14, 0.52]];
    for (const [a1, b1, a2, b2] of br) { c.beginPath(); c.moveTo(a1, b1); c.quadraticCurveTo((a1 + a2) / 2, b2 - 0.02, a2, b2); c.stroke(); }
    const pads = [[px - 0.16, 0.43, 0.08, 0.028], [px + 0.18, 0.39, 0.085, 0.03], [px - 0.13, 0.3, 0.07, 0.026], [px + 0.12, 0.23, 0.075, 0.028], [px - 0.02, 0.27, 0.06, 0.03], [px + 0.14, 0.51, 0.06, 0.022], [px - 0.03, 0.2, 0.045, 0.022]];
    for (const [x, y, w, h] of pads) pad(c, r, x, y, w, h, rgb(22, 40, 30), rgb(70, 104, 74));

    const mx = 0.55;
    c.lineWidth = 0.01; c.strokeStyle = rgb(36, 28, 24);
    c.beginPath(); c.moveTo(mx, 0.6); c.quadraticCurveTo(mx + 0.02, 0.45, mx - 0.03, 0.32); c.stroke();
    for (let i = 0; i < 9; i++) pad(c, r, mx - 0.1 + r() * 0.22, 0.24 + r() * 0.2, 0.05 + r() * 0.04, 0.03 + r() * 0.02, rgb(52, 22, 18), rgb(150, 72, 46));

    for (const [x, y, w, h] of [[0.52, 0.8, 0.1, 0.06], [0.7, 0.82, 0.07, 0.045], [1.48, 0.8, 0.12, 0.07], [1.25, 0.81, 0.06, 0.04], [0.92, 0.78, 0.05, 0.03]]) pad(c, r, x, y, w, h, rgb(24, 46, 30), rgb(84, 124, 76));
    for (const [x, y, w] of [[0.86, 0.86, 0.06], [1.02, 0.8, 0.045], [1.12, 0.76, 0.035]]) {
      g = c.createLinearGradient(0, y - w * 0.3, 0, y + w * 0.3);
      g.addColorStop(0, rgb(150, 156, 160)); g.addColorStop(1, rgb(60, 64, 66));
      c.fillStyle = g; c.beginPath(); c.ellipse(x, y, w, w * 0.3, 0, 0, 7); c.fill();
    }

    g = c.createLinearGradient(0, 0.85, 0, 1);
    g.addColorStop(0, rgb(96, 66, 44)); g.addColorStop(1, rgb(58, 38, 26));
    c.fillStyle = g;
    c.beginPath(); c.moveTo(0, 0.86); c.lineTo(VW, 0.86); c.lineTo(VW, 1); c.lineTo(0, 1); c.fill();
    c.fillStyle = rgb(40, 26, 18); c.fillRect(0, 0.855, VW, 0.012);
    c.strokeStyle = rgb(36, 24, 16); c.lineWidth = 0.003;
    const vx = 0.95, vy = 0.3;
    for (let k = -18; k <= 18; k++) {
      const x1 = vx + k * 0.12;
      const t = (0.867 - vy) / (1 - vy);
      c.beginPath(); c.moveTo(vx + (x1 - vx) * t, 0.867); c.lineTo(x1, 1); c.stroke();
    }
    g = c.createLinearGradient(0, 0.867, 0, 0.93);
    g.addColorStop(0, "rgba(150,170,184,0.35)"); g.addColorStop(1, "rgba(150,170,184,0)");
    c.fillStyle = g; c.fillRect(0.46, 0.867, 1.1, 0.07);
    glow(c, lx, 0.9, 0.06, "255,186,104", 0.18);

    const sw = 0.42;
    g = c.createRadialGradient(0.2, 0.62, 0.02, 0.2, 0.55, 0.5);
    g.addColorStop(0, rgb(255, 214, 150)); g.addColorStop(0.6, rgb(200, 140, 80)); g.addColorStop(1, rgb(120, 76, 42));
    c.fillStyle = g; c.fillRect(0, 0.08, sw, 0.78);
    c.fillStyle = rgb(48, 30, 20);
    for (let k = 0; k <= 3; k++) c.fillRect(k * sw / 3 - 0.008, 0.08, 0.016, 0.78);
    c.fillRect(0, 0.08, sw, 0.02); c.fillRect(0, 0.62, sw, 0.012); c.fillRect(0, 0.84, sw, 0.02);
    c.strokeStyle = rgb(90, 56, 34); c.lineWidth = 0.003;
    for (let k = 0; k < 3; k++) {
      const x0 = k * sw / 3 + 0.008, x1 = (k + 1) * sw / 3 - 0.008;
      for (let i = 1; i < 4; i++) { const x = x0 + (x1 - x0) * i / 4; c.beginPath(); c.moveTo(x, 0.1); c.lineTo(x, 0.62); c.stroke(); }
      for (let y = 0.1 + 0.065; y < 0.62; y += 0.065) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); }
    }
    c.fillStyle = rgb(70, 44, 28); c.fillRect(0, 0.632, sw, 0.21);
    for (let k = 0; k < 3; k++) { c.fillStyle = rgb(96, 62, 38); c.fillRect(k * sw / 3 + 0.02, 0.65, sw / 3 - 0.04, 0.17); }

    for (const [x, w] of [[sw, 0.05], [1.53, 0.05]]) {
      g = c.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, rgb(56, 36, 24)); g.addColorStop(0.4, rgb(92, 62, 40)); g.addColorStop(1, rgb(34, 22, 15));
      c.fillStyle = g; c.fillRect(x, 0.06, w, 0.81);
    }

    g = c.createLinearGradient(0, 0, 0, 0.09);
    g.addColorStop(0, rgb(20, 14, 10)); g.addColorStop(1, rgb(48, 32, 22));
    c.fillStyle = g; c.fillRect(0, 0, VW, 0.09);
    c.fillStyle = rgb(64, 44, 30); c.fillRect(0, 0.075, VW, 0.015);
    for (let x = 0.01; x < VW; x += 0.045) { c.fillStyle = rgb(78, 54, 36); c.fillRect(x, 0.045, 0.022, 0.026); c.fillStyle = rgb(30, 20, 14); c.fillRect(x, 0.067, 0.022, 0.004); }

  };

  const prepare = (R) => {
    const ic = R.cols, ir = R.rows, W = ic * SX, H = ir * SY, PW = ic * R.cw, PH = ir * R.ch;
    const k = Math.max(PW / VW, PH), ex = (PW - VW * k) / 2, ey = (PH - k) / 2;
    tf = { k, ex, ey, cw: R.cw, ch: R.ch, ic, ir };
    grid = { ic, ir, W, H };
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const c = cv.getContext("2d", { willReadFrequently: true });
    c.setTransform(k * SX / R.cw, 0, 0, k * SY / R.ch, ex * SX / R.cw, ey * SY / R.ch);
    paint(c);
    const img = c.getImageData(0, 0, W, H), d = img.data;
    const lut = new Uint8Array(256);
    for (let i = 0; i < 256; i++) lut[i] = Math.round(255 * Math.pow(i / 255, 1.5));
    const nr = rng(91);
    for (let p = 0; p < d.length; p += 4) { const z = 0.82 + nr() * 0.36; d[p] = Math.min(255, lut[d[p]] * z); d[p + 1] = Math.min(255, lut[d[p + 1]] * z); d[p + 2] = Math.min(255, lut[d[p + 2]] * z); }
    const n = ic * ir;
    baseCi = new Int16Array(n); baseCol = new Float32Array(n * 3);
    warm = new Float32Array(n); rainM = new Uint8Array(n); pondM = new Uint8Array(n); wetM = new Uint8Array(n);
    for (let y = 0; y < ir; y++) for (let x = 0; x < ic; x++) {
      const i = y * ic + x;
      match(d, W, x, y, i);
      const cr = baseCol[i * 3], cb = baseCol[i * 3 + 2];
      warm[i] = Math.max(0, cr - cb * 1.3);
      const [u, v] = toV(x + 0.5, y + 0.5);
      const garden = v > 0.09 && v < 0.857 && u > 0.47 && !(u > 1.53 && u < 1.58);
      rainM[i] = garden ? 1 : 0;
      const pv = 0.655 + 0.08 * Math.sin((u - 0.6) / 1.02 * Math.PI) * 0;
      pondM[i] = garden && u > 0.63 && v > 0.6 && v < 0.725 && Math.abs(v - pv) < 0.065 * (1 - Math.abs(u - 1.1) / 0.6) + 0.02 ? 1 : 0;
      wetM[i] = garden && v > 0.74 && v < 0.857 ? 1 : v >= 0.867 && v < 0.93 && u > 0.47 && u < 1.53 ? 2 : 0;
    }
    curCi = new Int16Array(n); curCol = new Float32Array(n * 3);
  };

  const toV = (cx, cy) => [(cx * tf.cw - tf.ex) / tf.k, (cy * tf.ch - tf.ey) / tf.k];
  const toC = (u, v) => [Math.floor((u * tf.k + tf.ex) / tf.cw), Math.floor((v * tf.k + tf.ey) / tf.ch)];

  const r = rng(404);
  const drops = [];
  for (let i = 0; i < 520; i++) {
    const near = i < 110;
    drops.push({ u: 0.47 + r() * 1.11, v: r(), near, sp: near ? 1.9 + r() * 0.6 : 0.9 + r() * 0.5, len: near ? 0.08 + r() * 0.07 : 0.02 + r() * 0.035, a: near ? 0.5 + r() * 0.3 : 0.3 + r() * 0.3 });
  }
  const eaves = [];
  for (let u = 0.5; u < 1.52; u += 0.045) eaves.push({ u: u + 0.01 * Math.sin(u * 50), t0: r() * 3, per: 1.2 + r() * 2.2 });
  const ripples = [], sparks = [];
  let nextBolt = live ? 14 : 9, bolt = null, lastT = 0, rip = 0, spk = 0;
  let CH = null;

  const put = (cx, cy, ch, cr, cg, cb, a) => {
    if (cx < 0 || cy < 0 || cx >= grid.ic || cy >= grid.ir) return;
    const i = cy * grid.ic + cx;
    curCol[i * 3] = curCol[i * 3] * (1 - a) + cr * a;
    curCol[i * 3 + 1] = curCol[i * 3 + 1] * (1 - a) + cg * a;
    curCol[i * 3 + 2] = curCol[i * 3 + 2] * (1 - a) + cb * a;
    if (a > 0.18) curCi[i] = ch;
  };

  return {
    render: { fontSize: opts.fontSize || 7, ramp: "!\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^`abcdefghijklmnopqrstuvwxyz{|}~", message: " ", typed: "", glitchUntil: 1.6, bloom: 0.45 },
    scale: 1,
    still: 3,
    frame(R, t) {
      const kk = `${R.cols}x${R.rows}x${R.cw}x${R.dpr}`;
      if (kk !== key) { key = kk; glyphs(R); prepare(R); CH = (s) => R.index.get(s); }
      const dt = Math.min(0.1, Math.max(0, t - lastT));
      lastT = t;
      const { ic, ir } = grid, n = ic * ir;
      curCi.set(baseCi); curCol.set(baseCol);

      if (t > nextBolt) { bolt = { t0: t, d: 0.25 + r() * 0.3 }; nextBolt = t + 22 + r() * 26; }
      let flash = 0;
      if (bolt) {
        const e = t - bolt.t0;
        flash = Math.exp(-e / 0.09) + 0.7 * Math.exp(-Math.max(0, e - bolt.d) / 0.14) * (e > bolt.d ? 1 : 0);
        if (e > 2) bolt = null;
      }
      const flick = 1 + 0.05 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1) + 0.03 * Math.sin(t * 17);
      for (let i = 0; i < n; i++) {
        const w = warm[i];
        let m = 1 + w * (flick - 1) * 3;
        if (rainM[i]) {
          const y = (i / ic) | 0, x = i - y * ic, [u, v] = toV(x, y);
          const band = Math.exp(-(((v - 0.5) / 0.12) ** 2));
          m *= 1 + band * (0.1 * Math.sin(u * 7 - t * 0.18 + 1.4 * Math.sin(v * 11 + t * 0.1)) + 0.05 * Math.sin(u * 21 - t * 0.4));
          if (flash > 0.01) {
            const sky = 1 - ss(0.35, 0.6, v);
            m *= 1 + flash * (0.25 + 0.5 * sky);
            const add = flash * (0.05 + 0.16 * sky);
            curCol[i * 3] += add * 0.85; curCol[i * 3 + 1] += add * 0.92; curCol[i * 3 + 2] += add;
          }
        } else if (flash > 0.01) m *= 1 + flash * 0.12;
        curCol[i * 3] *= m; curCol[i * 3 + 1] *= m; curCol[i * 3 + 2] *= m;
      }

      const pipe = CH("|"), colon = CH(":"), dot = CH("."), quote = CH("'"), comma = CH(","), dash = CH("-"), tilde = CH("~"), o = CH("o");
      const stepV = tf.ch / tf.k;
      for (const d of drops) {
        d.v += d.sp * dt;
        if (d.v - d.len > 0.86) { d.v = 0.09 - r() * 0.2; d.u = 0.47 + r() * 1.11; }
        const tilt = 0.06;
        for (let s = 0; s < d.len; s += stepV) {
          const v = d.v - s, u = d.u - s * tilt;
          if (v < 0.09 || v > 0.857) continue;
          const [cx, cy] = toC(u, v);
          if (cx < 0 || cy < 0 || cx >= ic || cy >= ir || !rainM[cy * ic + cx]) continue;
          const f = 1 - s / d.len, a = d.a * f * (1 + flash * 0.6);
          put(cx, cy, d.near ? pipe : f > 0.6 ? pipe : quote, 0.62, 0.7, 0.8, Math.min(0.95, a));
        }
      }

      for (const e of eaves) {
        const p = ((t + e.t0) % e.per) / e.per, fall = p * e.per;
        const gt = 0.55;
        const [cx] = toC(e.u, 0);
        if (fall < gt) {
          const [, cy] = toC(e.u, 0.092);
          put(cx, cy, fall > gt * 0.6 ? o : dot, 0.8, 0.88, 0.95, 0.4 + 0.5 * fall / gt);
        } else {
          const ft = fall - gt, v = 0.092 + 2.4 * ft * ft + 0.4 * ft;
          if (v < 0.86) {
            for (let s = 0; s < 0.05; s += stepV) { const [, cy] = toC(e.u, v - s); if (v - s > 0.09) put(cx, cy, s < stepV ? colon : pipe, 0.85, 0.9, 0.98, 0.8 * (1 - s / 0.05)); }
          } else if (v < 0.86 + 0.2) {
            if (!e.hit) { e.hit = true; for (let k = 0; k < 3; k++) sparks.push({ u: e.u + (r() - 0.5) * 0.02, v: 0.855, t0: t, vu: (r() - 0.5) * 0.25, vv: -0.25 - r() * 0.25 }); }
          }
          if (v < 0.2) e.hit = false;
        }
      }

      rip += dt * 18;
      while (rip > 1) {
        rip--;
        for (let tries = 0; tries < 6; tries++) {
          const u = 0.63 + r() * 0.95, v = 0.6 + r() * 0.13, [cx, cy] = toC(u, v);
          if (cx >= 0 && cy >= 0 && cx < ic && cy < ir && pondM[cy * ic + cx]) { ripples.push({ u, v, t0: t, m: 0.012 + r() * 0.02 }); break; }
        }
      }
      for (let i = ripples.length - 1; i >= 0; i--) {
        const q = ripples[i], e = t - q.t0, rad = e * 0.06;
        if (rad > q.m) { ripples.splice(i, 1); continue; }
        const a = 0.55 * (1 - rad / q.m);
        if (e < 0.08) { const [cx, cy] = toC(q.u, q.v); put(cx, cy, o, 0.85, 0.9, 0.95, 0.7); continue; }
        const steps = Math.max(6, Math.ceil(rad * tf.k / tf.cw * 4));
        for (let k = 0; k < steps; k++) {
          const ang = k / steps * Math.PI * 2, cs = Math.cos(ang), sn = Math.sin(ang);
          const [cx, cy] = toC(q.u + cs * rad, q.v + sn * rad * 0.28);
          if (cx < 0 || cy < 0 || cx >= ic || cy >= ir || !pondM[cy * ic + cx]) continue;
          put(cx, cy, sn < 0 ? tilde : dash, 0.7, 0.8, 0.88, a);
        }
      }

      spk += dt * 40;
      while (spk > 1) {
        spk--;
        for (let tries = 0; tries < 4; tries++) {
          const u = 0.47 + r() * 1.06, v = 0.74 + r() * 0.19, [cx, cy] = toC(u, v);
          if (cx >= 0 && cy >= 0 && cx < ic && cy < ir && wetM[cy * ic + cx]) { sparks.push({ u, v, t0: t, vu: (r() - 0.5) * 0.12, vv: -0.12 - r() * 0.12, small: wetM[cy * ic + cx] === 2 }); break; }
        }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i], e = t - s.t0;
        if (e > 0.28) { sparks.splice(i, 1); continue; }
        const [cx, cy] = toC(s.u + s.vu * e, s.v + s.vv * e + 2.2 * e * e);
        put(cx, cy, e < 0.06 ? (s.small ? comma : o) : e < 0.15 ? quote : dot, 0.8, 0.86, 0.92, (s.small ? 0.45 : 0.6) * (1 - e / 0.28));
      }

      const reveal = live || t > 2.2 ? 1 : ss(0, 1.6, t);
      for (let y = 0; y < ir; y++) {
        const v = y / ir;
        for (let x = 0; x < ic; x++) {
          const i = y * ic + x, ci = curCi[i];
          if (ci < 0) continue;
          if (reveal < 1 && v > reveal * 1.15 - 0.1 + 0.08 * Math.sin(x / ic * 17)) continue;
          R.L[i] = 0.5;
          R.CR[i] = Math.min(1, curCol[i * 3]); R.CG[i] = Math.min(1, curCol[i * 3 + 1]); R.CB[i] = Math.min(1, curCol[i * 3 + 2]);
          R.force[i] = ci;
        }
      }
    },
    reset() { ripples.length = 0; sparks.length = 0; bolt = null; },
  };
});

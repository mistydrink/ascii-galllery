ASCII.register("cosmos", (opts = {}) => {
  const { ss, rng } = ASCII;
  const live = !!opts.interactive;
  const q = opts.quality || 1;
  const RATIO = 14, LAST = 7, HOLD = 1.8, GLIDE = 2.4;
  const LAND_B64 = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP//8AFb///wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA///+x/////76fAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/gD/p////////AAAAAAAAAACxBwAAAAHgAAAAAAAAAAAAAAAAAAAAAAAAAAA///uAf//////+AAAABrvwAAAAAAAAAAH8AAAAAAAAAAAAAAAAAAAAAAAAeHznn/h////////4AAAABXsAAAAAAAAAAAAD4AAAAAAAAAAAAAAAAAAAAAAEcIA5MfAI///////8AAAAAPFAAAAAAAAAAAAAcAAAAAAAAAAAAAAAAAAAAABoCGc8X/AH///////4AAAAAAAAAAAAAB4AAAAB9+AAAAAAAAAAAAAAAAAAAAAD/wMzz8AAAP/////2AAAAAAAAAAAAD4AAAA////AAAB/oAAAAAAAAAAAAAACAwACAcAAAAP/////+AAAAAAAAAAAAMAAAAX///6AAAAAAAAAAAAAAAAAAAAP+Ac8+M/gAAD////+8AAAAAAAAAAAA4AAAH///+O+HAAHAAAAAAAAAAAAAAAf/+4/Y/94AAD////+wAAAAAAAAAAABwAHhH///////8AHwAAAAAwAAAAAAAAON/8E4//9AADf////gAAAAAAAAAAABwAPZ+///////4nv/gAAAAAAAH8gAAAAAP+A8f//8AA3///ogAAAAAABtgAAAAAfv/////////////8AAAAAB///+B/2H/+DnDxf8AAz////AAAAAAA//wAAAA8Pv//////////////9H8wAP////////QsDPzwD8AAf///wAAAAAAG///wIBe/3+/////////////////+AD////////+//fz4Y/wA7//4AAAAAAAD///+I////v//////////////////4EP///////////5gD/8A///gAAAAAAAf//5+P///8//////////////////7w/////////////qAD+QAP/wABr8AAAAf8f+D///////////////////////AwAf///////////zwx/AAP/wAAP8AAAB/4/+f//////////////////////4AMAf//////////+DBAbwAH/AAADAAAAN/j/////////////////////////+AAH///////////4AwgHQAD/AAAAAAAAf/H///////////////////////n/6AAP///////////wAA/AAAB+AAAAAAAB/+H//////////////////////jP+AAAH/9z////////gAA/wAAAMAAAAAACB//D7////////////////////+A/YAAAA/xAD///////gAA/wQAAAAAAAAAAB9/Ab///////////////////+ODgAAAAAB0AAX//////4AA/94AAAAAAAAAYA5+C///////////////////4AAHQAAAAABcAAP//////8AAf/+AAAAAAAAB8AA+i///////////////////wAAfgAAAAAMAAAC///////wAf/+AAAAAAAAAYAOeH///////////////////AAA/gAAAABQAAADf//////8Af//AAAAAAAAAcAPQH//////////////////8AAA/AAAAAEAAAAAP///////z///4AAAAAAADuAEDv//////////////////+AAA+AAAAAAAAAABP///////x///8AAAAAAAPHAf/////////////////////4AA8AAAAAAAAAAAn///////x///8AAAAAAAPPx//////////////////////6AA4AAAAAAAAAAAD///////////6AAAAAAAAPH//////////////////////6AAwAAAAAAAAAAAC///////////kAAAAAAAAQP//////////////////////zAAAAAAAAAAAAAABv////////+MMAAAAAAAAC///////////////////////7AAAAAAAAAAAAAAAL////////7wPgAAAAAAAf///////////////////////yAAAAAAAAAAAAAAAP/////////gCgAAAAAAAD///////////////////////iAAAAAAAAAAAAAAAP/////////pAAAAAAAAAD/////vP////////////////BAAAAAAAAAAAAAAAP/////////+AAAAAAAAAB//v//GP///////////////+AAAAAAAAAAAAAAAAP////////8wAAAAAAAAAB//P/+EP///////////////8CAAAAAAAAAAAAAAAP////////wgAAAAAAAADj/jz/+AD///////////////4HgAAAAAAAAAAAAAAP////////gAAAAAAAAAH/4Fw/4AA//////////////+ACAAAAAAAAAAAAAAAP////////gAAAAAAAAAH/wAcP8PA//////////////8AAAAAAAAAAAAAAAAAP///////8AAAAAAAAAAH/gMHfV///////////////v4AMAAAAAAAAAAAAAAAP///////8AAAAAAAAAAH/IMCOH//////////////+ZwAMAAAAAAAAAAAAAAAH///////oAAAAAAAQAAH/AACGP//////////////8BwAMAAAAAAAAAAAAAAAH///////wAAAAAAAAAAH+AAYDH//////////////+g4AYAAAAAAAAAAAAAAAD///////wAAAAAAAAAAAgf+AABs//////////////g4D4AAAAAAAAAAAAAAAB///////wAAAAAAAAAAAh/+AAAA//////////////A4fwAAAAAAAAAAAAAAAB///////gAAAAAAAAAAB//8AAAA//////////////Ah2AAAAAAAAAAAAAAAAAP/////+AAAAAAAAAAAD//+AAAB//////////////gjwAAAAAAAAAAAAAAAAAH/////4AAAAAAAAAAQH///4GAB//////////////gBAAAAAAAAAAAAAAAAAAG/////4AAAAAAAAAAAP///8PwD//////////////gCAAAAAAAAAAAAAAAAAACf////4AAAAAAAAAAAP////v////////////////gAAAAAAAAAAAAAAAAAAABv//xAYAAAAAAAAAAAP//////3//H///////////gAAAAAAAAAAAAAAAAAAAAv//AAYAAAAAAAAAAAf/////////H///////////wAAAAAAAAAAAAAAAAAAAB3/+AAcAAAAAAAAAAB///////8//h///////////gAAAAAAAAAAAAAAAAAAAAZ/+AAMAAAAAAAAAAD///////8//wH//////////AAAAAAAAAAAAAAAAAAAAAJ/+AAEAAAAAAAAAAH///////+f/wB/f////////AAAAAAAAAAAAAAAAAAAAAI/8AAAAAAAAAAAAAH///////+f/44Af///////8QAAAAAAAAAAAAAAAAAAAACf8AAAAAAAAAAAAAP///////+H//+AP///////4gAAAAAAAAAAAAAAAAAAAAAP8AAvAAAAAAAAAAP////////H///AD///////ggAAAAAAAAAAAAAAAAAAAAAH8AQBggAAAAAAAAf////////n//+ADf/4P//YAAAAAAAAAAAAAAAAAAAAAAAH+A4AYAAAAAAAAAP////////j//+AAf/4H/+IAAAAAAAAAAAAAAAgAAAAAAAH/B4ABwAAAAAAAAP////////h//8AAf/gD/8YAAAAAAAAAAAAAAAAAAAAAAAD/lwAD8AAAAAAAAP////////x//4AAf/AD/8QAAAAAAAAAAAAAAAAAAAAAAAAf/wAAAAAAAAAAAP////////4//gAAf+AB/+AAwAAAAAAAAAAAAAAAAAAAAAAH/wAAAAAAAAAAAP////////4f+AAAf8AD//AAwAAAAAAAAAAAAAAAAAAAAAAAH/AAAAAAAAAAAf////////8/8AAAPwAAP/gAgAAAAAAAAAAAAAAAAAAAAAAAD/gAAAAAAAAAAf////////+fgAAAPwAAP/gAwAAAAAAAAAAAAAAAAAAAAAAAA/AAAAAAAAAAAf/////////eAAAAHwAAP/gAsAAAAAAAAAAAAAAAAAAAAAAAAHAAAAAAAAAAAf/////////gBAAAHwAAM/gAKAAAAAAAAAAAAAAAAAAAAAAAADABIAAAAAAAAH/////////gIAAADwAAEfgALAAAAAAAAAAAAAAAAAAAAAAAADgPfIAAAAAAAH/////////34AAADwAAIPABIAAAAAAAAAAAAAAAAAAAAAAAAAyPf+AAAAAAAD//////////4AAADoAAIEACBAAAAAAAAAAAAAAAAAAAAAAAAA8///AAAAAAAB//////////wAAABIAAMAAEHAAAAAAAAAAAAAAAAAAAAAAAAAE///gAAAAAAB//////////wAAAAMAAEAAADgIAAAAAAAAAAAAAAAAAAAAAAAAf//wAAAAAAAf/////////gAAAAMAADAAMDAAAAAAAAAAAAAAAAAAAAAAAAAA////gAAAAAAP/B///////gAAAAAABDgAeAAAAAAAAAAAAAAAAAAAAAAAAAAAf///wAAAAAACAA3//////AAAAAAAAxgA+AAAAAAAAAAAAAAAAAAAAAAAAAAAf///4AAAAAAAAAD/////+AAAAAAAAZgB8BAAAAAAAAAAAAAAAAAAAAAAAAAB////4AAAAAAAAAD/////8AAAAAAAAMwH8AIAAAAAAAAAAAAAAAAAAAAAAAAB////8AAAAAAAAAD/////wAAAAAAAAHQf8AIAAAAAAAAAAAAAAAAAAAAAAAAD////4AAAAAAAAAH/////gAAAAAAAAHgf8cIAAAAAAAAAAAAAAAAAAAAAAAAD/////AAAAAAAAAH/////AAAAAAAAAD4f8ASgAAAAAAAAAAAAAAAAAAAAAAAH////+4AAAAAAAAH/////AAAAAAAAABwP50QwAAAAAAAAAAAAAAAAAAAAAAAH/////+AAAAAAAAD////+AAAAAAAAAB8P5wAL4AgAAAAAAAAAAAAAAAAAAAAD//////4AAAAAAAB////8AAAAAAAAAA8AxQif/AAAAAAAAAAAAAAAAAAAAAAH//////8AAAAAAAA////4AAAAAAAAAAcAAQAD/gAAAAAAAAAAAAAAAAAAAAAH///////gAAAAAAA////4AAAAAAAAAAMABAAI/ywAAAAAAAAAAAAAAAAAAAAD///////gAAAAAAA////4AAAAAAAAAADgAAAIf8BAAAAAAAAAAAAAAAAAAAAD///////gAAAAAAAf///4AAAAAAAAAAB+AABA/4AAAAAAAAAAAAAAAAAAAAAB///////gAAAAAAAf///4AAAAAAAAAAAAfsgAOMAAAAAAAAAAAAAAAAAAAAAA///////AAAAAAAAf///8AAAAAAAAAAAABCAAAGgAAAAAAAAAAAAAAAAAAAAA///////AAAAAAAAP///+AAAAAAAAAAAAAAAAAAgBAAAAAAAAAAAAAAAAAAAAf/////+AAAAAAAAP///8AAAAAAAAAAAAAACgCAEAAAAAAAAAAAAAAAAAAAAAf/////8AAAAAAAAf///8AQAAAAAAAAAAAAB+CAAAAAAAQAAAAAAAAAAAAAAAP/////4AAAAAAAAf///+AQAAAAAAAAAAAAD8DAAAAAAAAAAAAAAAAAAAAAAAP/////4AAAAAAAA////+AwAAAAAAAAAAAA38DgAAAAAAAAAAAAAAAAAAAAAAH/////4AAAAAAAA////+BwAAAAAAAAAAAD/8HgAAAAAAAAAAAAAAAAAAAAAAB/////4AAAAAAAA////8PwAAAAAAAAAAAH//XgAABABAAAAAgAAAAAAAAAAAAf////4AAAAAAAA////wPgAAAAAAAAAAAP//3wAAAAAAAAAAAAAAAAAAAAAAAP////wAAAAAAAA////gPgAAAAAAAAAAAP///wAAAAAAAAAAAAAAAAAAAAAAAP////wAAAAAAAAf//+APgAAAAAAAAAAAf///8AAAAAAAAAAAAAAAAAAAAAAAP////wAAAAAAAAf//+APgEAAAAAAAAAD////+AAIAAAAAAAAAIAAAAAAAAAAP////gAAAAAAAAP//+AfAAAAAAAAAAAf////+AAEAAAAAAAAAAAAAAAAAAAAP////AAAAAAAAAP///AfAAAAAAAAAAA//////AAAAAAAAAAAAAAAAAAAAAAAP///4AAAAAAAAAP//+APAAAAAAAAAAA//////gAAAAAAAAAAAAAAAAAAAAAAf///gAAAAAAAAAH//+AOAAAAAAAAAAB//////wAAAAAAAAAAAAAAAAAAAAAAf//+AAAAAAAAAAH//4AEAAAAAAAAAAA//////4AAAAAAAAAAAAAAAAAAAAAAf//+AAAAAAAAAAH//4AAAAAAAAAAAAB//////4AAAAAAAAAAAAAAAAAAAAAAf///AAAAAAAAAAH//4AAAAAAAAAAAAA//////8AAAAAAAAAAAAAAAAAAAAAAf//+AAAAAAAAAAD//wAAAAAAAAAAAAAf/////8AAAAAAAAAAAAAAAAAAAAAAf//8AAAAAAAAAAB//gAAAAAAAAAAAAAf/////4AAAAAAAAAAAAAAAAAAAAAA///8AAAAAAAAAAB//gAAAAAAAAAAAAAf/////4AAAAAAAAAAAAAAAAAAAAAA///wAAAAAAAAAAA//AAAAAAAAAAAAAAP/////4AAAAAAAAAAAAAAAAAAAAAAf//wAAAAAAAAAAA/+AAAAAAAAAAAAAAP/AP//wAAAAAAAAAAAAAAAAAAAAAA//vgAAAAAAAAAAA/4AAAAAAAAAAAAAAP8AG//gAAAAAAAAAAAAAAAAAAAAAA//3AAAAAAAAAAAAQAAAAAAAAAAAAAAAOAAF//gAAAAAAAAAAAAAAAAAAAAAB//4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//AAABAAAAAAAAAAAAAAAAAAB//4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/AAAAgAAAAAAAAAAAAAAAAAD//4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/AAAAQAAAAAAAAAAAAAAAAAD//wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABYAAAAcAAAAAAAAAAAAAAAAAB/8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4AAAAAAAAAAAAAAAAAD/8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYAAAAAAAAAAAAAAAAAD/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcAAADQAAAAAAAAAAAAAAAAAD/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcAAAHAAAAAAAAAAAAAAAAAAB/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAOAAAAAAAAAAAAAAAAAAF/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4AAAAAAAAAAAAAAAAAAH+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB4AAAAAAAAAAAAAAAAAAH+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAD/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP8AAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4AwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/AAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAAAAAAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAP4AAAAAAL+HgBj/AAAAAAAAAAAAAAAAAAAAAAAAAHAAAAAAAAAAAAAAAAAADf/gAAB//////////AAAAAAAAAAAAAAAAAAAAAAAABoAAAAAAAAAAAAAAAAB////8A////////////mAAAAAAAAAAAAAAAAAAAAAB38AAAAAAAAAAAAAAAGD////4D/////////////4AAAAAAAAAAAAAAAAAAAAAb+AAAAAAAAAAAM/gB//////4//////////////+gAAAAAAAAAAAAAAAAAAAD/8AAAAAAAA7+///////////5////////////////4AAAAAAAAAAAAAAHQABh5+AAAAAAAA//////////////////////////////gAAAAAAAAABgAAAP/+Gl/8AAAAAAAf/////////////////////////////+AAAAAAAAAAiARsAv/////+AAAAAAA//////////////////////////////sAAAAAAAAX////////////wAAAAAAF//////////////////////////////gAAAAAAAX///////////PwAAAAAAf///////////////////////////////gAAAAAD+P///////////8AAAAAAP////////////////////////////////zgAAAAAP///////////fgCAAD8A/////////////////////////////////+AAAAD4B///////////7wwAAD+AB///////////////////////////////+AAAAAAAA////////////wAAA/wAH///////////////////////////////+AAAAAAAP//////////////AAAA/////////////////////////////////+AAAAAAAH//////////////4D/n//////////////////////////////////8AAAAAH//////////////////////////////////////////////////////8A/wAP////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////";
  const LAND = Uint8Array.from(atob(LAND_B64), (c) => c.charCodeAt(0));
  const isLand = (lat, lon) => {
    const r = Math.min(179, Math.max(0, Math.floor(90 - lat))), c = ((Math.floor(lon + 180) % 360) + 360) % 360, i = r * 360 + c;
    return (LAND[i >> 3] >> (7 - (i & 7))) & 1;
  };

  const set = () => ({ x: [], y: [], z: [], c: [], l: [] });
  const add = (s, x, y, z, col, l) => { s.x.push(x); s.y.push(y); s.z.push(z); s.c.push(col[0], col[1], col[2]); s.l.push(l); };
  const pack = (s) => ({ n: s.x.length, x: Float32Array.from(s.x), y: Float32Array.from(s.y), z: Float32Array.from(s.z), c: Float32Array.from(s.c), l: Float32Array.from(s.l) });
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const N = (k) => Math.max(1, Math.round(k * q));

  const scenes = [];

  {
    const r = rng(101), solid = set(), glow = set(), nodes = [[0, 0, 0]];
    for (let i = 0; i < 150; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 1.3, e = (r() - 0.5) * 0.9; nodes.push([Math.cos(a) * d, Math.sin(a) * d, e]); }
    const link = (a, b) => {
      const m = N(70);
      for (let k = 0; k < m; k++) {
        const t = k / m, s = 0.012 + 0.01 * Math.sin(t * Math.PI);
        const x = a[0] + (b[0] - a[0]) * t + r.normal() * s, y = a[1] + (b[1] - a[1]) * t + r.normal() * s, z = a[2] + (b[2] - a[2]) * t + r.normal() * s;
        add(solid, x, y, z, mix([0.45, 0.35, 0.95], [0.85, 0.7, 1], r()), 0.3 + r() * 0.35);
      }
    };
    nodes.forEach((a, i) => {
      const near = nodes.map((b, j) => [Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), j]).filter(([d, j]) => j !== i && d < 0.42).sort((p, q2) => p[0] - q2[0]).slice(0, 3);
      for (const [, j] of near) if (j > i) link(a, nodes[j]);
      const m = N(i === 0 ? 60 : 24);
      for (let k = 0; k < m; k++) add(solid, a[0] + r.normal() * 0.02, a[1] + r.normal() * 0.02, a[2] + r.normal() * 0.02, [1, 0.85, 0.95], 0.55 + r() * 0.4);
      add(glow, a[0], a[1], a[2], [0.75, 0.55, 1], 0.5);
    });
    for (let k = 0; k < 900; k++) { const a = k / 900 * 6.283; add(glow, Math.cos(a) * 1.42, Math.sin(a) * 1.42, 0, [1, 0.55, 0.3], 0.05); }
    scenes.push({ solid: pack(solid), glow: pack(glow), E: [0, 0], X: () => [0, 0], rot: (t) => [t * 0.03, 0.25] });
  }

  {
    const r = rng(202), solid = set(), glow = set(), GA = [-0.42, 0.16];
    for (let s = 0; s < 70; s++) {
      let a = r() * 6.283, d = 0.5 + r() * 0.85, x = Math.cos(a) * d + GA[0] * 0.3, y = Math.sin(a) * d * 0.8 + GA[1] * 0.3, z = (r() - 0.5) * 0.4;
      const steps = N(90);
      for (let k = 0; k < steps; k++) {
        const dx = GA[0] - x, dy = GA[1] - y, dd = Math.hypot(dx, dy) + 1e-3;
        x += dx / dd * 0.012 + -dy / dd * 0.004 * Math.sin(s); y += dy / dd * 0.012 + dx / dd * 0.004 * Math.sin(s); z *= 0.985;
        if (dd < 0.05) break;
        if (r() < 0.6) add(solid, x + r.normal() * 0.01, y + r.normal() * 0.01, z, mix([1, 0.8, 0.5], [1, 0.97, 0.9], r()), 0.25 + r() * 0.45);
      }
    }
    for (let k = 0; k < N(260); k++) add(solid, GA[0] + r.normal() * 0.05, GA[1] + r.normal() * 0.05, r.normal() * 0.04, [1, 0.95, 0.85], 0.6 + r() * 0.35);
    for (let k = 0; k < N(80); k++) add(solid, 0.25 + r.normal() * 0.03, -0.12 + r.normal() * 0.03, r.normal() * 0.02, [1, 1, 1], 0.7);
    add(glow, GA[0], GA[1], 0, [1, 0.8, 0.5], 2.5);
    scenes.push({ solid: pack(solid), glow: pack(glow), E: [0, 0], X: () => [0.25, -0.12], rot: (t) => [Math.sin(t * 0.05) * 0.2, 0.2] });
  }

  {
    const r = rng(303), solid = set(), glow = set(), V = [-0.25, 0.2];
    for (let k = 0; k < N(1600); k++) { const d = Math.abs(r.normal()) * 0.12; const a = r() * 6.283; add(solid, V[0] + Math.cos(a) * d, V[1] + Math.sin(a) * d * 0.8, r.normal() * 0.05, mix([1, 0.92, 0.75], [1, 1, 1], r()), 0.35 + 0.5 * Math.exp(-d * 10)); }
    for (let g = 0; g < 70; g++) {
      const a = r() * 6.283, d = 0.25 + r() * 1.05, cx = V[0] + Math.cos(a) * d, cy = V[1] + Math.sin(a) * d * 0.55, m = N(8 + r() * 30);
      for (let k = 0; k < m; k++) add(solid, cx + r.normal() * 0.025, cy + r.normal() * 0.025, r.normal() * 0.04, mix([0.8, 0.85, 1], [1, 0.95, 0.85], r()), 0.3 + r() * 0.4);
    }
    for (let k = 0; k < N(50); k++) add(solid, 0.45 + r.normal() * 0.02, -0.2 + r.normal() * 0.02, 0, [1, 1, 1], 0.75);
    add(glow, V[0], V[1], 0, [1, 0.9, 0.7], 1.6);
    scenes.push({ solid: pack(solid), glow: pack(glow), E: [0, 0], X: () => [0.45, -0.2], rot: (t) => [Math.sin(t * 0.04) * 0.25, 0.35] });
  }

  const spiral = (s, cx, cy, rad, tilt, rot, arms, count, core, armCol, r) => {
    const ct = Math.cos(tilt), st = Math.sin(tilt), cr = Math.cos(rot), sr = Math.sin(rot);
    for (let k = 0; k < count; k++) {
      let x, y, col, l;
      if (r() < 0.25) {
        const d = Math.abs(r.normal()) * 0.16;
        const a = r() * 6.283; x = Math.cos(a) * d * 1.3; y = Math.sin(a) * d * 0.7; col = core; l = 0.55 + 0.4 * Math.exp(-d * 8);
      } else {
        const arm = (r() * arms) | 0, th = r() * 4.2, rr = 0.14 + th * 0.2;
        const a = th * 1.1 + arm * 2 * Math.PI / arms;
        x = Math.cos(a) * rr + r.normal() * 0.035; y = Math.sin(a) * rr + r.normal() * 0.035;
        col = r() < 0.06 ? [1, 0.55, 0.7] : mix(armCol, [1, 1, 1], r() * 0.5); l = 0.3 + r() * 0.45;
      }
      const z = r.normal() * 0.02, x1 = x * cr - y * sr, y1 = x * sr + y * cr;
      add(s, cx + x1 * rad, cy + y1 * rad * ct, (z + y1 * st) * rad, col, l);
    }
  };

  {
    const r = rng(404), solid = set(), glow = set();
    spiral(solid, 0, 0, 0.17, 0.4, 0, 4, N(2600), [1, 0.88, 0.6], [0.65, 0.78, 1], r);
    spiral(solid, 0.78, 0.3, 0.36, 1.1, 0.6, 2, N(5200), [1, 0.9, 0.7], [0.75, 0.82, 1], r);
    spiral(solid, 0.95, -0.25, 0.11, 0.8, 1.2, 2, N(900), [0.9, 0.9, 1], [0.7, 0.8, 1], r);
    for (let k = 0; k < N(200); k++) add(solid, -0.11 + r.normal() * 0.012, -0.08 + r.normal() * 0.008, 0, [0.85, 0.9, 1], 0.5);
    for (let k = 0; k < N(90); k++) add(solid, -0.15 + r.normal() * 0.008, -0.13 + r.normal() * 0.006, 0, [0.85, 0.9, 1], 0.45);
    for (let d = 0; d < 45; d++) { const a = r() * 6.283, rr = 0.15 + r() * 1.05, x = 0.36 + Math.cos(a) * rr, y = 0.1 + Math.sin(a) * rr * 0.7; for (let k = 0; k < N(6); k++) add(solid, x + r.normal() * 0.008, y + r.normal() * 0.008, 0, [0.85, 0.85, 0.95], 0.25 + r() * 0.2); }
    add(glow, 0.78, 0.3, 0, [1, 0.9, 0.75], 1.4); add(glow, 0, 0, 0, [1, 0.9, 0.75], 0.8);
    scenes.push({ solid: pack(solid), glow: pack(glow), E: [0.36, 0.1], X: () => [0, 0], rot: (t) => [Math.sin(t * 0.05) * 0.15, 0.25] });
  }

  const SUN_R = 1.2;
  {
    const r = rng(505), solid = set(), glow = set();
    for (let k = 0; k < N(9000); k++) {
      let x, y, z, col, l;
      const u = r();
      if (u < 0.2) {
        const d = Math.abs(r.normal()) * 0.12, a = r() * 6.283;
        x = Math.cos(a) * d * (1 + 0.8 * Math.abs(Math.cos(a))); y = Math.sin(a) * d * 0.55; z = r.normal() * 0.05 * Math.exp(-d * 4);
        col = mix([1, 0.78, 0.45], [1, 0.95, 0.8], r()); l = 0.5 + 0.45 * Math.exp(-d * 6);
        x *= 2.1; y *= 2.1;
      } else {
        const arm = u < 0.75 ? ((r() * 2) | 0) * 2 : 1 + ((r() * 2) | 0) * 2, th = Math.pow(r(), 0.8) * 5.0, rr = 0.1 + th * 0.085;
        const a = th * 0.95 + arm * Math.PI / 2, w = (arm % 2 ? 0.022 : 0.016) * (1 + rr);
        x = Math.cos(a) * rr + r.normal() * w; y = Math.sin(a) * rr + r.normal() * w; z = r.normal() * 0.012;
        const dust = Math.abs(Math.sin(Math.atan2(y, x) * 2 - Math.log(Math.hypot(x, y) + 0.01) * 4.2)) < 0.12;
        col = r() < 0.05 ? [1, 0.5, 0.68] : mix([0.6, 0.72, 1], [0.95, 0.97, 1], r() * 0.7); l = (0.35 + r() * 0.5) * (dust ? 0.4 : 1);
        if (dust) col = [0.55, 0.35, 0.25];
        x *= 2.1; y *= 2.1; z *= 2;
      }
      add(solid, x, y, z, col, l);
    }
    add(glow, 0, 0, 0, [1, 0.85, 0.6], 4.5);
    const sunA = 2.3;
    scenes.push({
      solid: pack(solid), glow: pack(glow), E: [0, 0],
      X: () => [Math.cos(sunA) * SUN_R, Math.sin(sunA) * SUN_R],
      spin: (t) => t * 0.025, rot: () => [0, 0.5],
    });
  }

  {
    const r = rng(606), solid = set(), glow = set();
    const types = [[0.76, [1, 0.62, 0.45], 0.35], [0.88, [1, 0.8, 0.6], 0.45], [0.95, [1, 0.95, 0.8], 0.55], [0.985, [0.95, 0.97, 1], 0.7], [1, [0.7, 0.8, 1], 0.9]];
    for (let k = 0; k < N(500); k++) {
      const u = r(), ty = types.find((t2) => u < t2[0]), d = 0.12 + Math.pow(r(), 0.6) * 1.25, a = r() * 6.283, e = Math.acos(2 * r() - 1);
      const x = Math.sin(e) * Math.cos(a) * d, y = Math.cos(e) * d, z = Math.sin(e) * Math.sin(a) * d;
      for (let m = 0; m < (ty[2] > 0.6 ? 5 : 2); m++) add(solid, x + r.normal() * 0.006, y + r.normal() * 0.006, z, ty[1], ty[2] + r() * 0.1);
      add(glow, x, y, z, ty[1], ty[2] * 0.08);
    }
    const named = [[0.13, -0.05, 0.08, [1, 0.95, 0.8], 0.9], [0.16, -0.04, 0.09, [1, 0.8, 0.6], 0.7], [0.27, 0.1, -0.12, [0.85, 0.92, 1], 1], [-0.35, 0.22, 0.2, [1, 0.97, 0.9], 0.9], [0.5, -0.3, -0.25, [1, 0.6, 0.4], 0.85]];
    for (const [x, y, z, c, l] of named) { for (let m = 0; m < 14; m++) add(solid, x + r.normal() * 0.008, y + r.normal() * 0.008, z, c, l); add(glow, x, y, z, c, 0.35); }
    for (let m = 0; m < 30; m++) add(solid, r.normal() * 0.012, r.normal() * 0.012, 0, [1, 0.92, 0.6], 0.95);
    add(glow, 0, 0, 0, [1, 0.85, 0.5], 0.6);
    for (let k = 0; k < N(1500); k++) { const a = r() * 6.283, e = Math.acos(2 * r() - 1), d = 0.09 + r() * 0.015; add(glow, Math.sin(e) * Math.cos(a) * d, Math.cos(e) * d, Math.sin(e) * Math.sin(a) * d, [0.55, 0.7, 1], 0.012); }
    scenes.push({ solid: pack(solid), glow: pack(glow), E: [0, 0], X: () => [0, 0], rot: (t) => [t * 0.06, 0.2] });
  }

  const PLANETS = [
    { a: 0.39, d: 0.2, s: 0.018, c: [0.75, 0.7, 0.65] }, { a: 0.72, d: 0.31, s: 0.028, c: [1, 0.85, 0.55] },
    { a: 1.0, d: 0.43, s: 0.03, c: [0.35, 0.6, 1], earth: true }, { a: 1.52, d: 0.55, s: 0.022, c: [1, 0.5, 0.3] },
    { a: 5.2, d: 0.78, s: 0.075, c: [1, 0.8, 0.6], bands: true }, { a: 9.5, d: 0.98, s: 0.062, c: [1, 0.9, 0.65], ring: true },
    { a: 19.2, d: 1.15, s: 0.042, c: [0.6, 0.95, 1] }, { a: 30, d: 1.3, s: 0.04, c: [0.4, 0.55, 1] },
  ];
  const EARTH_P = 14;
  const orbitAngle = (p, t) => p.a0 + t * 2 * Math.PI / (EARTH_P * Math.pow(p.a, 1.5));
  {
    const r = rng(707);
    PLANETS.forEach((p) => { p.a0 = r() * 6.283; });
    const belt = set();
    for (let k = 0; k < N(900); k++) { const a = r() * 6.283, d = 0.64 + r() * 0.08; belt.x.push(Math.cos(a) * d); belt.y.push(r.normal() * 0.006); belt.z.push(Math.sin(a) * d); belt.c.push(0.7, 0.65, 0.6); belt.l.push(0.25 + r() * 0.2); belt.w = belt.w || []; belt.w.push(2 * Math.PI / (EARTH_P * Math.pow(2.2 + d * 3, 1.5))); }
    const B = pack(belt); B.w = Float32Array.from(belt.w);
    scenes.push({ solar: true, belt: B, E: [0, 0], X: (t) => { const p = PLANETS[2], a = orbitAngle(p, t); return [Math.cos(a) * p.d, Math.sin(a) * p.d]; } });
  }
  scenes.push({ earth: true, E: [0, 0], X: () => [0, 0] });

  const SPH = [];
  {
    const n = Math.round(1400 * q);
    for (let k = 0; k < n; k++) { const phi = Math.acos(1 - 2 * (k + 0.5) / n), th = Math.PI * (1 + Math.sqrt(5)) * (k + 0.5); SPH.push([Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th)]); }
  }
  const EG = [];
  {
    const n = Math.round(42000 * q);
    for (let k = 0; k < n; k++) {
      const phi = Math.acos(1 - 2 * (k + 0.5) / n), th = Math.PI * (1 + Math.sqrt(5)) * (k + 0.5);
      const x = Math.sin(phi) * Math.cos(th), y = Math.cos(phi), z = Math.sin(phi) * Math.sin(th);
      const lat = 90 - phi * 180 / Math.PI, lon = ((th * 180 / Math.PI) % 360) - 180;
      EG.push([x, y, z, lat, lon, isLand(lat, lon)]);
    }
  }

  const cap = 60000 + EG.length + PLANETS.length * SPH.length + 4000;
  const X = new Float32Array(cap), Y = new Float32Array(cap), Z = new Float32Array(cap), L = new Float32Array(cap), C = new Float32Array(cap * 3);
  const GX = new Float32Array(cap), GY = new Float32Array(cap), GZ = new Float32Array(cap), GL = new Float32Array(cap), GC = new Float32Array(cap * 3);
  let n = 0, g = 0;
  const pt = (x, y, z, cr, cg, cb, l) => { if (l <= 0.01) return; X[n] = x; Y[n] = y; Z[n] = z; L[n] = l; C[n * 3] = cr; C[n * 3 + 1] = cg; C[n * 3 + 2] = cb; n++; };
  const gp = (x, y, z, cr, cg, cb, l) => { if (l <= 0.002) return; GX[g] = x; GY[g] = y; GZ[g] = z; GL[g] = l; GC[g * 3] = cr; GC[g * 3 + 1] = cg; GC[g * 3 + 2] = cb; g++; };

  const view = (f, shift, a) => {
    const zs = Math.min(f, 1.2) * 0.5;
    return (x, y, z) => [(x - shift[0]) * f, (y - shift[1]) * f, z * zs];
  };

  const drawStatic = (S, t, f, shift, a, glowK = 1) => {
    const [yaw, pitch] = S.rot(t), spin = S.spin ? S.spin(t) : 0;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cs = Math.cos(spin), sn = Math.sin(spin);
    const T = (x, y, z) => {
      if (spin) { const x0 = x * cs - y * sn; y = x * sn + y * cs; x = x0; }
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
    };
    const ex = S.X(t), xs = T(ex[0], ex[1], 0), es = T(S.E[0], S.E[1], 0);
    const sh = [es[0] + (xs[0] - es[0]) * shift, es[1] + (xs[1] - es[1]) * shift];
    const V = view(f, sh, a);
    for (const [P, solid] of [[S.solid, true], [S.glow, false]]) {
      for (let i = 0; i < P.n; i++) {
        const p = T(P.x[i], P.y[i], P.z[i]), v = V(p[0], p[1], p[2]);
        if (Math.abs(v[0]) > 4 || Math.abs(v[1]) > 3) continue;
        if (solid) pt(v[0], v[1], v[2], P.c[i * 3], P.c[i * 3 + 1], P.c[i * 3 + 2], P.l[i] * a);
        else gp(v[0], v[1], v[2], P.c[i * 3], P.c[i * 3 + 1], P.c[i * 3 + 2], P.l[i] * a * glowK);
      }
    }
  };

  const ball = (cx, cy, cz, rad, col, sun, a, bands, tt) => {
    if (rad > 0.7 || Math.abs(cx) - rad > 2.6 || Math.abs(cy) - rad > 1.8) return;
    for (const s of SPH) {
      if (s[2] < -0.1) continue;
      const d = Math.max(0, s[0] * sun[0] + s[1] * sun[1] + s[2] * sun[2]);
      let k = 0.12 + 0.95 * d;
      if (bands) k *= 0.8 + 0.2 * Math.sin(s[1] * 22 + Math.sin(s[0] * 3 + tt) * 0.6);
      pt(cx + s[0] * rad, cy + s[1] * rad, cz + s[2] * rad, col[0], col[1], col[2], Math.min(0.95, k * a));
    }
  };

  const drawSolar = (S, t, f, shift, a) => {
    const pitch = 0.42, cp = Math.cos(pitch), sp = Math.sin(pitch);
    const T = (x, y, z) => [x, y * cp - z * sp, y * sp + z * cp];
    const e = S.X(t), ex = T(e[0], 0, e[1]);
    const sh = [ex[0] * shift, ex[1] * shift];
    const V = view(f, sh, a);
    let v = V(0, 0, 0);
    if (0.1 * f < 0.7 && Math.abs(v[0]) < 3) for (const s of SPH) { const w = V(s[0] * 0.1, s[1] * 0.1, s[2] * 0.1); if (s[2] > -0.1) pt(w[0], w[1], w[2], 1, 0.85, 0.45, Math.min(0.95, (0.75 + 0.25 * s[2]) * a)); }
    for (let k = 0; k < 220; k++) { const ang = k / 220 * 6.283, rr = 0.1 + 0.05 * ((k * 7919) % 13) / 13; gp(v[0] + Math.cos(ang) * rr * f, v[1] + Math.sin(ang) * rr * f, v[2], 1, 0.75, 0.35, 0.06 * a); }
    gp(v[0], v[1], v[2], 1, 0.8, 0.4, 3 * a);
    PLANETS.forEach((p) => {
      const m = Math.round(160 + p.d * 220);
      for (let k = 0; k < m; k++) { const ang = k / m * 6.283, o = T(Math.cos(ang) * p.d, 0, Math.sin(ang) * p.d), w = V(o[0], o[1], o[2] - 0.02); pt(w[0], w[1], w[2], 0.45, 0.48, 0.62, 0.22 * a); }
      const ang = orbitAngle(p, t), o = T(Math.cos(ang) * p.d, 0, Math.sin(ang) * p.d), w = V(o[0], o[1], o[2]);
      const sun = (() => { const dx = -o[0], dy = -o[1], dz = -o[2], l = Math.hypot(dx, dy, dz) || 1; return [dx / l, dy / l, dz / l]; })();
      ball(w[0], w[1], w[2], p.s * 1.5 * f, p.c, sun, a, p.bands, t);
      if (p.ring) {
        for (let k = 0; k < 500; k++) {
          const ra = k / 500 * 6.283, rr = p.s * 1.5 * (1.5 + 0.6 * ((k * 31) % 7) / 7);
          const q2 = T(Math.cos(ang) * p.d + Math.cos(ra) * rr, Math.sin(ra) * rr * 0.25, Math.sin(ang) * p.d + Math.sin(ra) * rr), wq = V(q2[0], q2[1], q2[2]);
          pt(wq[0], wq[1], wq[2], 0.95, 0.85, 0.65, 0.4 * a);
        }
      }
      if (p.earth) gp(w[0], w[1], w[2], 0.4, 0.7, 1, 0.25 * a);
    });
    const B = S.belt;
    for (let i = 0; i < B.n; i++) {
      const ang = t * B.w[i], c = Math.cos(ang), s = Math.sin(ang), x = B.x[i] * c - B.z[i] * s, z = B.x[i] * s + B.z[i] * c;
      const o = T(x, B.y[i], z), w = V(o[0], o[1], o[2]);
      pt(w[0], w[1], w[2], B.c[i * 3], B.c[i * 3 + 1], B.c[i * 3 + 2], B.l[i] * a);
    }
  };

  const drawEarth = (t, f, a) => {
    const R0 = 0.82 * f, tilt = 23.4 * Math.PI / 180, spin = t * 0.35, ct = Math.cos(tilt), st = Math.sin(tilt), cs = Math.cos(spin), sn = Math.sin(spin);
    const sun = [-0.75, 0.25, 0.62], sl = Math.hypot(...sun);
    const sx = sun[0] / sl, sy = sun[1] / sl, sz = sun[2] / sl;
    for (const e of EG) {
      let x = e[0] * cs + e[2] * sn, z = -e[0] * sn + e[2] * cs, y = e[1];
      const x1 = x * ct - y * st, y1 = x * st + y * ct;
      if (z < -0.05) continue;
      const day = x1 * sx + y1 * sy + z * sz, lit = Math.max(0, day), ice = Math.abs(e[3]) > 72;
      const cl = 0.5 + 0.5 * Math.sin(e[4] * 0.09 + Math.sin(e[3] * 0.2 + t * 0.15) * 2 + t * 0.05) * Math.sin(e[3] * 0.13 + e[4] * 0.03);
      const cloud = cl > 0.82 ? (cl - 0.82) / 0.18 : 0;
      let col = ice ? [0.92, 0.95, 1] : e[5] ? (Math.abs(e[3]) < 20 ? [0.35, 0.65, 0.3] : [0.55, 0.6, 0.35]) : [0.12, 0.35, 0.85];
      col = mix(col, [1, 1, 1], cloud * 0.85);
      let l = (0.06 + 0.95 * lit) * (e[5] || ice || cloud > 0.2 ? 1 : 0.8);
      if (day < 0.05 && e[5] && !ice && (Math.sin(e[3] * 3.1) * Math.sin(e[4] * 2.7) > 0.6)) { col = [1, 0.75, 0.4]; l = 0.35; }
      const spec = !e[5] && !ice ? Math.pow(Math.max(0, z * 0.5 + x1 * sx * 0.5 + y1 * sy * 0.5), 18) * 0.5 : 0;
      pt(x1 * R0, y1 * R0, z * R0 * 0.5, Math.min(1, col[0] + spec), Math.min(1, col[1] + spec), Math.min(1, col[2] + spec), Math.min(0.95, l * a));
    }
    for (let k = 0; k < 600; k++) { const ang = k / 600 * 6.283, rr = R0 * (1.03 + 0.03 * ((k * 17) % 5) / 5); const d = Math.max(0, Math.cos(ang) * sx + Math.sin(ang) * sy); gp(Math.cos(ang) * rr, Math.sin(ang) * rr, 0, 0.45, 0.7, 1, (0.04 + 0.1 * d) * a); }
    const ma = t * 0.12, mr = 1.35 * f, mx = Math.cos(ma) * mr, mz = Math.sin(ma) * mr * 0.35, my = Math.sin(ma) * mr * 0.12;
    for (const s of SPH) {
      if (s[2] < -0.1) continue;
      const d = Math.max(0, s[0] * sx + s[1] * sy + s[2] * sz), crater = Math.sin(s[0] * 23) * Math.sin(s[1] * 19) > 0.55 ? 0.7 : 1;
      pt(mx + s[0] * 0.13 * f, my + s[1] * 0.13 * f, (mz + s[2] * 0.13 * f) * 0.5, 0.82, 0.82, 0.85, Math.min(0.9, (0.08 + 0.9 * d) * crater * a));
    }
  };

  const bgStars = (() => { const r = rng(9), s = []; for (let k = 0; k < 500; k++) s.push([(r() * 2 - 1) * 2.6, (r() * 2 - 1) * 1.6, r(), r() * 6.28]); return s; })();

  let z = 0, zt = 0;
  const tour = (t) => {
    const per = HOLD + GLIDE, k = Math.floor(t / per), f = t - k * per;
    if (k >= LAST) return LAST;
    return k + ss(HOLD, per, f);
  };

  return {
    render: { fontSize: opts.fontSize || 8, ramp: " .:-=+*xo%#&@", message: " ", typed: "", glitchUntil: 1.2, bloom: 0.8 },
    scale: 1,
    still: 0,
    loop: live ? null : (HOLD + GLIDE) * LAST + 4,
    wheel(dy) {
      if ((dy > 0 && zt >= LAST) || (dy < 0 && zt <= 0)) return false;
      zt = Math.max(0, Math.min(LAST, zt + dy * 0.0022));
      return true;
    },
    reset() { z = 0; zt = 0; },
    frame(R, t, st) {
      n = 0; g = 0;
      if (live) {
        if (st && st.drag) { const dy = st.drag.y - (this._dy || 0); this._dy = st.drag.y; if (st.drag.down || Math.abs(dy) > 0.01) zt = Math.max(0, Math.min(LAST, zt - dy * 0.006)); }
        z += (zt - z) * 0.09;
      } else z = tour(t);
      for (const s of bgStars) gp(s[0], s[1], -1, 0.85, 0.88, 1, (0.02 + 0.03 * s[2]) * (0.6 + 0.4 * Math.sin(t * 2 + s[3])));
      for (let i = 0; i <= LAST; i++) {
        const lz = z - i;
        if (lz < -0.65 || lz > 1.0) continue;
        const a = ss(-0.6, -0.2, lz) * (1 - ss(0.58, 0.97, lz));
        if (a <= 0.01) continue;
        const f = Math.pow(RATIO, lz), shift = ss(0.0, 0.42, lz);
        const S = scenes[i];
        if (S.solar) drawSolar(S, t, f, shift, a);
        else if (S.earth) drawEarth(t, f, a);
        else drawStatic(S, t, f, shift, a);
      }
      if (n) R.points(n, X, Y, Z, C, L);
      if (g) R.points(g, GX, GY, GZ, GC, GL, { glow: true });
    },
  };
});

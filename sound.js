(() => {
  let ctx = null, master = null, wetBus = null, white = null, brown = null, muted = false;
  try { muted = localStorage.getItem("ascii-muted") === "1"; } catch {}

  const noise = (soft) => {
    const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let v = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; v = (v + 0.02 * w) / 1.02; d[i] = soft ? v * 3.5 : w; }
    for (let i = 0; i < 2000; i++) { const k = i / 2000; d[i] = d[i] * k + d[n - 2000 + i] * (1 - k); }
    return b;
  };

  const wake = () => {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 5;
      master.connect(comp).connect(ctx.destination);
      white = noise(false); brown = noise(true);
      const len = ctx.sampleRate * 2.6, ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
      wetBus = ctx.createConvolver(); wetBus.buffer = ir;
      const wg = ctx.createGain(); wg.gain.value = 0.5;
      wetBus.connect(wg).connect(master);
    }
    if (ctx.state === "suspended" && !document.hidden) ctx.resume().catch(() => {});
    return ctx;
  };

  const source = (wave) => {
    if (wave === "white" || wave === "brown") { const s = ctx.createBufferSource(); s.buffer = wave === "white" ? white : brown; s.loop = true; return s; }
    const o = ctx.createOscillator(); o.type = wave; return o;
  };
  const chain = (src, bus, { filter = "lowpass", cut = 20000, q = 0.7, pan = 0, wet = 0 }) => {
    const f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner();
    f.type = filter; f.frequency.value = cut; f.Q.value = q; g.gain.value = 0; p.pan.value = Math.max(-1, Math.min(1, pan));
    src.connect(f).connect(g).connect(p).connect(bus.dry);
    if (wet) { const w = ctx.createGain(); w.gain.value = wet; p.connect(w).connect(bus.wet); }
    return { f, g, p };
  };

  const open = (volume = 1) => {
    const loops = new Map();
    let bus = null, closed = false;
    const ready = () => {
      if (closed || !ctx || ctx.state !== "running") return false;
      if (!bus) { bus = { dry: ctx.createGain(), wet: ctx.createGain() }; bus.dry.gain.value = bus.wet.gain.value = volume; bus.dry.connect(master); bus.wet.connect(wetBus); }
      return true;
    };
    wake();
    return {
      loop(name, o) {
        if (!ready()) return;
        const t = ctx.currentTime, tau = o.glide ?? 0.12;
        let l = loops.get(name);
        if (!l) {
          const src = source(o.wave || "brown");
          l = { src, ...chain(src, bus, o) };
          if (o.trem) { const lfo = ctx.createOscillator(), a = ctx.createGain(), v = ctx.createGain(); lfo.frequency.value = o.trem; a.gain.value = 0.5; v.gain.value = 0.5; lfo.connect(a).connect(v.gain); l.g.disconnect(); l.g.connect(v).connect(l.p); lfo.start(); l.lfo = lfo; }
          src.start(0, src.buffer ? Math.random() * 3 : 0);
          loops.set(name, l);
        }
        l.g.gain.setTargetAtTime(Math.max(0, o.gain ?? 0.1), t, tau);
        if (o.cut) l.f.frequency.setTargetAtTime(o.cut, t, tau);
        if (o.f && l.src.frequency) l.src.frequency.setTargetAtTime(o.f, t, tau);
        if (o.pan !== undefined) l.p.pan.setTargetAtTime(Math.max(-1, Math.min(1, o.pan)), t, tau);
      },
      hit(o) {
        if (!ready()) return;
        const t = ctx.currentTime + (o.at || 0), dur = o.dur || 0.2, src = source(o.wave || "sine"), n = chain(src, bus, o), a = o.attack ?? 0.004;
        if (src.frequency) { src.frequency.setValueAtTime(o.f || 440, t); if (o.f2) src.frequency.exponentialRampToValueAtTime(o.f2, t + dur); }
        if (o.cut2) { n.f.frequency.setValueAtTime(o.cut, t); n.f.frequency.exponentialRampToValueAtTime(o.cut2, t + dur); }
        n.g.gain.setValueAtTime(0.0001, t);
        n.g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.gain ?? 0.2), t + a);
        n.g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
        src.start(t, src.buffer ? Math.random() * 3 : 0); src.stop(t + a + dur + 0.05);
      },
      close() {
        if (closed) return;
        closed = true;
        if (!bus) return;
        const t = ctx.currentTime;
        bus.dry.gain.setTargetAtTime(0, t, 0.12); bus.wet.gain.setTargetAtTime(0, t, 0.12);
        setTimeout(() => { for (const l of loops.values()) { l.src.stop(); l.lfo?.stop(); } bus.dry.disconnect(); bus.wet.disconnect(); }, 900);
      },
    };
  };

  for (const e of ["pointerdown", "keydown"]) addEventListener(e, () => { if (ctx) wake(); }, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => { if (!ctx) return; document.hidden ? ctx.suspend() : ctx.resume().catch(() => {}); });

  ASCII.sound = {
    open,
    get muted() { return muted; },
    set muted(v) {
      muted = !!v;
      try { localStorage.setItem("ascii-muted", muted ? "1" : "0"); } catch {}
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.05);
    },
  };
})();

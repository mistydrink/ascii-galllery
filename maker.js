(() => {
  const SETS = {
    dense: " .'`^,:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
    classic: " .:-=+*xo%#&@",
    blocks: " .:░▒▓█",
    binary: " .01",
  };
  const EDGE = "-/|\\";

  const $ = (id) => document.getElementById(id);
  const stage = $("mk-stage"), canvas = $("mk-canvas"), file = $("mk-file"), drop = $("mk-drop");
  const playBtn = $("mk-play"), scrub = $("mk-scrub"), time = $("mk-time");
  const ctl = { density: $("mk-density"), set: $("mk-set"), color: $("mk-color"), contrast: $("mk-contrast"), edges: $("mk-edges"), glow: $("mk-glow"), smooth: $("mk-smooth") };
  const recBtn = $("mk-rec"), copyBtn = $("mk-copy"), save = $("mk-save");

  const video = document.createElement("video");
  video.muted = true; video.loop = true; video.playsInline = true; video.crossOrigin = "anonymous";
  const image = new Image();
  const sample = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  let source = null, aspect = 16 / 9, R = null, prev = null, raf = 0, active = false, url = null, rec = null, chunks = [];

  const fit = () => {
    const b = stage.getBoundingClientRect();
    if (!b.width) return;
    let w = b.width, h = w / aspect;
    if (h > b.height) { h = b.height; w = h * aspect; }
    canvas.style.width = `${Math.floor(w)}px`;
    canvas.style.height = `${Math.floor(h)}px`;
  };

  const ensure = () => {
    if (R) return;
    R = new ASCII.Renderer(canvas, { fontSize: +ctl.density.value, fixedFont: true, ramp: SETS[ctl.set.value], message: " ", bloom: ctl.glow.checked, keep: true });
  };

  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  const tint = (mode, r, g, b, l, out) => {
    if (mode === "source") { const m = (r + g + b) / 3, k = 1.25; out[0] = m + (r - m) * k; out[1] = m + (g - m) * k; out[2] = m + (b - m) * k; return; }
    if (mode === "mono") { out[0] = 0.94; out[1] = 0.92; out[2] = 0.9; return; }
    if (mode === "ice") { out[0] = 0.25 + 0.7 * l; out[1] = 0.55 + 0.42 * l; out[2] = 1; return; }
    if (mode === "ember") { out[0] = 1; out[1] = 0.15 + 0.75 * l * l; out[2] = 0.05 + 0.5 * l * l * l; return; }
    out[0] = 0.25 + 0.5 * l * l; out[1] = 1; out[2] = 0.45 + 0.4 * l * l;
  };

  const render = () => {
    if (!source || !R || !R.resize()) return;
    const { cols, rows } = R;
    if (sample.canvas.width !== cols || sample.canvas.height !== rows) { sample.canvas.width = cols; sample.canvas.height = rows; prev = null; }
    sample.drawImage(source, 0, 0, cols, rows);
    const px = sample.getImageData(0, 0, cols, rows).data, n = cols * rows;
    if (!prev || prev.length !== n) prev = new Float32Array(n).fill(-1);
    R.begin(1);
    const c = +ctl.contrast.value, mode = ctl.color.value, keep = ctl.smooth.checked ? 0.45 : 0;
    const lum = new Float32Array(n), col = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const r = px[i * 4] / 255, g = px[i * 4 + 1] / 255, b = px[i * 4 + 2] / 255;
      let l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      l = Math.min(1, Math.max(0, (l - 0.5) * c + 0.5));
      if (keep && prev[i] >= 0) l = prev[i] * keep + l * (1 - keep);
      prev[i] = l; lum[i] = l;
      tint(mode, r, g, b, l, col);
      const s = 0.3 + 0.7 * l;
      R.L[i] = l * 0.79;
      R.CR[i] = Math.min(1, col[0]) * s; R.CG[i] = Math.min(1, col[1]) * s; R.CB[i] = Math.min(1, col[2]) * s;
    }
    R.force.fill(-1);
    if (ctl.edges.checked) {
      const ei = [...EDGE].map((ch) => R.index.get(ch));
      for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
        const i = y * cols + x;
        const gx = lum[i - cols + 1] + 2 * lum[i + 1] + lum[i + cols + 1] - lum[i - cols - 1] - 2 * lum[i - 1] - lum[i + cols - 1];
        const gy = lum[i + cols - 1] + 2 * lum[i + cols] + lum[i + cols + 1] - lum[i - cols - 1] - 2 * lum[i - cols] - lum[i - cols + 1];
        if (Math.hypot(gx, gy) < 0.9) continue;
        const a = ((Math.atan2(gy, gx) * 180 / Math.PI + 90) % 180 + 180) % 180;
        R.force[i] = ei[a < 22.5 || a >= 157.5 ? 0 : a < 67.5 ? 3 : a < 112.5 ? 2 : 1];
        R.L[i] = Math.max(R.L[i], 0.35);
        R.CR[i] = Math.min(1, R.CR[i] * 1.25 + 0.06); R.CG[i] = Math.min(1, R.CG[i] * 1.25 + 0.06); R.CB[i] = Math.min(1, R.CB[i] * 1.25 + 0.06);
      }
    }
    R.end(0, { intro: false });
  };

  const loop = () => {
    if (!active) return;
    raf = requestAnimationFrame(loop);
    render();
    if (source === video && video.duration) {
      if (!scrub.matches(":active")) scrub.value = String(video.currentTime / video.duration * 1000);
      time.textContent = `${fmt(video.currentTime)} / ${fmt(video.duration)}`;
    }
  };

  const setPlaying = (on) => {
    playBtn.setAttribute("aria-label", on ? "Pause" : "Play");
    playBtn.innerHTML = on
      ? '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>'
      : '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z"/></svg>';
  };

  const load = (f) => {
    if (!f) return;
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(f);
    stage.classList.add("has");
    ensure();
    prev = null;
    if (f.type.startsWith("image/")) {
      video.pause();
      image.onload = () => { source = image; aspect = image.naturalWidth / image.naturalHeight; fit(); R.refit(); };
      image.src = url;
      document.body.classList.add("mk-still");
    } else {
      video.src = url;
      video.onloadedmetadata = () => { source = video; aspect = video.videoWidth / video.videoHeight; fit(); R.refit(); video.play().then(() => setPlaying(true)).catch(() => setPlaying(false)); };
      document.body.classList.remove("mk-still");
    }
  };

  file.addEventListener("change", () => load(file.files[0]));
  ["dragenter", "dragover"].forEach((e) => stage.addEventListener(e, (ev) => { ev.preventDefault(); stage.classList.add("over"); }));
  ["dragleave", "drop"].forEach((e) => stage.addEventListener(e, (ev) => { ev.preventDefault(); stage.classList.remove("over"); }));
  stage.addEventListener("drop", (ev) => load(ev.dataTransfer.files[0]));

  playBtn.addEventListener("click", () => {
    if (source !== video) return;
    if (video.paused) video.play().then(() => setPlaying(true)).catch(() => {});
    else { video.pause(); setPlaying(false); }
  });
  scrub.addEventListener("input", () => { if (source === video && video.duration) video.currentTime = +scrub.value / 1000 * video.duration; });

  ctl.density.addEventListener("input", () => { if (R) { R.opts.fontSize = +ctl.density.value; R.refit(); } });
  ctl.set.addEventListener("change", () => { if (R) R.setRamp(SETS[ctl.set.value]); });
  ctl.glow.addEventListener("change", () => { if (R) R.opts.bloom = ctl.glow.checked; });

  copyBtn.addEventListener("click", () => {
    if (!R) return;
    navigator.clipboard.writeText(R.text()).then(() => {
      copyBtn.textContent = "Copied";
      setTimeout(() => { copyBtn.textContent = "Copy text"; }, 1200);
    }).catch(() => {});
  });

  recBtn.addEventListener("click", () => {
    if (!R || !source) return;
    if (rec) { rec.stop(); return; }
    const type = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm", "video/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
    if (!type) return;
    chunks = [];
    rec = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 12e6 });
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: type.split(";")[0] });
      if (save.href) URL.revokeObjectURL(save.href);
      save.href = URL.createObjectURL(blob);
      save.download = `ascii.${type.includes("mp4") ? "mp4" : "webm"}`;
      save.hidden = false;
      rec = null;
      recBtn.textContent = "Record";
      recBtn.classList.remove("on");
    };
    rec.start();
    recBtn.textContent = "Stop";
    recBtn.classList.add("on");
    if (source === video) { video.currentTime = 0; video.play().then(() => setPlaying(true)).catch(() => {}); }
  });

  new ResizeObserver(() => { fit(); }).observe(stage);

  window.Maker = {
    start() { if (active) return; active = true; fit(); loop(); },
    stop() { active = false; cancelAnimationFrame(raf); if (source === video) { video.pause(); setPlaying(false); } if (rec) rec.stop(); },
  };
})();

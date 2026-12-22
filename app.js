const TAG = new URL(document.currentScript.src).search;
const REPO = "https://github.com/mistydrink/ascii-galllery";
const EDDIE = { name: "Edward Jones", url: "https://github.com/edwardjones7/ascii-art" };
const pieces = [
  { id: "frost", name: "Frost", year: "2026", credit: EDDIE },
  { id: "rose", name: "Rose", year: "2026", cursor: "tap", credit: EDDIE },
  { id: "blackhole", name: "Black Hole", year: "2026", cursor: "drag" },
  { id: "butterfly", name: "Butterfly", year: "2026", credit: EDDIE },
  { id: "trench", name: "No Man's Land", year: "2026", cursor: "tap" },
  { id: "cosmos", name: "Pale Blue Dot", year: "2026", cursor: "drag" },
  { id: "rain", name: "Ame", year: "2026" },
  { id: "beacon", name: "Beacon", year: "2026", cursor: "drag" },
  { id: "medusa", name: "Medusa", year: "2026" },
  { id: "nightwatch", name: "Nightwatch", year: "2026" },
  { id: "checkmate", name: "Checkmate", year: "2026", cursor: "drag" },
  { id: "koi", name: "Koi", year: "2026", cursor: "tap" },
  { id: "summit", name: "Summit", year: "2026", cursor: "drag" },
  { id: "hourglass", name: "Hourglass", year: "2026", cursor: "tap" },
];

const $ = (id) => document.getElementById(id);
const home = $("home"), list = $("gallery"), maker = $("maker"), viewer = $("viewer");
let art = $("viewer-art");
const title = $("viewer-name"), back = $("back"), credit = $("credit");
const sourceFile = $("source-file"), sourceCode = $("source-code"), sourceCopy = $("source-copy"), sourceLink = $("source-link");
const navGallery = $("nav-gallery"), navMaker = $("nav-maker");
const heroCanvas = $("hero-art"), header = $("top"), skip = $("skip"), stage = $("ring-stage");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
let opener = null, pushed = false, live = null, hero = null;
const cards = [];

pieces.forEach((p) => {
  const b = document.createElement("button");
  b.className = "card";
  b.type = "button";
  b.dataset.id = p.id;
  b.setAttribute("aria-label", p.name);
  const c = document.createElement("canvas");
  c.setAttribute("aria-hidden", "true");
  const name = document.createElement("span");
  name.className = "card-name";
  name.textContent = p.name;
  b.append(c, name);
  list.append(b);
  cards.push({ el: b, canvas: c, handle: null, due: 0, drawn: false, id: p.id });
});

const startHero = () => { if (hero) hero.pause(scrollY > innerHeight * 0.85); else hero = ASCII.mount(heroCanvas, "wordmark", { interactive: true, fps: 30, render: { fontSize: 9 } }); };
const stopHero = () => { hero?.pause(true); };

const N = pieces.length, STEP = 360 / N;
let ringSeen = false;
new IntersectionObserver((es) => { ringSeen = es[es.length - 1].isIntersecting; }).observe(stage);
let angle = 0, vel = 0, target = null, dragging = false, moved = 0, lastX = 0, spin = 0, radius = 0, ticked = 0, fed = 0, restarts = 0;

let threaded = "OffscreenCanvas" in window && "ImageBitmapRenderingContext" in window && (() => { try { return !!new OffscreenCanvas(1, 1).getContext("2d"); } catch { return false; } })();
let workers = [], sized = "", told = 0, turns = 0;

const cardSize = () => ({ w: cards[0].canvas.offsetWidth, h: cards[0].canvas.offsetHeight, dpr: Math.min(1.5, devicePixelRatio || 1) });
const files = pieces.map((p) => `art/${p.id}.js`);
const dropWorkers = () => {
  if (!threaded) return;
  threaded = false;
  workers.forEach((w) => w.terminate());
  workers = [];
  for (const c of cards) { const fresh = c.canvas.cloneNode(); c.canvas.replaceWith(fresh); c.canvas = fresh; c.screen = null; c.drawn = false; }
};
const showCard = ({ data }) => {
  if (data.type === "failed") { dropWorkers(); return; }
  const c = cards.find((x) => x.id === data.id), { image } = data;
  if (c.canvas.width !== image.width || c.canvas.height !== image.height) { c.canvas.width = image.width; c.canvas.height = image.height; }
  c.screen ||= c.canvas.getContext("bitmaprenderer");
  c.screen.transferFromImageBitmap(image);
  fed = performance.now();
};
const startWorkers = () => {
  const size = cardSize();
  if (!size.w) return;
  sized = JSON.stringify(size);
  const count = Math.max(1, Math.min(4, Math.floor((navigator.hardwareConcurrency || 4) / 2)));
  workers = Array.from({ length: count }, (_, i) => {
    const w = new Worker(`art-worker.js${TAG}`), mine = cards.filter((_, k) => k % count === i).map((c) => c.id);
    w.onerror = dropWorkers;
    w.onmessage = showCard;
    w.postMessage({ type: "init", still, files: mine.map((id) => `art/${id}.js`), cards: mine, ...size });
    return w;
  });
};
const restartWorkers = () => { workers.forEach((w) => w.terminate()); workers = []; startWorkers(); told = 0; };
let telling = false;
const tellWorkers = (on) => {
  const now = performance.now();
  if (on ? now - told < 90 : !telling) return;
  telling = on;
  told = on ? now : 0;
  const f = {};
  for (const c of cards) f[c.id] = c.f;
  workers.forEach((w) => w.postMessage({ type: "view", on, f }));
};
const stepCard = (c) => {
  c.due = 0;
  if (!c.handle) c.handle = ASCII.mount(c.canvas, c.id, { quality: 0.4, manual: true, render: { shared: true } });
  c.handle.step();
  c.drawn = true;
};

const layout = () => {
  if (workers.length) { const size = cardSize(), k = JSON.stringify(size); if (size.w && k !== sized) { sized = k; workers.forEach((w) => w.postMessage({ type: "size", ...size })); } }
  const w = list.offsetWidth;
  radius = w * (innerWidth < 700 ? 0.55 : 0.95) * Math.max(1, N / 8.5);
};

const ringLoop = () => {
  spin = requestAnimationFrame(ringLoop);
  const now = performance.now(), dt = Math.min(0.1, (now - ticked) / 1000), k = dt * 60;
  if (now - ticked > 1000 || !ringSeen) fed = now;
  ticked = now;
  if (!dragging) {
    if (target !== null) {
      const d = target - angle;
      angle += d * (1 - 0.88 ** k);
      if (Math.abs(d) < 0.05) { angle = target; target = null; }
    } else {
      vel *= 0.94 ** k;
      angle += vel * k + (still ? 0 : 7.2 * dt);
    }
  }
  let next = null, blank = null;
  cards.forEach((c, i) => {
    const a = ((i * STEP + angle) * Math.PI) / 180, f = Math.cos(a);
    const x = Math.sin(a) * radius, z = (f - 1) * radius;
    c.el.style.transform = `translate3d(${x}px, ${-z * 0.12}px, ${z}px)`;
    c.el.style.visibility = f > -0.35 ? "visible" : "hidden";
    c.el.style.opacity = String(0.25 + 0.75 * Math.max(0, (f + 1) / 2) ** 1.5);
    c.el.style.zIndex = String(Math.round((f + 1) * 100));
    c.el.tabIndex = f > 0.7 ? 0 : -1;
    c.f = f;
    if (!c.drawn && (!blank || f > blank.f)) blank = c;
    if (f > 0.25 && !(still && c.drawn)) { c.due += f * f; if (!next || c.due > next.due) next = c; }
  });
  if (threaded && !still && now - fed > 4000) { fed = now; if (restarts++ < 5) restartWorkers(); else dropWorkers(); }
  if (threaded) tellWorkers(ringSeen);
  else if (ringSeen) { const c = blank && (turns++ % 2 || blank.f > 0.25 || !next) ? blank : next; if (c) stepCard(c); }
};

const startRing = () => {
  if (threaded && !workers.length) startWorkers();
  layout();
  if (!spin) spin = requestAnimationFrame(ringLoop);
};
const stopRing = () => {
  cancelAnimationFrame(spin); spin = 0;
  if (threaded) tellWorkers(false);
};

const pauseHome = (on) => {
  if (on) { stopHero(); stopRing(); }
  else { startHero(); startRing(); }
};

const current = () => Math.round(-angle / STEP);
const snapTo = (k) => { target = -k * STEP; };
$("ring-prev").addEventListener("click", () => snapTo(current() - 1));
$("ring-next").addEventListener("click", () => snapTo(current() + 1));
stage.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") { e.preventDefault(); snapTo(current() - 1); }
  if (e.key === "ArrowRight") { e.preventDefault(); snapTo(current() + 1); }
});
const letGo = () => { dragging = false; };
stage.addEventListener("pointerdown", (e) => { if (e.button) return; dragging = true; moved = 0; lastX = e.clientX; target = null; vel = 0; stage.setPointerCapture(e.pointerId); });
stage.addEventListener("pointermove", (e) => {
  if (dragging && !e.buttons) letGo();
  if (!dragging) return;
  const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx);
  const d = dx * 0.22; angle += d; vel = d;
});
stage.addEventListener("pointerup", (e) => {
  if (!dragging) return;
  dragging = false;
  if (moved < 6) {
    const el = document.elementsFromPoint(e.clientX, e.clientY).find((x) => x.classList && x.classList.contains("card"));
    if (el) open(el.dataset.id);
  }
});
for (const n of ["pointercancel", "lostpointercapture"]) stage.addEventListener(n, letGo);
addEventListener("blur", letGo);
addEventListener("pointermove", (e) => { if (dragging && !e.buttons) letGo(); });
list.addEventListener("keydown", (e) => {
  const c = e.target.closest(".card");
  if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); open(c.dataset.id); }
});
list.addEventListener("focusin", (e) => { const c = e.target.closest(".card"); if (c && !dragging) snapTo(pieces.findIndex((p) => p.id === c.dataset.id)); });
addEventListener("resize", layout);

const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.15 });
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

const parallax = () => {
  const y = scrollY, h = innerHeight;
  header.classList.toggle("solid", !home.hidden && y > h * 0.7);
  if (home.hidden || !viewer.hidden) return;
  hero?.pause(y > h * 0.85);
  if (!still && y < h * 1.2) {
    heroCanvas.style.transform = `translate3d(0, ${y * 0.35}px, 0)`;
    heroCanvas.style.opacity = String(Math.max(0, 1 - y / (h * 0.9)));
  }
};
addEventListener("scroll", () => requestAnimationFrame(parallax), { passive: true });

let opening = 0, retries = 0, used = false, stageWorker = null, board = null, playing = null;
let staged = threaded && "transferControlToOffscreen" in HTMLCanvasElement.prototype;
const swapArt = () => { const fresh = art.cloneNode(); art.replaceWith(fresh); art = fresh; used = false; board = null; listen(); };
const artSize = () => ({ w: art.clientWidth, h: art.clientHeight, dpr: devicePixelRatio || 1 });
const send = (m) => stageWorker?.postMessage(m);
const again = () => { const id = playing?.id; stopStage(); swapArt(); if (id && !viewer.hidden && retries++ < 3) play(id); };
const dropStage = () => { if (!staged) return; staged = false; stageWorker?.terminate(); stageWorker = null; again(); };

const stopStage = () => { if (!playing) return; send({ type: "stop" }); playing.sfx?.close(); playing = null; };
const heard = ({ data: m }) => {
  if (m.type === "failed") { dropStage(); return; }
  if (m.type === "lost") { again(); return; }
  if (!playing || m.key !== playing.key) return;
  if (m.type === "ready") { playing.sfx = ASCII.sound.open(m.volume); playing.wheel = m.wheel; return; }
  playing.ends = m.ends;
  if (!playing.sfx) return;
  for (const n in m.loops) playing.sfx.loop(n, m.loops[n]);
  for (const o of m.hits) playing.sfx.hit(o);
};
const readyStage = () => {
  if (!staged) return;
  if (!stageWorker) {
    stageWorker = new Worker(`art-worker.js${TAG}`);
    stageWorker.onerror = dropStage;
    stageWorker.onmessage = heard;
    send({ type: "init", still, files, dpr: devicePixelRatio || 1 });
  }
};
const playStaged = (id) => {
  readyStage();
  if (!board) { board = art.transferControlToOffscreen(); stageWorker.postMessage({ type: "board", canvas: board }, [board]); }
  playing = { id, key: ++opening, sfx: null, wheel: false, ends: null };
  send({ type: "play", id, key: playing.key, ...artSize() });
  return { stop: stopStage, pause(on) { send({ type: "pause", on }); } };
};

let grip = null, spot = null;
const place = (e) => {
  const b = art.getBoundingClientRect();
  if (b.width) spot = { x: (e.clientX - b.left - b.width / 2) / (b.width / 2), y: (e.clientY - b.top - b.height / 2) / (b.height / 2), on: true };
};
const listen = () => {
  art.addEventListener("pointerdown", (e) => { if (!playing) return; grip = { x: e.clientX, y: e.clientY, far: 0 }; art.setPointerCapture(e.pointerId); place(e); send({ type: "pointer", pointer: spot }); spot = null; send({ type: "drag", down: true, dx: 0, dy: 0 }); });
  art.addEventListener("pointermove", (e) => { if (!playing || !grip) return; const dx = e.clientX - grip.x, dy = e.clientY - grip.y; grip.x = e.clientX; grip.y = e.clientY; grip.far += Math.abs(dx) + Math.abs(dy); send({ type: "drag", down: true, dx, dy }); });
  const up = () => { if (!grip) return; send({ type: "drag", down: false, dx: 0, dy: 0 }); if (grip.far < 6) send({ type: "click" }); grip = null; };
  art.addEventListener("pointerup", up);
  art.addEventListener("pointercancel", up);
  art.addEventListener("wheel", (e) => {
    if (!playing?.wheel) return;
    const dy = e.deltaY * (e.deltaMode === 1 ? 32 : 1), [start, end] = playing.ends || [false, false];
    if ((dy > 0 && end) || (dy < 0 && start)) return;
    e.preventDefault();
    send({ type: "wheel", dy });
  }, { passive: false });
  new ResizeObserver(() => { if (playing) send({ type: "size", ...artSize() }); }).observe(art);
  new IntersectionObserver((es) => { if (playing) send({ type: "pause", on: !es[es.length - 1].isIntersecting }); }).observe(art);
};
addEventListener("pointermove", (e) => { if (playing) { if (!spot) requestAnimationFrame(() => { if (spot) send({ type: "pointer", pointer: spot }); spot = null; }); place(e); } });
listen();

const play = (id) => {
  live?.stop();
  if (staged) { live = playStaged(id); return; }
  if (used && art.getContext("webgl2")?.isContextLost()) swapArt();
  used = true;
  live = ASCII.mount(art, id, { interactive: true, quality: 1, fps: 30, sound: true, onlost: () => { if (retries++ < 3) { swapArt(); play(id); } } });
};
const open = (id, push = true) => {
  const p = pieces.find((x) => x.id === id);
  if (!p) return;
  opener = list.querySelector(`[data-id="${id}"]`);
  title.textContent = p.name;
  art.setAttribute("aria-label", p.name);
  art.className = `viewer-art${p.cursor ? ` ${p.cursor}` : ""}`;
  credit.replaceChildren();
  credit.hidden = !p.credit;
  if (p.credit) {
    const a = document.createElement("a");
    a.href = p.credit.url; a.target = "_blank"; a.rel = "noopener"; a.textContent = p.credit.name;
    credit.append("Based on work by ", a);
  }
  const path = `art/${p.id}.js`;
  sourceFile.textContent = path;
  sourceLink.href = `${REPO}/blob/main/${path}`;
  sourceCode.textContent = `ASCII.register("${p.id}", ${ASCII.pieces[p.id].toString()});\n`;
  viewer.hidden = false;
  viewer.scrollTop = 0;
  for (const el of [home, maker, header, skip]) el.inert = true;
  document.body.style.overflow = "hidden";
  pauseHome(true);
  live?.stop();
  live = null;
  retries = 0;
  const ticket = ++opening;
  requestAnimationFrame(() => setTimeout(() => { if (ticket === opening && !viewer.hidden) play(p.id); }, 0));
  back.focus();
  pushed = push;
  if (push) history.pushState({ id }, "", `#${id}`);
};

const close = (pop = false) => {
  if (viewer.hidden) return;
  opening++;
  live?.stop();
  live = null;
  viewer.hidden = true;
  for (const el of [home, maker, header, skip]) el.inert = false;
  document.body.style.overflow = "";
  if (maker.hidden) pauseHome(false);
  if (opener) opener.focus({ preventScroll: true });
  if (pop || !location.hash) return;
  if (pushed) history.back();
  else history.replaceState(null, "", location.pathname + location.search);
};

back.addEventListener("click", () => close());
addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

const soundBtn = $("sound");
const showSound = () => { soundBtn.setAttribute("aria-pressed", String(!ASCII.sound.muted)); };
soundBtn.addEventListener("click", () => { ASCII.sound.muted = !ASCII.sound.muted; showSound(); });
showSound();

sourceCopy.addEventListener("click", () => {
  navigator.clipboard.writeText(sourceCode.textContent).then(() => {
    sourceCopy.textContent = "Copied";
    setTimeout(() => { sourceCopy.textContent = "Copy"; }, 1200);
  }).catch(() => {});
});

const showMaker = (on) => {
  maker.hidden = !on;
  home.hidden = on;
  navMaker.classList.toggle("nav-on", on);
  navGallery.classList.toggle("nav-on", !on);
  if (on) { navMaker.setAttribute("aria-current", "page"); navGallery.removeAttribute("aria-current"); }
  else { navGallery.setAttribute("aria-current", "page"); navMaker.removeAttribute("aria-current"); }
  if (on) { pauseHome(true); Maker.start(); scrollTo(0, 0); }
  else { Maker.stop(); if (viewer.hidden) pauseHome(false); }
  header.classList.toggle("solid", on || scrollY > innerHeight * 0.7);
};

const route = () => {
  const id = location.hash.slice(1);
  if (id === "maker") { close(true); showMaker(true); return; }
  showMaker(false);
  if (id && pieces.some((p) => p.id === id)) open(id, false);
  else close(true);
};

addEventListener("popstate", route);
addEventListener("hashchange", route);

(document.fonts?.ready || Promise.resolve()).then(route);
setTimeout(readyStage, 1500);

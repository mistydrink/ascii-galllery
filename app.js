const REPO = "https://github.com/mistydrink/ascii-galllery";
const EDDIE = { name: "Edward Jones", url: "https://github.com/edwardjones7/ascii-art" };
const pieces = [
  { id: "frost", name: "Frost", year: "2026", credit: EDDIE },
  { id: "rose", name: "Rose", year: "2026", cursor: "tap", credit: EDDIE },
  { id: "blackhole", name: "Black Hole", year: "2026", cursor: "drag" },
];

const $ = (id) => document.getElementById(id);
const home = $("home"), list = $("gallery"), maker = $("maker"), viewer = $("viewer");
const art = $("viewer-art"), title = $("viewer-name"), back = $("back"), credit = $("credit");
const sourceFile = $("source-file"), sourceCode = $("source-code"), sourceCopy = $("source-copy"), sourceLink = $("source-link");
const navGallery = $("nav-gallery"), navMaker = $("nav-maker");
const heroCanvas = $("hero-art"), preview = $("preview"), previewArt = $("preview-art"), header = $("top"), skip = $("skip");
const touch = matchMedia("(hover: none)").matches;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
let opener = null, pushed = false, live = null, hero = null, prev = null, prevId = null;
const thumbs = new Map();

pieces.forEach((p, i) => {
  const li = document.createElement("li");
  li.className = "reveal";
  li.style.setProperty("--i", i);
  const b = document.createElement("button");
  b.className = "work";
  b.type = "button";
  b.dataset.id = p.id;
  const no = document.createElement("span");
  no.className = "work-no";
  no.textContent = String(i + 1).padStart(2, "0");
  const name = document.createElement("span");
  name.className = "work-name";
  name.textContent = p.name;
  const year = document.createElement("span");
  year.className = "work-year";
  year.textContent = p.year;
  b.append(no, name, year);
  if (touch) {
    const th = document.createElement("span");
    th.className = "work-thumb";
    const c = document.createElement("canvas");
    c.setAttribute("aria-hidden", "true");
    th.append(c);
    b.append(th);
    thumbs.set(p.id, { canvas: c, handle: null });
  }
  li.append(b);
  list.append(li);
});

const startHero = () => { if (!hero) hero = ASCII.mount(heroCanvas, "wordmark", { interactive: true, fps: 30, render: { fontSize: 9 } }); };
const stopHero = () => { hero?.stop(); hero = null; };

const startThumbs = () => { for (const [id, t] of thumbs) if (!t.handle) t.handle = ASCII.mount(t.canvas, id, { quality: 0.4, fps: 20 }); };
const stopThumbs = () => { for (const t of thumbs.values()) { t.handle?.stop(); t.handle = null; } };

const pauseHome = (on) => {
  if (on) { stopHero(); stopThumbs(); hidePreview(); }
  else { startHero(); startThumbs(); }
};

let mx = innerWidth / 2, my = innerHeight / 2, px = mx, py = my, follow = 0;
const moveLoop = () => {
  px += (mx - px) * 0.14; py += (my - py) * 0.14;
  const w = preview.offsetWidth, h = preview.offsetHeight;
  preview.style.transform = `translate3d(${px - w / 2}px, ${py - h / 2}px, 0)`;
  follow = preview.classList.contains("on") ? requestAnimationFrame(moveLoop) : 0;
};
const showPreview = (id) => {
  if (touch) return;
  if (prevId !== id) { prev?.stop(); prev = ASCII.mount(previewArt, id, { quality: 0.45, fps: 24 }); prevId = id; }
  if (!preview.classList.contains("on")) { px = mx; py = my; }
  preview.classList.add("on");
  if (!follow) follow = requestAnimationFrame(moveLoop);
};
function hidePreview() {
  preview.classList.remove("on");
  prev?.stop(); prev = null; prevId = null;
}

addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; });
list.addEventListener("pointerover", (e) => { const b = e.target.closest(".work"); if (b) showPreview(b.dataset.id); });
list.addEventListener("pointerleave", hidePreview);

const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.15 });
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

const parallax = () => {
  const y = scrollY, h = innerHeight;
  header.classList.toggle("solid", !home.hidden && y > h * 0.7);
  if (!still && y < h * 1.2) {
    heroCanvas.style.transform = `translate3d(0, ${y * 0.35}px, 0)`;
    heroCanvas.style.opacity = String(Math.max(0, 1 - y / (h * 0.9)));
  }
};
addEventListener("scroll", () => requestAnimationFrame(parallax), { passive: true });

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
  live = ASCII.mount(art, p.id, { interactive: true, quality: 1, fps: 30 });
  back.focus();
  pushed = push;
  if (push) history.pushState({ id }, "", `#${id}`);
};

const close = (pop = false) => {
  if (viewer.hidden) return;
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

list.addEventListener("click", (e) => { const b = e.target.closest(".work"); if (b) open(b.dataset.id); });
back.addEventListener("click", () => close());
addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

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

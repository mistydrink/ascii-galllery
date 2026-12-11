const REPO = "https://github.com/mistydrink/ascii-galllery";
const EDDIE = { name: "Edward Jones", url: "https://github.com/edwardjones7/ascii-art" };
const pieces = [
  { id: "frost", name: "Frost", credit: EDDIE },
  { id: "rose", name: "Rose", cursor: "tap", credit: EDDIE },
  { id: "blackhole", name: "Black Hole", cursor: "drag" },
];

const gallery = document.getElementById("gallery");
const viewer = document.getElementById("viewer");
const art = document.getElementById("viewer-art");
const title = document.getElementById("viewer-name");
const back = document.getElementById("back");
const credit = document.getElementById("credit");
const sourceFile = document.getElementById("source-file");
const sourceCode = document.getElementById("source-code");
const sourceCopy = document.getElementById("source-copy");
const sourceLink = document.getElementById("source-link");
const maker = document.getElementById("maker");
const navGallery = document.getElementById("nav-gallery");
const navMaker = document.getElementById("nav-maker");
const tiles = new Map();
let opener = null;
let pushed = false;
let live = null;

const mountTile = (p, canvas) => ASCII.mount(canvas, p.id, { quality: 0.45, fps: 20 });

for (const p of pieces) {
  const tile = document.createElement("button");
  tile.className = "tile";
  tile.type = "button";
  tile.dataset.id = p.id;
  tile.setAttribute("aria-label", p.name);
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const chip = document.createElement("span");
  chip.className = "chip";
  chip.textContent = p.name;
  tile.append(canvas, chip);
  gallery.append(tile);
  tiles.set(p.id, { canvas, handle: mountTile(p, canvas) });
}

const pauseTiles = (on) => {
  for (const p of pieces) {
    const t = tiles.get(p.id);
    if (on) { t.handle?.stop(); t.handle = null; }
    else if (!t.handle) t.handle = mountTile(p, t.canvas);
  }
};

const open = (id, push = true) => {
  const p = pieces.find((x) => x.id === id);
  if (!p) return;
  opener = gallery.querySelector(`[data-id="${id}"]`);
  title.textContent = p.name;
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
  viewer.scrollTop = 0;
  viewer.hidden = false;
  document.body.style.overflow = "hidden";
  pauseTiles(true);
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
  document.body.style.overflow = "";
  pauseTiles(false);
  if (opener) opener.focus();
  if (pop || !location.hash) return;
  if (pushed) history.back();
  else history.replaceState(null, "", location.pathname + location.search);
};

gallery.addEventListener("click", (e) => {
  const tile = e.target.closest(".tile");
  if (tile) open(tile.dataset.id);
});

back.addEventListener("click", () => close());

sourceCopy.addEventListener("click", () => {
  navigator.clipboard.writeText(sourceCode.textContent).then(() => {
    sourceCopy.textContent = "Copied";
    setTimeout(() => { sourceCopy.textContent = "Copy"; }, 1200);
  }).catch(() => {});
});

addEventListener("keydown", (e) => {
  if (e.key === "Escape") close();
});

const showMaker = (on) => {
  maker.hidden = !on;
  gallery.hidden = on;
  navMaker.classList.toggle("nav-on", on);
  navGallery.classList.toggle("nav-on", !on);
  if (on) navMaker.setAttribute("aria-current", "page"); else navMaker.removeAttribute("aria-current");
  if (!on) navGallery.setAttribute("aria-current", "page"); else navGallery.removeAttribute("aria-current");
  if (on) { pauseTiles(true); Maker.start(); }
  else { Maker.stop(); if (viewer.hidden) pauseTiles(false); }
};

const route = (pop) => {
  const id = location.hash.slice(1);
  if (id === "maker") { close(true); showMaker(true); return; }
  showMaker(false);
  if (id && pieces.some((p) => p.id === id)) open(id, false);
  else close(true);
};

addEventListener("popstate", () => route(true));
addEventListener("hashchange", () => route(true));

route();

const pieces = [
  { id: "frost", name: "Frost" },
  { id: "rose", name: "Rose", cursor: "tap" },
  { id: "blackhole", name: "Black Hole", cursor: "drag" },
];

const gallery = document.getElementById("gallery");
const viewer = document.getElementById("viewer");
const art = document.getElementById("viewer-art");
const title = document.getElementById("viewer-name");
const back = document.getElementById("back");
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

addEventListener("keydown", (e) => {
  if (e.key === "Escape") close();
});

addEventListener("popstate", () => {
  const id = location.hash.slice(1);
  if (id) open(id, false);
  else close(true);
});

if (location.hash) open(location.hash.slice(1), false);

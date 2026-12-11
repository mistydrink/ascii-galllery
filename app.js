const pieces = [
  { id: "frost", name: "Frost" },
  { id: "rose", name: "Rose" },
  { id: "blackhole", name: "Black Hole" },
];

const gallery = document.getElementById("gallery");
const viewer = document.getElementById("viewer");
const art = document.getElementById("viewer-art");
const title = document.getElementById("viewer-name");
const back = document.getElementById("back");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
let opener = null;
let pushed = false;

for (const p of pieces) {
  const tile = document.createElement("button");
  tile.className = "tile";
  tile.type = "button";
  tile.dataset.id = p.id;
  tile.setAttribute("aria-label", p.name);
  const media = document.createElement(still ? "img" : "video");
  if (still) {
    media.src = `renders/${p.id}.jpg`;
    media.alt = "";
  } else {
    Object.assign(media, { src: `renders/${p.id}.mp4`, poster: `renders/${p.id}.jpg`, muted: true, loop: true, playsInline: true, autoplay: true, preload: "metadata" });
  }
  const chip = document.createElement("span");
  chip.className = "chip";
  chip.textContent = p.name;
  tile.append(media, chip);
  gallery.append(tile);
}

const open = (id, push = true) => {
  const p = pieces.find((x) => x.id === id);
  if (!p) return;
  opener = gallery.querySelector(`[data-id="${id}"]`);
  title.textContent = p.name;
  art.poster = `renders/${p.id}.jpg`;
  art.src = `renders/${p.id}.mp4`;
  viewer.hidden = false;
  document.body.style.overflow = "hidden";
  if (!still) art.play().catch(() => {});
  back.focus();
  pushed = push;
  if (push) history.pushState({ id }, "", `#${id}`);
};

const close = (pop = false) => {
  if (viewer.hidden) return;
  art.pause();
  art.removeAttribute("src");
  art.load();
  viewer.hidden = true;
  document.body.style.overflow = "";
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

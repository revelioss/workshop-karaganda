import { createGame } from "./game.js";
import { CREDITS } from "./story.js";

const canvas = document.getElementById("view");
const game = createGame(canvas);
const params = new URLSearchParams(location.search);
game.setDebug(params.has("boxes"));
if (params.has("debug")) window.__sergey = game;

const els = {
  hud: document.getElementById("hud"),
  hearts: document.getElementById("hearts"),
  levelName: document.getElementById("level-name"),
  dj: document.getElementById("dj-badge"),
  score: document.getElementById("score"),
  usb: document.getElementById("usb-stat"),
  code: document.getElementById("code-stat"),
  mute: document.getElementById("btn-mute"),
  bossbar: document.getElementById("bossbar"),
  bossFill: document.getElementById("boss-fill"),
  toast: document.getElementById("toast"),
  banner: document.getElementById("banner"),
  bannerKicker: document.getElementById("banner-kicker"),
  bannerTitle: document.getElementById("banner-title"),
  title: document.getElementById("title"),
  dialog: document.getElementById("dialog"),
  who: document.getElementById("dlg-who"),
  text: document.getElementById("dlg-text"),
  portrait: document.getElementById("portrait"),
  pause: document.getElementById("pause"),
  over: document.getElementById("over"),
  credits: document.getElementById("credits"),
  touch: document.getElementById("touch"),
};

const creditList = document.getElementById("credit-list");
for (const [name, role] of CREDITS) {
  const li = document.createElement("li");
  const b = document.createElement("b");
  b.textContent = name;
  const span = document.createElement("span");
  span.textContent = role;
  li.append(b, span);
  creditList.append(li);
}

function heart(on) {
  const c = on ? "#ff5b6e" : "rgba(255,255,255,.28)";
  return (
    '<svg viewBox="0 0 20 18" width="22" height="20" aria-hidden="true"><path fill="' +
    c +
    '" d="M10 17s-6.5-4.2-8.2-8.2C.6 6.2 1.2 3 4 2.2 6.2 1.6 8 2.8 10 5.2 12 2.8 13.8 1.6 16 2.2c2.8.8 3.4 4 2.2 6.6C16.5 12.8 10 17 10 17z"/></svg>'
  );
}

function formatScore(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

const held = new Set();
const edges = new Set();
const GAME_KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "KeyA",
  "KeyD",
  "KeyW",
  "Space",
  "KeyX",
  "KeyJ",
  "KeyP",
  "Escape",
  "Enter",
]);

window.addEventListener("keydown", (e) => {
  if (GAME_KEYS.has(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (!held.has(e.code)) edges.add(e.code);
  held.add(e.code);
  game.bootAudio();
});
window.addEventListener("keyup", (e) => {
  held.delete(e.code);
});
window.addEventListener("blur", () => {
  held.clear();
});

const pads = new Map();
const touch = { left: false, right: false, jumpHeld: false, jumpEdge: false, shoot: false };

function syncTouch() {
  const acts = new Set(pads.values());
  touch.left = acts.has("left");
  touch.right = acts.has("right");
  const jump = acts.has("jump");
  if (jump && !touch.jumpHeld) touch.jumpEdge = true;
  touch.jumpHeld = jump;
  touch.shoot = acts.has("shoot");
}

for (const button of document.querySelectorAll("#touch button")) {
  button.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    pads.set(e.pointerId, button.dataset.act);
    syncTouch();
    game.bootAudio();
  });
  const end = (e) => {
    pads.delete(e.pointerId);
    syncTouch();
  };
  button.addEventListener("pointerup", end);
  button.addEventListener("pointercancel", end);
}

document.getElementById("btn-start").addEventListener("click", () => {
  game.bootAudio();
  game.startGame();
});
document.getElementById("dlg-next").addEventListener("click", () => game.confirm());
document.getElementById("bubble").addEventListener("pointerdown", () => game.confirm());
document.getElementById("btn-resume").addEventListener("click", () => game.pause());
document.getElementById("btn-pause").addEventListener("click", () => game.pause());
document.getElementById("btn-pause-retry").addEventListener("click", () => {
  game.retry();
});
document.getElementById("btn-pause-menu").addEventListener("click", () => game.menu());
document.getElementById("btn-retry").addEventListener("click", () => game.retry());
document.getElementById("btn-menu").addEventListener("click", () => game.menu());
document.getElementById("btn-again").addEventListener("click", () => {
  game.bootAudio();
  game.startGame();
});
document.getElementById("btn-mute").addEventListener("click", () => game.toggleMute());

let lastLayout = "";
function touchWanted() {
  return window.matchMedia("(pointer: coarse)").matches || window.matchMedia("(max-width: 860px)").matches;
}

function relayout() {
  const showTouch = touchWanted() && game.mode === "play";
  const key = window.innerWidth + "x" + window.innerHeight + ":" + (showTouch ? 1 : 0);
  els.touch.hidden = !showTouch;
  if (key === lastLayout) return;
  lastLayout = key;
  game.layout(window.innerWidth, window.innerHeight, showTouch ? 120 : 0);
}

window.addEventListener("resize", relayout);

let dialogKey = "";
let heartKey = "";
const pctx = els.portrait.getContext("2d");

function paintUI() {
  const ui = game.readUI();
  const playing = ui.mode === "play";
  els.hud.hidden = !playing;
  els.title.hidden = ui.mode !== "title";
  els.dialog.hidden = ui.mode !== "dialog";
  els.pause.hidden = ui.mode !== "pause";
  els.over.hidden = ui.mode !== "over";
  els.credits.hidden = ui.mode !== "credits";
  els.toast.hidden = !ui.toast;
  els.toast.textContent = ui.toast || "";
  els.banner.hidden = !ui.banner;
  if (ui.banner) {
    els.bannerKicker.textContent = ui.banner.kicker;
    els.bannerTitle.textContent = ui.banner.title;
  }
  if (playing) {
    const hk = ui.hearts + "/" + ui.maxHearts;
    if (hk !== heartKey) {
      heartKey = hk;
      let html = "";
      for (let i = 0; i < ui.maxHearts; i++) html += heart(i < ui.hearts);
      els.hearts.innerHTML = html;
    }
    els.levelName.textContent = ui.levelName;
    els.dj.hidden = !ui.doubleJump;
    els.score.textContent = "Очки " + formatScore(ui.score);
    els.usb.textContent = "Флешки ×" + ui.usb;
    els.code.textContent = "Код ×" + ui.code;
    els.mute.textContent = ui.muted ? "Тихо" : "Звук";
    els.bossbar.hidden = !ui.boss;
    if (ui.boss) els.bossFill.style.width = Math.max(0, (ui.boss.hp / ui.boss.max) * 100) + "%";
  }
  if (ui.dialog) {
    const key = ui.dialog.i + ui.dialog.text;
    if (key !== dialogKey) {
      dialogKey = key;
      els.who.textContent = ui.dialog.name;
      els.text.textContent = ui.dialog.text;
    }
    game.paintPortrait(pctx);
  } else dialogKey = "";
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  relayout();
  const playing = game.mode === "play";
  const jumpEdge =
    edges.has("Space") || edges.has("ArrowUp") || edges.has("KeyW") || touch.jumpEdge;
  game.setInput({
    left: held.has("ArrowLeft") || held.has("KeyA") || touch.left,
    right: held.has("ArrowRight") || held.has("KeyD") || touch.right,
    jumpEdge: playing && jumpEdge,
    jumpHeld: held.has("Space") || held.has("ArrowUp") || held.has("KeyW") || touch.jumpHeld,
    shootHeld: held.has("KeyX") || held.has("KeyJ") || touch.shoot,
    pauseEdge: edges.has("Escape") || edges.has("KeyP"),
    confirmEdge: !playing && (edges.has("Space") || edges.has("Enter") || edges.has("KeyX")),
  });
  edges.clear();
  touch.jumpEdge = false;
  game.frame(dt);
  paintUI();
  requestAnimationFrame(loop);
}

relayout();
paintUI();
requestAnimationFrame(loop);

import { sfx } from "./audio.js";
import { createBossLevel, createLevels } from "./levels.js";
import {
  drawBoss,
  drawBrace,
  drawBug,
  drawCheckpoint,
  drawCode,
  drawCoffee,
  drawExit,
  drawGlitch,
  drawPortrait,
  drawSergey,
  drawSpam,
  drawTerminal,
  drawUsb,
  drawVirus,
  sergeyFrame,
} from "./sprites.js";
import { AFTER1, AFTER2, BEFORE_BOSS, ENDING, INTRO, NAMES } from "./story.js";

const STEP = 1 / 60;
const GRAV = 1350;
const JUMP_V = -510;
const SPEED = 180;
const ACCEL = 1700;
const AIR_ACCEL = 1100;
const FRICTION = 1600;
const AIR_FR = 280;
const MAX_FALL = 640;
const SPEC = {
  bug: { w: 18, h: 14, speed: 48, score: 100 },
  glitch: { w: 16, h: 22, speed: 0, score: 150 },
  spam: { w: 26, h: 16, speed: 64, score: 120 },
  virus: { w: 20, h: 20, speed: 76, score: 220 },
};

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function createGame(canvas) {
  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let debug = false;
  let viewW = 480;
  let viewH = 270;
  let touchReserve = 0;
  let mode = "title";
  let clock = 0;
  let acc = 0;
  let confirmLock = 0;
  let muted = false;
  try {
    muted = localStorage.getItem("sergey-game-mute") === "1";
  } catch (err) {
    muted = false;
  }
  sfx.setMuted(muted);
  let audioOn = false;

  let level = null;
  let levelIndex = 0;
  let player = null;
  let boss = null;
  let cam = { x: 0, y: 0 };
  let snapCam = true;
  let shots = [];
  let orbs = [];
  let waves = [];
  let particles = [];
  let popups = [];
  let hearts = 4;
  let maxHearts = 5;
  let score = 0;
  let scoreMark = 0;
  let usb = 0;
  let code = 0;
  let doubleJump = false;
  let activeCp = 0;
  let invuln = 0;
  let introT = 0;
  let announce = null;
  let toastText = "";
  let toastT = 0;
  let shake = 0;
  let hurtFlash = 0;
  let locked = false;
  let exitLock = false;
  let dialog = null;
  let dialogI = 0;
  let afterDialog = null;
  let input = {
    left: false,
    right: false,
    jumpEdge: false,
    jumpHeld: false,
    shootHeld: false,
    pauseEdge: false,
    confirmEdge: false,
  };

  function toast(text) {
    toastText = text;
    toastT = 3.4;
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random());
      particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 30,
        life: 0.35 + Math.random() * 0.35,
        max: 0.7,
        color,
        s: 2,
      });
    }
    if (particles.length > 120) particles.splice(0, particles.length - 120);
  }

  function popup(x, y, text) {
    popups.push({ x, y, text, life: 0.7 });
  }

  function playerBox() {
    return { x: player.x - player.w / 2, y: player.y - player.h, w: player.w, h: player.h };
  }

  function enemyBox(e) {
    const s = SPEC[e.type];
    return { x: e.x - s.w / 2, y: e.y - s.h / 2, w: s.w, h: s.h };
  }

  function spawnPlayer(x, y) {
    player = {
      x,
      y,
      w: 12,
      h: 26,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: false,
      jumps: 0,
      coyote: 0,
      jumpBuf: 0,
      cut: false,
      shootCd: 0,
      ride: null,
    };
  }

  function bootAudio() {
    sfx.unlock();
    if (!audioOn) {
      audioOn = true;
      const theme = level ? (level.boss ? "boss" : level.theme) : "title";
      sfx.music(mode === "title" || mode === "credits" ? (mode === "credits" ? "peace" : "title") : theme);
    }
  }

  function toggleMute() {
    muted = !muted;
    sfx.setMuted(muted);
    try {
      localStorage.setItem("sergey-game-mute", muted ? "1" : "0");
    } catch (err) {
      /* private mode */
    }
    sfx.ui();
    if (!muted && audioOn) {
      const theme =
        mode === "credits" ? "peace" : mode === "title" || !level ? "title" : level.boss ? "boss" : level.theme;
      sfx.music(theme);
    }
  }

  function showDialog(lines, then) {
    dialog = lines;
    dialogI = 0;
    afterDialog = then;
    mode = "dialog";
  }

  function nextDialog() {
    if (!dialog) return;
    dialogI += 1;
    sfx.ui();
    if (dialogI >= dialog.length) {
      const then = afterDialog;
      dialog = null;
      afterDialog = null;
      if (then) then();
    }
  }

  function beginLevel(index) {
    levelIndex = index;
    level = index >= 3 ? createBossLevel() : createLevels()[index];
    level.checkpoints.forEach((c, i) => {
      c.got = i === 0;
    });
    level.items.forEach((it) => {
      it.taken = false;
    });
    level.enemies.forEach((e) => {
      e.alive = true;
      e.homeX = e.x;
      e.homeY = e.y;
      e.maxHp = e.hp;
    });
    level.platforms.forEach((p) => {
      p._dx = 0;
    });
    activeCp = 0;
    spawnPlayer(level.player.x, level.player.y);
    if (index > 0) hearts = maxHearts;
    shots = [];
    orbs = [];
    waves = [];
    particles = [];
    popups = [];
    boss = null;
    locked = false;
    exitLock = false;
    invuln = 0.6;
    introT = 1.15;
    announce = null;
    snapCam = true;
    if (level.boss) setupBoss();
    mode = "play";
    sfx.music(level.boss ? "boss" : level.theme);
    if (index === 0) toast("Пробел — прыжок. X или J — стрелять скобками { }");
    if (index === 1) toast("В серверной ищите модуль двойного прыжка.");
  }

  function setupBoss() {
    boss = {
      x: 720,
      y: 236,
      w: 64,
      h: 108,
      hp: 36,
      max: 36,
      phase: 1,
      state: "idle",
      stateT: 0.9,
      vx: 0,
      vy: 0,
      flash: 0,
      low: true,
      aimX: 120,
      dead: false,
    };
    scoreMark = score;
    hearts = maxHearts;
  }

  function startGame() {
    if (mode !== "title" && mode !== "credits") return;
    score = 0;
    usb = 0;
    code = 0;
    hearts = 4;
    maxHearts = 5;
    doubleJump = false;
    level = null;
    boss = null;
    showDialog(INTRO, () => beginLevel(0));
  }

  function respawn() {
    const cp = level.checkpoints[activeCp];
    spawnPlayer(cp.x, cp.y);
    player.facing = 1;
    invuln = 1.45;
    for (const e of level.enemies) {
      if (!e.alive) continue;
      e.x = e.homeX;
      e.y = e.homeY;
    }
    shots = [];
    orbs = [];
    waves = [];
    snapCam = true;
  }

  function retry() {
    if (!level) {
      mode = "title";
      return;
    }
    if (level.boss) {
      score = scoreMark;
      beginLevel(3);
      return;
    }
    hearts = maxHearts;
    respawn();
    mode = "play";
    locked = false;
  }

  function menu() {
    mode = "title";
    level = null;
    boss = null;
    dialog = null;
    sfx.music("title");
  }

  function confirm() {
    if (confirmLock > 0) return;
    confirmLock = 0.18;
    if (mode === "title" || mode === "credits") startGame();
    else if (mode === "dialog") nextDialog();
    else if (mode === "pause") mode = "play";
    else if (mode === "over") retry();
    else if (mode === "play" && introT > 0) introT = 0;
  }

  function pause() {
    if (mode === "play" && introT <= 0) mode = "pause";
    else if (mode === "pause") mode = "play";
  }

  function hurt(fromX) {
    if (invuln > 0 || locked || mode !== "play" || introT > 0) return;
    hearts -= 1;
    invuln = 1.15;
    shake = reduce ? 0 : 6;
    hurtFlash = 0.35;
    sfx.hurt();
    const dir = player.x < fromX ? -1 : 1;
    player.vx = dir * 150;
    player.vy = -280;
    if (hearts <= 0) {
      hearts = 0;
      mode = "over";
      sfx.music("title");
    }
  }

  function damageBoss(shot) {
    if (!boss || boss.dead || boss.state === "dying") return;
    if (boss.flash > 0.02) return;
    boss.hp -= 1;
    boss.flash = 0.1;
    score += 50;
    shake = reduce ? 0 : 4;
    sfx.hit();
    burst(shot.x, shot.y, "#d6ff4a", 5, 80);
    popup(boss.x, boss.y - 78, "+50");
    if (boss.hp <= 0) {
      boss.hp = 0;
      boss.state = "dying";
      boss.stateT = 1.8;
      locked = true;
      score += 2000;
      sfx.fanfare();
      burst(boss.x, boss.y - 40, "#ff5b6e", 24, 140);
      return;
    }
    const next = boss.hp <= 12 ? 3 : boss.hp <= 24 ? 2 : 1;
    if (next !== boss.phase) {
      boss.phase = next;
      boss.state = "idle";
      boss.stateT = 0.55;
      sfx.phase();
      toast(next === 2 ? "Фаза 2: Баг бьёт об пол. Прыгайте!" : "Фаза 3: рывок. Стреляйте, когда он устал.");
    }
  }

  function fireOrb(low) {
    orbs.push({
      x: boss.x - 20,
      y: low ? boss.y - 18 : boss.y - 86,
      vx: player.x < boss.x ? -150 : 150,
      vy: 0,
      life: 4,
      r: 6,
    });
  }

  function fireAimed() {
    const ox = boss.x;
    const oy = boss.y - 40;
    const tx = player.x;
    const ty = player.y - 14;
    const dx = tx - ox;
    const dy = ty - oy;
    const len = Math.hypot(dx, dy) || 1;
    orbs.push({ x: ox, y: oy, vx: (dx / len) * 135, vy: (dy / len) * 135, life: 4, r: 6 });
  }

  function spawnWaves() {
    waves.push({ x: boss.x - 10, y: 214, w: 18, h: 22, vx: -150, life: 1.6 });
    waves.push({ x: boss.x + 10, y: 214, w: 18, h: 22, vx: 150, life: 1.6 });
  }

  function spawnMinion() {
    const alive = level.enemies.filter((e) => e.alive).length;
    if (alive >= 2) return;
    level.enemies.push({
      type: "bug",
      x: boss.x,
      y: 229,
      min: 30,
      max: level.w - 30,
      hp: 1,
      dir: player.x < boss.x ? -1 : 1,
      alive: true,
      chase: true,
      homeX: boss.x,
      homeY: 229,
    });
  }

  function updateBoss(dt) {
    if (!boss) return;
    boss.flash = Math.max(0, boss.flash - dt);
    if (boss.state === "dying") {
      if (Math.random() < 0.7) burst(boss.x + (Math.random() - 0.5) * 40, boss.y - 30, Math.random() > 0.5 ? "#ff5b6e" : "#d6ff4a", 1, 100);
      boss.stateT -= dt;
      if (boss.stateT <= 0 && !boss.dead) {
        boss.dead = true;
        sfx.victory();
        sfx.music("peace");
        showDialog(ENDING, () => {
          mode = "credits";
        });
      }
      return;
    }
    boss.stateT -= dt;
    const floor = 236;
    if (boss.state === "idle" || boss.state === "tired") {
      const desired = clamp(Math.max(player.x + 120, cam.x + viewW * 0.7), 120, level.w - 80);
      boss.x += (desired - boss.x) * Math.min(1, dt * 2.4);
      boss.y = floor;
      boss.vx = 0;
    }
    if (boss.state === "idle" && boss.stateT <= 0) {
      if (boss.phase === 1) {
        fireOrb(boss.low);
        boss.low = !boss.low;
        boss.stateT = 1.25;
      } else if (boss.phase === 2) {
        boss.state = "windup";
        boss.stateT = 0.42;
      } else {
        fireOrb(false);
        boss.state = "windup";
        boss.stateT = 0.32;
        spawnMinion();
      }
    } else if (boss.state === "windup") {
      if (boss.stateT <= 0) {
        if (boss.phase === 2) {
          boss.state = "air";
          boss.vy = -460;
          boss.aimX = player.x;
          boss.stateT = 1.2;
        } else {
          boss.state = "dash";
          boss.vx = player.x < boss.x ? -360 : 360;
          boss.stateT = 0.75;
        }
      }
    } else if (boss.state === "air") {
      boss.vy = Math.min(MAX_FALL, boss.vy + GRAV * dt);
      boss.y += boss.vy * dt;
      boss.x += (boss.aimX - boss.x) * Math.min(1, dt * 4);
      if (boss.y >= floor) {
        boss.y = floor;
        boss.state = "slam";
        boss.stateT = 0.12;
        spawnWaves();
        shake = reduce ? 0 : 8;
        sfx.hit();
      }
    } else if (boss.state === "slam" && boss.stateT <= 0) {
      fireAimed();
      boss.state = "tired";
      boss.stateT = 0.95;
    } else if (boss.state === "dash") {
      boss.x += boss.vx * dt;
      boss.y = floor;
      if (boss.stateT <= 0 || boss.x < 80 || boss.x > level.w - 80) {
        boss.vx = 0;
        boss.state = "tired";
        boss.stateT = 1.15;
      }
    } else if (boss.state === "tired" && boss.stateT <= 0) {
      boss.state = "idle";
      boss.stateT = boss.phase === 3 ? 0.35 : 0.55;
    }
    boss.x = clamp(boss.x, 70, level.w - 70);
  }

  function resolveX() {
    for (let guard = 0; guard < 4; guard++) {
      const box = playerBox();
      let hit = null;
      for (const s of level.solids) {
        if (overlap(box, s)) {
          hit = s;
          break;
        }
      }
      if (!hit) return;
      if (player.x < hit.x + hit.w / 2) player.x = hit.x - player.w / 2 - 0.01;
      else player.x = hit.x + hit.w + player.w / 2 + 0.01;
      player.vx = 0;
    }
  }

  function resolveY(prevFeet) {
    for (let guard = 0; guard < 4; guard++) {
      const box = playerBox();
      let hit = null;
      for (const s of level.solids) {
        if (overlap(box, s)) {
          hit = s;
          break;
        }
      }
      if (!hit) return;
      if (prevFeet <= hit.y + 2) {
        player.y = hit.y;
        player.vy = 0;
        player.grounded = true;
      } else if (player.vy < 0) {
        player.y = hit.y + hit.h + player.h + 0.01;
        player.vy = 0;
      } else if (player.x < hit.x + hit.w / 2) {
        player.x = hit.x - player.w / 2 - 0.05;
        player.vx = 0;
      } else {
        player.x = hit.x + hit.w + player.w / 2 + 0.05;
        player.vx = 0;
      }
    }
  }

  function resolvePlatforms(prevFeet) {
    if (player.vy < 0) return;
    for (const p of level.platforms) {
      if (prevFeet > p.y + 5) continue;
      const box = playerBox();
      if (box.x + box.w < p.x || box.x > p.x + p.w) continue;
      if (player.y < p.y || player.y > p.y + 14) continue;
      if (prevFeet <= p.y + 6) {
        player.y = p.y;
        player.vy = 0;
        player.grounded = true;
        player.ride = p.vx ? p : null;
      }
    }
  }

  function tryJump() {
    if (player.jumpBuf <= 0) return;
    if (player.grounded || player.coyote > 0) {
      player.vy = JUMP_V;
      player.grounded = false;
      player.coyote = 0;
      player.jumpBuf = 0;
      player.jumps = 1;
      player.cut = false;
      player.ride = null;
      sfx.jump();
      return;
    }
    if (doubleJump && player.jumps === 1) {
      player.vy = JUMP_V;
      player.jumpBuf = 0;
      player.jumps = 2;
      player.cut = false;
      sfx.djump();
      burst(player.x, player.y, "#d6ff4a", 4, 40);
    }
  }

  function updatePlayer(dt) {
    const prevFeet = player.y;
    if (player.ride && player.ride._dx) player.x += player.ride._dx;
    player.ride = null;

    let left = input.left;
    let right = input.right;
    let jumpEdge = input.jumpEdge;
    let jumpHeld = input.jumpHeld;
    let shootHeld = input.shootHeld;
    if (locked || introT > 0) {
      left = false;
      right = false;
      jumpEdge = false;
      shootHeld = false;
    }
    if (jumpEdge) player.jumpBuf = 0.14;
    else player.jumpBuf = Math.max(0, player.jumpBuf - dt);

    const accel = player.grounded ? ACCEL : AIR_ACCEL;
    if (left && !right) {
      player.vx -= accel * dt;
      player.facing = -1;
    } else if (right && !left) {
      player.vx += accel * dt;
      player.facing = 1;
    } else {
      const fr = (player.grounded ? FRICTION : AIR_FR) * dt;
      if (Math.abs(player.vx) <= fr) player.vx = 0;
      else player.vx -= Math.sign(player.vx) * fr;
    }
    player.vx = clamp(player.vx, -SPEED, SPEED);
    player.vy = Math.min(MAX_FALL, player.vy + GRAV * dt);
    if (!jumpHeld && player.vy < -80 && !player.cut) {
      player.vy *= 0.48;
      player.cut = true;
    }

    player.x += player.vx * dt;
    resolveX();
    player.y += player.vy * dt;
    player.grounded = false;
    resolveY(prevFeet);
    resolvePlatforms(prevFeet);
    if (player.grounded) {
      player.coyote = 0.12;
      player.jumps = 0;
      player.cut = false;
    } else player.coyote = Math.max(0, player.coyote - dt);
    tryJump();

    player.x = clamp(player.x, 12, level.w - 12);
    player.shootCd = Math.max(0, player.shootCd - dt);
    if (shootHeld && player.shootCd <= 0 && !locked && introT <= 0) {
      player.shootCd = 0.26;
      shots.push({
        x: player.x + player.facing * 14,
        y: player.y - 16,
        vx: player.facing * 340,
        life: 1.25,
        open: player.facing > 0,
      });
      sfx.shoot();
    }
  }

  function updateEnemies(dt) {
    for (const e of level.enemies) {
      if (!e.alive) continue;
      if (e.type === "glitch") {
        e.x = e.homeX + Math.sin(clock * 1.7 + e.homeY) * (e.range || 28);
        e.y = e.homeY + Math.sin(clock * 2.5 + e.homeX) * 12;
        continue;
      }
      const spec = SPEC[e.type];
      if (e.type === "spam") {
        e.x += e.dir * spec.speed * dt;
        e.y = e.homeY + Math.sin(clock * 3 + e.homeX) * 5;
      } else {
        if (e.type === "virus") {
          const near = Math.abs(player.x - e.x) < 170 && Math.abs(player.y - (e.y + spec.h / 2)) < 50;
          if (near) e.dir = player.x < e.x ? -1 : 1;
        } else if (e.chase) {
          e.dir = player.x < e.x ? -1 : 1;
        }
        e.x += e.dir * spec.speed * dt;
      }
      if (e.x < e.min) {
        e.x = e.min;
        e.dir = 1;
      }
      if (e.x > e.max) {
        e.x = e.max;
        e.dir = -1;
      }
    }
  }

  function updateShots(dt) {
    for (const s of shots) {
      s.x += s.vx * dt;
      s.life -= dt;
      const box = { x: s.x - 4, y: s.y - 6, w: 8, h: 12 };
      for (const solid of level.solids) {
        if (solid.kind === "wall") continue;
        if (overlap(box, solid)) s.life = 0;
      }
      if (s.life <= 0) continue;
      for (const e of level.enemies) {
        if (!e.alive) continue;
        if (!overlap(box, enemyBox(e))) continue;
        e.hp -= 1;
        s.life = 0;
        e.flash = 0.1;
        if (e.hp <= 0) {
          e.alive = false;
          const pts = SPEC[e.type].score;
          score += pts;
          popup(e.x, e.y - 16, "+" + pts);
          burst(e.x, e.y, "#d6ff4a", 8, 90);
          sfx.hit();
        } else {
          burst(e.x, e.y, "#ff5b6e", 4, 60);
          sfx.hit();
        }
        break;
      }
      if (s.life <= 0 || !boss || boss.dead) continue;
      const bb = { x: boss.x - boss.w / 2, y: boss.y - boss.h, w: boss.w, h: boss.h };
      if (overlap(box, bb)) {
        s.life = 0;
        damageBoss(s);
      }
    }
    shots = shots.filter((s) => s.life > 0);
  }

  function updateHazards(dt) {
    for (const o of orbs) {
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.life -= dt;
      const box = { x: o.x - o.r, y: o.y - o.r, w: o.r * 2, h: o.r * 2 };
      if (overlap(playerBox(), box)) hurt(o.x);
    }
    orbs = orbs.filter((o) => o.life > 0 && o.x > -40 && o.x < level.w + 40);
    for (const w of waves) {
      w.x += w.vx * dt;
      w.life -= dt;
      if (overlap(playerBox(), w)) hurt(w.x);
    }
    waves = waves.filter((w) => w.life > 0 && w.x > -40 && w.x < level.w + 40);
    for (const h of level.hazards) {
      if (overlap(playerBox(), h)) hurt(h.x + h.w / 2);
    }
  }

  function updateItems() {
    const box = playerBox();
    for (const it of level.items) {
      if (it.taken) continue;
      const ib = { x: it.x - 9, y: it.y - 9, w: 18, h: 18 };
      if (!overlap(box, ib)) continue;
      it.taken = true;
      if (it.type === "usb") {
        usb += 1;
        score += 250;
        popup(it.x, it.y - 12, "+250");
        sfx.pickup();
      } else if (it.type === "code") {
        code += 1;
        score += 80;
        popup(it.x, it.y - 12, "+80");
        sfx.pickup();
      } else if (hearts < maxHearts) {
        hearts += 1;
        sfx.heal();
        toast("Кофе вернул сердце");
      } else {
        score += 40;
        sfx.pickup();
      }
      burst(it.x, it.y, it.type === "coffee" ? "#ffc857" : "#d6ff4a", 6, 50);
    }
  }

  function updateCheckpoints() {
    level.checkpoints.forEach((c, i) => {
      if (c.got) return;
      if (Math.abs(player.x - c.x) < 22 && Math.abs(player.y - c.y) < 30) {
        c.got = true;
        activeCp = i;
        sfx.checkpoint();
        toast("Чекпоинт сохранён");
        burst(c.x, c.y - 20, "#8ecbff", 8, 50);
      }
    });
  }

  function updateCamera(dt) {
    const lead = player.facing * Math.min(26, viewW * 0.05);
    let tx = player.x + lead - viewW * 0.36;
    tx = clamp(tx, 0, Math.max(0, level.w - viewW));
    let ty;
    if (level.h + touchReserve <= viewH) ty = -(viewH - touchReserve - level.h);
    else ty = clamp(player.y - viewH * 0.58, 0, Math.max(0, level.h - viewH));
    if (snapCam) {
      cam.x = tx;
      cam.y = ty;
      snapCam = false;
      return;
    }
    const k = Math.min(1, dt * 8);
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
  }

  function reachExit() {
    if (exitLock || !level.exit) return;
    const ex = level.exit;
    const box = { x: ex.x - ex.w / 2, y: ex.y - ex.h, w: ex.w, h: ex.h };
    if (!overlap(playerBox(), box)) return;
    exitLock = true;
    sfx.fanfare();
    if (levelIndex === 0) showDialog(AFTER1, () => beginLevel(1));
    else if (levelIndex === 1) showDialog(AFTER2, () => beginLevel(2));
    else showDialog(BEFORE_BOSS, () => beginLevel(3));
  }

  function update(dt) {
    if (mode !== "play" || !level || !player) return;
    invuln = Math.max(0, invuln - dt);
    hurtFlash = Math.max(0, hurtFlash - dt * 1.4);
    shake = Math.max(0, shake - dt * 16);
    toastT = Math.max(0, toastT - dt);
    if (announce) {
      announce.t -= dt;
      if (announce.t <= 0) announce = null;
    }
    for (const p of level.platforms) {
      if (!p.vx) {
        p._dx = 0;
        continue;
      }
      const before = p.x;
      p.x += p.vx * dt;
      if (p.x < p.minX) {
        p.x = p.minX;
        p.vx = Math.abs(p.vx);
      } else if (p.x > p.maxX) {
        p.x = p.maxX;
        p.vx = -Math.abs(p.vx);
      }
      p._dx = p.x - before;
    }
    if (introT > 0) {
      introT -= dt;
      if (input.jumpEdge || input.confirmEdge) introT = 0;
      updateCamera(dt);
      return;
    }
    updatePlayer(dt);
    if (level.unlockAt && !doubleJump && player.x >= level.unlockAt) {
      doubleJump = true;
      sfx.fanfare();
      toast("Двойной прыжок открыт: нажмите прыжок ещё раз в воздухе.");
      announce = { kicker: "Новый приём", title: "Двойной прыжок", t: 1.6 };
    }
    updateEnemies(dt);
    updateBoss(dt);
    updateShots(dt);
    updateHazards(dt);
    if (mode !== "play") return;
    for (const e of level.enemies) {
      if (!e.alive) continue;
      if (overlap(playerBox(), enemyBox(e))) hurt(e.x);
    }
    if (boss && boss.state !== "dying" && !boss.dead) {
      const bb = { x: boss.x - boss.w / 2, y: boss.y - boss.h, w: boss.w, h: boss.h };
      if (overlap(playerBox(), bb)) hurt(boss.x);
    }
    updateItems();
    updateCheckpoints();
    if (player.y > level.deathY) {
      if (invuln <= 0) {
        hearts -= 1;
        sfx.hurt();
        hurtFlash = 0.4;
      }
      if (hearts <= 0) {
        hearts = 0;
        mode = "over";
        sfx.music("title");
      } else respawn();
    }
    if (mode === "play") reachExit();
    for (const part of particles) {
      part.life -= dt;
      part.x += part.vx * dt;
      part.y += part.vy * dt;
      part.vy += 400 * dt;
    }
    particles = particles.filter((p) => p.life > 0);
    for (const p of popups) {
      p.life -= dt;
      p.y -= 18 * dt;
    }
    popups = popups.filter((p) => p.life > 0);
    if (player.grounded && Math.abs(player.vx) > 40 && Math.random() < 0.3) {
      particles.push({
        x: player.x,
        y: player.y,
        vx: -player.facing * 10,
        vy: -8,
        life: 0.25,
        max: 0.25,
        color: "rgba(255,255,255,.6)",
        s: 2,
      });
    }
    updateCamera(dt);
  }

  function themeKey(scene) {
    if (scene === "title" || scene === "alert" || scene === "peace") return "class";
    return scene;
  }

  function renderBackdrop(scene) {
    const key = themeKey(scene);
    const parallax = level && mode === "play" ? cam.x : Math.sin(clock * 0.2) * 30;
    if (key === "server" || key === "boss") {
      ctx.fillStyle = key === "boss" ? "#140710" : "#0c1218";
      ctx.fillRect(0, 0, viewW, viewH);
      const spacing = 70;
      const start = Math.floor(parallax * 0.4 / spacing) - 1;
      for (let i = start; i < start + viewW / spacing + 3; i++) {
        const x = Math.round(i * spacing - parallax * 0.4);
        ctx.fillStyle = "#121a22";
        ctx.fillRect(x, 16, 46, viewH - 30);
        for (let ly = 28; ly < viewH - 40; ly += 14) {
          const on = Math.sin(clock * 6 + i + ly) > 0;
          ctx.fillStyle = on ? "#7dffa8" : "#3a2a12";
          ctx.fillRect(x + 6, ly, 3, 2);
          ctx.fillStyle = Math.sin(clock * 9 + ly) > 0.2 ? "#ff5b6e" : "#3a1820";
          ctx.fillRect(x + 14, ly, 3, 2);
          ctx.fillStyle = "#17324a";
          ctx.fillRect(x + 24, ly, 16, 3);
        }
      }
    } else if (key === "cyber") {
      ctx.fillStyle = "#070014";
      ctx.fillRect(0, 0, viewW, viewH);
      const g = ctx.createLinearGradient(0, 0, 0, viewH);
      g.addColorStop(0, "#1a0840");
      g.addColorStop(0.5, "#070014");
      g.addColorStop(1, "#041018");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.strokeStyle = "rgba(61,255,240,0.25)";
      ctx.lineWidth = 1;
      const gy = 28;
      for (let y = 0; y < viewH; y += gy) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(viewW, y);
        ctx.stroke();
      }
      const gx = 36;
      const shift = Math.floor(parallax * 0.5) % gx;
      for (let x = -gx; x < viewW + gx; x += gx) {
        ctx.beginPath();
        ctx.moveTo(x - shift, 0);
        ctx.lineTo(x - shift, viewH);
        ctx.stroke();
      }
      ctx.fillStyle = "#ff3bd4";
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.arc(viewW * 0.78, viewH * 0.22, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = "#c5d4ea";
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.fillStyle = "#d5e2c8";
      ctx.fillRect(0, viewH * 0.62, viewW, viewH);
      const spacing = 150;
      const start = Math.floor(parallax * 0.35 / spacing) - 1;
      for (let i = start; i < start + viewW / spacing + 3; i++) {
        const x = Math.round(i * spacing - parallax * 0.35);
        ctx.fillStyle = "#8eb4d4";
        ctx.fillRect(x + 18, 18, 64, 42);
        ctx.fillStyle = "#e7f6ff";
        ctx.fillRect(x + 22, 22, 56, 34);
        ctx.fillStyle = "#9fd0a8";
        ctx.fillRect(x + 22, 40, 56, 16);
        ctx.fillStyle = "#f2efe6";
        ctx.fillRect(x + 96, 28, 28, 34);
        ctx.fillStyle = i % 2 ? "#ff8b7b" : "#7eb6ff";
        ctx.fillRect(x + 100, 36, 20, 14);
      }
      ctx.fillStyle = "#2c3d34";
      ctx.fillRect(12 - (parallax * 0.15) % 40, 24, 70, 36);
      ctx.fillStyle = Math.sin(clock * 2) > 0 ? "#d6ff4a" : "#edf8c8";
      ctx.fillRect(16 - (parallax * 0.15) % 40, 28, 62, 24);
    }
    if (scene === "alert" || (scene === "boss" && mode !== "play")) {
      ctx.fillStyle = "rgba(140, 10, 30, 0.33)";
      ctx.fillRect(0, 0, viewW, viewH);
    }
    if (scene === "peace") {
      ctx.fillStyle = "rgba(180, 255, 140, 0.13)";
      ctx.fillRect(0, 0, viewW, viewH);
    }
    const actors = mode === "title" || mode === "credits" || (mode === "dialog" && !level);
    if (!actors) return;
    const floorY = Math.round(viewH * 0.78);
    ctx.fillStyle = key === "cyber" ? "#2a1248" : key === "server" || key === "boss" ? "#182028" : "#8d6a45";
    ctx.fillRect(0, floorY, viewW, viewH - floorY);
    ctx.fillStyle = "rgba(255,255,255,.25)";
    ctx.fillRect(0, floorY, viewW, 3);
    drawSergey(ctx, Math.round(viewW * 0.2), floorY, 1, Math.sin(clock * 3) > 0 ? 0 : 2, false);
    if (scene === "title" || scene === "alert") {
      drawBug(ctx, viewW * 0.4 + Math.sin(clock) * 12, floorY - 6, clock, 1);
      if (Math.sin(clock * 5) > 0.4) {
        ctx.fillStyle = "rgba(255,40,60,.35)";
        ctx.fillRect(viewW * 0.55, 20, 50, 30);
      }
    }
    if (scene === "boss") drawBoss(ctx, viewW * 0.72, floorY, clock, 3, 0);
    if (scene === "server") drawTerminal(ctx, viewW * 0.62, floorY, clock, false);
    if (scene === "cyber") {
      drawGlitch(ctx, viewW * 0.58, floorY - 30, clock);
      drawSpam(ctx, viewW * 0.74, floorY - 48, clock);
    }
  }

  function drawSolid(s) {
    const theme = level.theme;
    if (s.kind === "wall") return;
    if (s.kind === "desk") {
      ctx.fillStyle = "#c48a4a";
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.fillStyle = "#8a5a2b";
      ctx.fillRect(s.x, s.y, s.w, 4);
      ctx.fillStyle = "#6e4524";
      ctx.fillRect(s.x + 4, s.y + 10, 4, s.h - 10);
      ctx.fillRect(s.x + s.w - 8, s.y + 10, 4, s.h - 10);
      const mw = 26;
      const mx = s.x + s.w / 2 - mw / 2;
      ctx.fillStyle = "#20262e";
      ctx.fillRect(mx, s.y - 22, mw, 18);
      ctx.fillStyle = Math.sin(clock * 5 + s.x) > -0.7 ? "#8dffb0" : "#1d4a32";
      ctx.fillRect(mx + 2, s.y - 20, mw - 4, 12);
      ctx.fillStyle = "#3a414a";
      ctx.fillRect(mx + mw / 2 - 2, s.y - 4, 4, 4);
      ctx.fillStyle = "#222830";
      ctx.fillRect(s.x + 12, s.y + 7, s.w - 24, 4);
      return;
    }
    if (s.kind === "crate") {
      ctx.fillStyle = "#8d6a3c";
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = "#5c4124";
      ctx.strokeRect(s.x + 0.5, s.y + 0.5, s.w - 1, s.h - 1);
      return;
    }
    if (s.kind === "step") {
      ctx.fillStyle = "#9a734c";
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.fillStyle = "#c4a574";
      ctx.fillRect(s.x, s.y, s.w, 4);
      return;
    }
    if (s.kind === "neon" || theme === "cyber") {
      ctx.fillStyle = "#241042";
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.fillStyle = Math.sin(clock * 3 + s.x) > 0 ? "#ff3bd4" : "#3dfff0";
      ctx.fillRect(s.x, s.y, s.w, 3);
      return;
    }
    if (theme === "server" || theme === "boss") {
      ctx.fillStyle = theme === "boss" ? "#2a1020" : "#1c2832";
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.fillStyle = "#314252";
      for (let x = s.x; x < s.x + s.w; x += 8) ctx.fillRect(x, s.y, 6, 3);
      ctx.fillStyle = "rgba(0,0,0,.25)";
      for (let y = s.y + 8; y < s.y + s.h; y += 6) ctx.fillRect(s.x, y, s.w, 1);
      return;
    }
    ctx.fillStyle = "#5c4128";
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.fillStyle = "#c4a574";
    ctx.fillRect(s.x, s.y, s.w, 6);
    ctx.fillStyle = "#a67c52";
    ctx.fillRect(s.x, s.y + 6, s.w, 6);
    ctx.fillStyle = "rgba(70,40,20,.45)";
    for (let x = s.x; x < s.x + s.w; x += 18) ctx.fillRect(x, s.y, 1, 12);
  }

  function drawPlatform(p) {
    const neon = level.theme === "cyber" || level.theme === "boss";
    ctx.fillStyle = neon ? "#3dfff0" : level.theme === "server" ? "#7dffa8" : "#6d8f5a";
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = "rgba(0,0,0,.25)";
    ctx.fillRect(p.x, p.y + p.h - 3, p.w, 3);
  }

  function drawWorld() {
    for (const s of level.solids) drawSolid(s);
    for (const p of level.platforms) drawPlatform(p);
    for (const h of level.hazards) {
      ctx.fillStyle = "#ffd36a";
      for (let x = h.x; x < h.x + h.w; x += 6) {
        ctx.beginPath();
        ctx.moveTo(x, h.y + h.h);
        ctx.lineTo(x + 3, h.y);
        ctx.lineTo(x + 6, h.y + h.h);
        ctx.fill();
      }
    }
    if (level.terminal) drawTerminal(ctx, level.terminal.x, level.terminal.y, clock, doubleJump);
    for (const c of level.checkpoints) drawCheckpoint(ctx, c.x, c.y, clock, c.got);
    if (level.exit) drawExit(ctx, level.exit.x, level.exit.y, level.theme, clock);
    for (const it of level.items) {
      if (it.taken) continue;
      if (it.type === "usb") drawUsb(ctx, it.x, it.y, clock);
      else if (it.type === "code") drawCode(ctx, it.x, it.y, clock);
      else drawCoffee(ctx, it.x, it.y, clock);
    }
    for (const e of level.enemies) {
      if (!e.alive) continue;
      if (e.type === "bug") drawBug(ctx, e.x, e.y, clock, e.dir);
      else if (e.type === "glitch") drawGlitch(ctx, e.x, e.y, clock);
      else if (e.type === "spam") drawSpam(ctx, e.x, e.y, clock);
      else drawVirus(ctx, e.x, e.y, clock, e.dir);
    }
    for (const o of orbs) {
      ctx.fillStyle = "#ff5b6e";
      ctx.fillRect(o.x - 5, o.y - 5, 10, 10);
      ctx.fillStyle = "#fff";
      ctx.fillRect(o.x - 2, o.y - 2, 2, 2);
    }
    for (const w of waves) {
      ctx.fillStyle = "rgba(255, 80, 100, 0.85)";
      ctx.fillRect(w.x, w.y, w.w, w.h);
    }
    for (const s of shots) drawBrace(ctx, s.x, s.y, s.open);
    if (boss) {
      const telegraph = boss.state === "windup" && Math.floor(clock * 18) % 2 === 0;
      drawBoss(ctx, boss.x, boss.y, clock, boss.phase, boss.flash > 0 || telegraph ? 0.4 : 0);
    }
    const blink = invuln > 0 && Math.floor(clock * 16) % 2 === 0;
    if (!blink) {
      const frame = sergeyFrame(Math.abs(player.vx) > 20, !player.grounded, player.shootCd > 0.14, clock);
      ctx.fillStyle = "rgba(0,0,0,.25)";
      ctx.fillRect(player.x - 7, player.y - 2, 14, 3);
      drawSergey(ctx, player.x, player.y, player.facing, frame, player.shootCd > 0.12);
    }
    for (const part of particles) {
      ctx.globalAlpha = Math.max(0, part.life / (part.max || 0.5));
      ctx.fillStyle = part.color;
      ctx.fillRect(part.x, part.y, part.s, part.s);
      ctx.globalAlpha = 1;
    }
    ctx.font = "700 8px Manrope, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#f4fff1";
    for (const p of popups) ctx.fillText(p.text, p.x, p.y);
    if (debug) {
      ctx.strokeStyle = "#ff0";
      const b = playerBox();
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = "#f0f";
      for (const e of level.enemies) {
        if (!e.alive) continue;
        const eb = enemyBox(e);
        ctx.strokeRect(eb.x, eb.y, eb.w, eb.h);
      }
    }
  }

  function render() {
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const scene =
      mode === "title" ? "title" : mode === "credits" ? "peace" : dialog && dialog[dialogI] ? dialog[dialogI].scene : "class";
    if (mode === "title" || mode === "credits" || (mode === "dialog" && !level)) {
      renderBackdrop(scene);
      return;
    }
    renderBackdrop(level.theme);
    const mag = reduce ? 0 : shake;
    const sx = mag ? (Math.random() * 2 - 1) * mag : 0;
    const sy = mag ? (Math.random() * 2 - 1) * mag : 0;
    ctx.setTransform(1, 0, 0, 1, -Math.round(cam.x) + sx, -Math.round(cam.y) + sy);
    drawWorld();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (mode === "dialog" || mode === "pause" || mode === "over") {
      ctx.fillStyle = "rgba(4, 8, 12, 0.5)";
      ctx.fillRect(0, 0, viewW, viewH);
    }
    if (hurtFlash > 0 && mode === "play") {
      ctx.fillStyle = "rgba(255, 50, 70, " + hurtFlash * 0.45 + ")";
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }

  function frame(dt) {
    const delta = Math.min(0.05, dt);
    clock += delta;
    confirmLock = Math.max(0, confirmLock - delta);
    if (input.pauseEdge) pause();
    if (input.confirmEdge) confirm();
    if (mode === "play") {
      acc += delta;
      let steps = 0;
      while (acc >= STEP && steps < 5) {
        update(STEP);
        acc -= STEP;
        steps += 1;
      }
      if (steps === 5) acc = 0;
    } else acc = 0;
    render();
  }

  function layout(sw, sh, reservePx) {
    const narrow = sw < 720;
    const baseW = narrow ? 210 : 360;
    const baseH = narrow ? 170 : 200;
    const zoom = Math.max(1, Math.min(narrow ? 3 : 4, sw / baseW, sh / baseH));
    viewW = Math.max(200, Math.round(sw / zoom));
    viewH = Math.max(140, Math.round(sh / zoom));
    touchReserve = reservePx > 0 ? reservePx / zoom : 0;
    canvas.width = viewW;
    canvas.height = viewH;
  }

  function supportAt(x, feet) {
    if (!level) return false;
    const y = feet + 2;
    for (const s of level.solids) {
      if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + 10) return true;
    }
    for (const p of level.platforms) {
      if (x >= p.x && x <= p.x + p.w && Math.abs(feet - p.y) <= 8) return true;
    }
    return false;
  }

  function getState() {
    let wall = false;
    if (player && level) {
      const dir = player.facing || 1;
      const sensor = { x: player.x + dir * 2, y: player.y - 20, w: 12, h: 14 };
      wall = level.solids.some((s) => overlap(sensor, s) && s.y < player.y - 6);
    }
    return {
      mode,
      levelId: level ? level.id : null,
      levelIndex,
      hearts,
      score,
      doubleJump,
      usb,
      code,
      intro: introT > 0,
      locked,
      player: player
        ? {
            x: player.x,
            y: player.y,
            vx: player.vx,
            vy: player.vy,
            grounded: player.grounded,
            jumps: player.jumps,
            facing: player.facing,
          }
        : null,
      exit: level && level.exit ? { x: level.exit.x, y: level.exit.y } : null,
      supportNear: player ? supportAt(player.x + 18, player.y) : false,
      supportFar: player ? supportAt(player.x + 42, player.y) : false,
      wall,
      enemies: level
        ? level.enemies
            .filter((e) => e.alive)
            .map((e) => ({ type: e.type, x: e.x, y: e.y, w: SPEC[e.type].w, h: SPEC[e.type].h }))
        : [],
      platforms: level ? level.platforms.map((p) => ({ x: p.x, y: p.y, w: p.w })) : [],
      hazards: level ? level.hazards.map((h) => ({ x: h.x, y: h.y, w: h.w })) : [],
      surfaces: level
        ? level.solids
            .filter((s) => s.kind !== "wall")
            .map((s) => ({ x: s.x, y: s.y, w: s.w }))
            .concat(level.platforms.map((p) => ({ x: p.x, y: p.y, w: p.w })))
        : [],
      boss: boss ? { hp: boss.hp, max: boss.max, phase: boss.phase, state: boss.state, x: boss.x, y: boss.y } : null,
      orbs: orbs.map((o) => ({ x: o.x, y: o.y })),
      waves: waves.map((w) => ({ x: w.x, y: w.y, w: w.w, h: w.h })),
      viewW,
      viewH,
    };
  }

  function readUI() {
    const line = dialog && dialog[dialogI] ? dialog[dialogI] : null;
    const banner = introT > 0 && level ? { kicker: level.kicker, title: level.name } : announce && announce.t > 0 ? announce : null;
    return {
      mode,
      hearts,
      maxHearts,
      score,
      usb,
      code,
      doubleJump,
      muted,
      levelName: level ? level.name : "",
      boss: boss && mode === "play" ? { hp: boss.hp, max: boss.max, name: "Баг-Повелитель" } : null,
      toast: toastT > 0 ? toastText : "",
      banner,
      dialog: line ? { who: line.who, name: NAMES[line.who] || "", text: line.text, i: dialogI } : null,
    };
  }

  function paintPortrait(pctx) {
    const line = dialog && dialog[dialogI] ? dialog[dialogI] : null;
    if (!line) return;
    drawPortrait(pctx, line.who, clock);
  }

  layout(480, 270, 0);

  return {
    frame,
    layout,
    setInput(next) {
      input = next;
    },
    setDebug(v) {
      debug = v;
    },
    bootAudio,
    toggleMute,
    startGame,
    confirm,
    pause,
    retry,
    menu,
    getState,
    readUI,
    paintPortrait,
    get mode() {
      return mode;
    },
  };
}

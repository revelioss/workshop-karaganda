// World coordinates: y grows downward. Player and checkpoints use feet.
// Enemy and item coordinates are centers. Solids use top-left.

const FY = 250;

function desk(x) {
  return { x, y: FY - 34, w: 68, h: 34, kind: "desk" };
}

function bug(x, min, max, feet) {
  return { type: "bug", x, y: feet - 7, min, max, hp: 1, dir: 1 };
}

function virus(x, min, max, feet) {
  return { type: "virus", x, y: feet - 10, min, max, hp: 2, dir: 1 };
}

function spam(x, y, min, max) {
  return { type: "spam", x, y, min, max, hp: 1, dir: 1 };
}

function glitch(x, y, range) {
  return { type: "glitch", x, y, min: x - range, max: x + range, hp: 1, dir: 1, range };
}

export function createLevels() {
  return [
    {
      id: "class",
      index: 0,
      kicker: "Уровень 1",
      name: "Компьютерный класс",
      theme: "class",
      w: 2480,
      h: 360,
      deathY: 460,
      player: { x: 48, y: FY },
      solids: [
        { x: 0, y: FY, w: 700, h: 110, kind: "floor" },
        { x: 772, y: FY, w: 780, h: 110, kind: "floor" },
        { x: 1624, y: FY, w: 860, h: 110, kind: "floor" },
        desk(100),
        desk(430),
        desk(900),
        desk(1320),
        desk(1760),
        desk(2140),
      ],
      platforms: [
        { x: 210, y: 178, w: 120, h: 10 },
        { x: 980, y: 168, w: 110, h: 10 },
        { x: 1860, y: 170, w: 140, h: 10 },
        { x: 2080, y: 118, w: 110, h: 10 },
      ],
      hazards: [],
      enemies: [
        bug(320, 250, 400, FY),
        glitch(560, 188, 20),
        bug(1180, 1100, 1280, FY),
        spam(1200, 220, 1100, 1300),
        bug(1460, 1410, 1520, FY),
        spam(1960, 228, 1840, 2100),
        virus(2280, 2220, 2320, FY),
      ],
      items: [
        { type: "usb", id: "c-u1", x: 134, y: 200 },
        { type: "code", id: "c-k1", x: 250, y: 150 },
        { type: "coffee", id: "c-o1", x: 470, y: 190 },
        { type: "code", id: "c-k2", x: 700, y: 150 },
        { type: "usb", id: "c-u2", x: 1030, y: 140 },
        { type: "code", id: "c-k3", x: 1030, y: 146 },
        { type: "coffee", id: "c-o2", x: 1700, y: 200 },
        { type: "usb", id: "c-u3", x: 1920, y: 148 },
        { type: "code", id: "c-k4", x: 2120, y: 96 },
        { type: "usb", id: "c-u4", x: 2360, y: 210 },
      ],
      checkpoints: [
        { x: 48, y: FY },
        { x: 800, y: FY },
        { x: 1700, y: FY },
      ],
      exit: { x: 2388, y: FY, w: 36, h: 56 },
      terminal: null,
    },
    {
      id: "server",
      index: 1,
      kicker: "Уровень 2",
      name: "Серверная",
      theme: "server",
      w: 2360,
      h: 860,
      deathY: 920,
      player: { x: 56, y: 700 },
      solids: [
        { x: 0, y: 700, w: 1280, h: 120, kind: "floor" },
        { x: 2060, y: 528, w: 340, h: 80, kind: "floor" },
        { x: 160, y: 668, w: 52, h: 32, kind: "crate" },
        { x: -30, y: 0, w: 30, h: 860, kind: "wall" },
      ],
      platforms: [
        { x: 640, y: 636, w: 260, h: 12 },
        { x: 820, y: 572, w: 260, h: 12 },
        { x: 980, y: 508, w: 860, h: 12 },
        { x: 1760, y: 516, w: 150, h: 12, minX: 1760, maxX: 2000, vx: 86 },
        { x: 1180, y: 420, w: 90, h: 10 },
      ],
      hazards: [{ x: 520, y: 686, w: 56, h: 14 }],
      enemies: [
        bug(300, 220, 450, 700),
        spam(470, 678, 400, 530),
        glitch(740, 590, 20),
        virus(1280, 1140, 1480, 508),
        glitch(1600, 450, 28),
        spam(1560, 490, 1360, 1720),
        virus(2180, 2100, 2260, 528),
      ],
      items: [
        { type: "code", id: "s-k1", x: 210, y: 640 },
        { type: "usb", id: "s-u1", x: 760, y: 608 },
        { type: "coffee", id: "s-o1", x: 940, y: 544 },
        { type: "code", id: "s-k2", x: 1220, y: 392 },
        { type: "usb", id: "s-u2", x: 1500, y: 478 },
        { type: "coffee", id: "s-o2", x: 1680, y: 476 },
        { type: "code", id: "s-k3", x: 2160, y: 496 },
        { type: "usb", id: "s-u3", x: 2300, y: 496 },
      ],
      checkpoints: [
        { x: 56, y: 700 },
        { x: 1100, y: 508 },
        { x: 1640, y: 508 },
        { x: 2140, y: 528 },
      ],
      exit: { x: 2320, y: 528, w: 40, h: 56 },
      terminal: { x: 400, y: 700 },
      unlockAt: 430,
    },
    {
      id: "cyber",
      index: 2,
      kicker: "Уровень 3",
      name: "Интернет",
      theme: "cyber",
      w: 3080,
      h: 560,
      deathY: 640,
      player: { x: 70, y: 440 },
      solids: [
        { x: 0, y: 440, w: 380, h: 40, kind: "neon" },
        { x: 470, y: 400, w: 230, h: 30, kind: "neon" },
        { x: 790, y: 360, w: 220, h: 30, kind: "neon" },
        { x: 1100, y: 400, w: 260, h: 30, kind: "neon" },
        { x: 1450, y: 360, w: 240, h: 30, kind: "neon" },
        { x: 1780, y: 320, w: 240, h: 30, kind: "neon" },
        { x: 2110, y: 370, w: 230, h: 30, kind: "neon" },
        { x: 2430, y: 330, w: 210, h: 30, kind: "neon" },
        { x: 2730, y: 380, w: 320, h: 44, kind: "neon" },
        { x: -28, y: 0, w: 28, h: 560, kind: "wall" },
      ],
      platforms: [],
      hazards: [],
      enemies: [
        bug(180, 80, 280, 440),
        spam(580, 384, 500, 670),
        glitch(900, 310, 26),
        virus(1220, 1140, 1320, 400),
        glitch(1560, 310, 28),
        virus(1900, 1820, 1980, 320),
        spam(2220, 354, 2140, 2300),
        bug(2900, 2780, 3000, 380),
      ],
      items: [
        { type: "usb", id: "n-u1", x: 220, y: 408 },
        { type: "code", id: "n-k1", x: 560, y: 368 },
        { type: "coffee", id: "n-o1", x: 880, y: 328 },
        { type: "usb", id: "n-u2", x: 1220, y: 368 },
        { type: "code", id: "n-k2", x: 1560, y: 328 },
        { type: "coffee", id: "n-o2", x: 1900, y: 288 },
        { type: "code", id: "n-k3", x: 2220, y: 338 },
        { type: "usb", id: "n-u3", x: 2520, y: 298 },
        { type: "coffee", id: "n-o3", x: 2860, y: 348 },
      ],
      checkpoints: [
        { x: 70, y: 440 },
        { x: 1200, y: 400 },
        { x: 1880, y: 320 },
        { x: 2520, y: 330 },
      ],
      exit: { x: 2960, y: 380, w: 42, h: 58 },
      terminal: null,
    },
  ];
}

export function createBossLevel() {
  const solids = [
    { x: 0, y: 236, w: 1100, h: 80, kind: "floor" },
    { x: -24, y: 0, w: 24, h: 340, kind: "wall" },
    { x: 1100, y: 0, w: 24, h: 340, kind: "wall" },
  ];
  const platforms = [];
  for (let i = 0; i < 4; i++) platforms.push({ x: 240 + i * 200, y: 160, w: 100, h: 10 });
  return {
    id: "boss",
    index: 3,
    kicker: "Финальный урок",
    name: "Баг-Повелитель",
    theme: "boss",
    w: 1100,
    h: 340,
    deathY: 520,
    player: { x: 80, y: 236 },
    solids,
    platforms,
    hazards: [],
    enemies: [],
    items: [{ type: "coffee", id: "b-o1", x: 280, y: 140 }],
    checkpoints: [{ x: 80, y: 236 }],
    exit: null,
    terminal: null,
    boss: true,
  };
}

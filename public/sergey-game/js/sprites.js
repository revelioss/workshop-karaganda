// Original pixel sprites. Sergey: short brown hair, glasses, blue hoodie, laptop bag.

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x | 0, y | 0, w, h);
}

const BODY = [
  "......HHHHHH......",
  "....hhHHHHHHhh....",
  "...HHSSSSSSSSHH...",
  "..HSSSSSSSSSSSSH..",
  "..HSGGSSSSGGSSSH..",
  "..HSEEeSSSEEeSSH..",
  "..HSGGSSSSGGSSSH..",
  "..HHSSSSMMSSSSHH..",
  "...HSSSSSSSSSSH...",
  "....HDDDDDDDDH....",
  "...dDDDDDDDDDDd...",
  "..dDDDZZZZZZDDDd..",
  "..dDDDZZZZZZDDDA..",
  "..dDDDZZZZZZDDAA..",
  "...dDDDDDDDDAAL...",
  "....DDDDDDDAAa....",
  ".....PPPPPPPp.....",
  ".....PPPPPPPp.....",
  ".....pPPPPPPp.....",
  "....PPPPPPPPPp....",
];

const PAL = {
  H: "#3b2a1c",
  h: "#7a5738",
  S: "#f3c6a4",
  G: "#141414",
  E: "#bfe9ff",
  e: "#f7fdff",
  M: "#d4897c",
  D: "#2f6bff",
  d: "#1a3ea8",
  Z: "#f4f7fb",
  A: "#5a4030",
  a: "#2c1e16",
  L: "#9fd4ff",
  P: "#2c3344",
  p: "#1c2230",
};

function blit(ctx, rows, ox, oy) {
  for (let j = 0; j < rows.length; j++) {
    const row = rows[j];
    for (let i = 0; i < row.length; i++) {
      const c = PAL[row[i]];
      if (!c) continue;
      px(ctx, ox + i, oy + j, 1, 1, c);
    }
  }
}

function drawFeet(ctx, ox, oy, frame) {
  const spread = frame === 1 ? 1 : frame === 3 ? -1 : 0;
  const tuck = frame === 4;
  const y = oy + (tuck ? -2 : 0);
  px(ctx, ox + 4 + spread, y, 4, 2, "#f3f5f8");
  px(ctx, ox + 10 - spread, y, 4, 2, "#f3f5f8");
  px(ctx, ox + 4 + spread, y + 2, 4, 1, "#222");
  px(ctx, ox + 10 - spread, y + 2, 4, 1, "#222");
}

export function drawSergey(ctx, x, y, facing, frame, shooting) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(facing || 1, 1);
  const bob = frame === 0 ? 0 : 0;
  blit(ctx, BODY, -9, -26 + bob);
  drawFeet(ctx, -9, -3, frame);
  if (shooting) {
    px(ctx, 8, -16, 6, 3, "#2f6bff");
    px(ctx, 13, -17, 2, 5, "#f4f7fb");
  }
  ctx.restore();
}

export function drawBug(ctx, x, y, time, dir) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(dir || 1, 1);
  const wiggle = Math.sin(time * 18) > 0 ? 0 : 1;
  px(ctx, -8, -6, 16, 8, "#1e8a3a");
  px(ctx, -6, -8, 12, 3, "#27b34c");
  px(ctx, -9, -4, 3, 3, "#145c28");
  px(ctx, 6, -4, 3, 3, "#145c28");
  px(ctx, 7, -7, 2, 2, "#111");
  px(ctx, 9, -8, 2, 2, "#f2f2f2");
  px(ctx, -3, -9, 1, 3, "#143");
  px(ctx, 1, -9, 1, 3, "#143");
  px(ctx, -7, 2, 2, 2 + wiggle, "#111");
  px(ctx, -2, 2, 2, 3 - wiggle, "#111");
  px(ctx, 3, 2, 2, 2 + wiggle, "#111");
  ctx.restore();
}

export function drawGlitch(ctx, x, y, time) {
  const jx = Math.sin(time * 30) > 0.4 ? 2 : 0;
  ctx.save();
  ctx.translate(Math.round(x) + jx, Math.round(y));
  px(ctx, -7, -12, 14, 20, "#6a2cff");
  px(ctx, -7, -4, 14, 3, "#e8dcff");
  px(ctx, -5, -9, 3, 3, "#fff");
  px(ctx, 2, -9, 3, 3, "#fff");
  px(ctx, -4, -8, 1, 1, "#14082a");
  px(ctx, 3, -8, 1, 1, "#14082a");
  px(ctx, -8, 2, 16, 2, "#ff3bd4");
  px(ctx, -6, 8, 10, 2, "#3dfff0");
  if (Math.sin(time * 40) > 0.2) px(ctx, -10, -2, 4, 2, "#fff");
  ctx.restore();
}

export function drawSpam(ctx, x, y, time) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y) + Math.round(Math.sin(time * 6) * 1));
  px(ctx, -12, -7, 24, 14, "#f4f1e8");
  px(ctx, -12, -7, 24, 2, "#d9d3c5");
  px(ctx, -2, -7, 2, 8, "#c9b89a");
  px(ctx, -8, -1, 6, 4, "#ff5b6e");
  px(ctx, 4, -2, 6, 5, "#7eb6ff");
  px(ctx, -14, -2, 3, 2, "#f4f1e8");
  px(ctx, 11, -2, 3, 2, "#f4f1e8");
  ctx.restore();
}

export function drawVirus(ctx, x, y, time, dir) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(dir || 1, 1);
  const p = Math.sin(time * 10) > 0 ? 1 : 0;
  px(ctx, -8, -8, 16, 14, "#e23b4a");
  px(ctx, -10, -4, 3, 6, "#ff6b78");
  px(ctx, 7, -4, 3, 6, "#ff6b78");
  px(ctx, -4, -12 - p, 2, 4, "#e23b4a");
  px(ctx, 2, -12 - p, 2, 4, "#e23b4a");
  px(ctx, -6, 6, 3, 3, "#e23b4a");
  px(ctx, 3, 6, 3, 3, "#e23b4a");
  px(ctx, -5, -5, 3, 3, "#fff");
  px(ctx, 2, -5, 3, 3, "#fff");
  px(ctx, -4, -4, 1, 1, "#1a0a0c");
  px(ctx, 3, -4, 1, 1, "#1a0a0c");
  px(ctx, -3, 1, 6, 2, "#7a1020");
  ctx.restore();
}

export function drawBoss(ctx, x, y, time, phase, flash) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y) + Math.round(Math.sin(time * 3) * 2));
  const body = flash > 0 ? "#f4f7ff" : phase >= 3 ? "#6a1230" : "#3a1468";
  const belly = flash > 0 ? "#ffffff" : "#14081f";
  const eye = flash > 0 ? "#fff" : "#ff445c";
  px(ctx, -18, -8, 36, 10, "rgba(0,0,0,.35)");
  px(ctx, -22, -58, 44, 46, body);
  px(ctx, -16, -64, 32, 10, body);
  px(ctx, -26, -48, 8, 22, body);
  px(ctx, 18, -48, 8, 22, body);
  px(ctx, -14, -46, 28, 22, belly);
  ctx.fillStyle = phase >= 3 ? "#ff5b6e" : "#7dffa8";
  const bits = Math.floor(time * 12);
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 3; j++) {
      if ((bits + i * 3 + j) % 3 === 0) ctx.fillRect(-11 + i * 5, -42 + j * 6, 3, 2);
    }
  }
  px(ctx, -8, -62, 16, 10, eye);
  px(ctx, -3, -59, 5, 5, "#1a0508");
  px(ctx, -6, -60, 2, 2, "#fff");
  const crown = flash > 0 ? "#fff" : "#e23b4a";
  px(ctx, -16, -72, 8, 8, crown);
  px(ctx, -4, -76, 8, 10, crown);
  px(ctx, 8, -72, 8, 8, crown);
  px(ctx, -14, -70, 2, 2, "#fff");
  px(ctx, -2, -74, 2, 2, "#fff");
  px(ctx, 10, -70, 2, 2, "#fff");
  px(ctx, -30, -36, 8, 4, "#1a0a14");
  px(ctx, 22, -36, 8, 4, "#1a0a14");
  px(ctx, -12, -12, 6, 12, body);
  px(ctx, 6, -12, 6, 12, body);
  if (phase >= 2) {
    px(ctx, -22, -20, 10, 3, "#ff5b6e");
    px(ctx, 12, -20, 10, 3, "#ff5b6e");
  }
  if (phase >= 3) {
    px(ctx, -8, -80, 4, 8, "#ffd36a");
    px(ctx, 4, -82, 4, 10, "#ffd36a");
  }
  ctx.restore();
}

export function drawUsb(ctx, x, y, time) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y) + Math.round(Math.sin(time * 3) * 1));
  px(ctx, -3, -8, 6, 4, "#cfd6dd");
  px(ctx, -4, -4, 8, 10, "#ffc857");
  px(ctx, -2, -2, 2, 4, "#1a1a1a");
  ctx.restore();
}

export function drawCode(ctx, x, y, time) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y) + Math.round(Math.sin(time * 4 + 1) * 2));
  px(ctx, -7, -6, 14, 12, "#10291c");
  px(ctx, -6, -5, 12, 10, "#163d28");
  px(ctx, -4, -3, 2, 6, "#b6ff6a");
  px(ctx, 2, -3, 2, 6, "#b6ff6a");
  px(ctx, -1, -1, 2, 2, "#e8ffe0");
  ctx.restore();
}

export function drawCoffee(ctx, x, y, time) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  px(ctx, -5, -4, 10, 8, "#f4f7fb");
  px(ctx, -4, -2, 8, 4, "#6b3a22");
  px(ctx, 5, -2, 3, 4, "#f4f7fb");
  const s = Math.sin(time * 5) > 0 ? 0 : 1;
  px(ctx, -1, -8 - s, 1, 2, "#d7dde6");
  px(ctx, 2, -9 - s, 1, 2, "#d7dde6");
  ctx.restore();
}

export function drawCheckpoint(ctx, x, y, time, got) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const glow = 0.35 + Math.sin(time * 5) * 0.15;
  ctx.globalAlpha = got ? 1 : glow + 0.4;
  px(ctx, -1, -28, 3, 28, "#d7dde8");
  px(ctx, -10, -30, 14, 10, got ? "#7dffa8" : "#8ecbff");
  px(ctx, -8, -28, 6, 6, "#102018");
  px(ctx, 0, -28, 2, 6, "#102018");
  ctx.restore();
}

export function drawExit(ctx, x, y, theme, time) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const pulse = Math.sin(time * 4) > 0;
  if (theme === "cyber") {
    px(ctx, -14, -52, 28, 52, "#14081f");
    px(ctx, -10, -48, 20, 40, pulse ? "#ff3bd4" : "#3dfff0");
    px(ctx, -6, -40, 12, 24, "#070014");
  } else if (theme === "server") {
    px(ctx, -16, -48, 32, 48, "#1c2836");
    px(ctx, -12, -44, 24, 28, pulse ? "#7dffa8" : "#143");
    px(ctx, -4, -16, 8, 16, "#0e141c");
  } else {
    px(ctx, -16, -52, 32, 52, "#6b442c");
    px(ctx, -12, -48, 24, 40, "#8d5b38");
    px(ctx, -8, -40, 16, 18, pulse ? "#b6ff6a" : "#163d28");
    px(ctx, 6, -22, 2, 2, "#ffd36a");
  }
  ctx.restore();
}

export function drawTerminal(ctx, x, y, time, used) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  px(ctx, -12, -36, 24, 36, "#242b36");
  px(ctx, -9, -32, 18, 14, used ? "#7dffa8" : Math.sin(time * 8) > 0 ? "#3dfff0" : "#16343a");
  px(ctx, -6, -14, 12, 3, "#10151c");
  px(ctx, -2, -8, 4, 8, "#10151c");
  ctx.restore();
}

export function drawBrace(ctx, x, y, open) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const c = "#f3fff6";
  if (open) {
    px(ctx, 1, -6, 4, 2, c);
    px(ctx, 0, -4, 2, 3, c);
    px(ctx, 1, -1, 3, 2, c);
    px(ctx, 0, 1, 2, 3, c);
    px(ctx, 1, 4, 4, 2, c);
  } else {
    px(ctx, 0, -6, 4, 2, c);
    px(ctx, 3, -4, 2, 3, c);
    px(ctx, 1, -1, 3, 2, c);
    px(ctx, 3, 1, 2, 3, c);
    px(ctx, 0, 4, 4, 2, c);
  }
  ctx.restore();
}

export function drawPortrait(ctx, who, time) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 48, 48);
  ctx.save();
  ctx.scale(2, 2);
  if (who === "bug") {
    px(ctx, 2, 4, 20, 16, "#3a1468");
    px(ctx, 6, 1, 12, 6, "#e23b4a");
    px(ctx, 4, 8, 16, 8, "#14081f");
    px(ctx, 7, 6, 10, 6, "#ff445c");
    px(ctx, 10, 8, 4, 3, "#1a0508");
    px(ctx, 1, 10, 3, 3, "#7dffa8");
    px(ctx, 20, 12, 3, 3, "#ff3bd4");
  } else if (who === "narrator") {
    px(ctx, 3, 4, 18, 14, "#20262e");
    px(ctx, 5, 6, 14, 9, Math.sin(time * 4) > 0 ? "#163d28" : "#10291c");
    px(ctx, 7, 8, 4, 2, "#b6ff6a");
    px(ctx, 12, 11, 5, 2, "#b6ff6a");
    px(ctx, 10, 18, 4, 3, "#3a414a");
    px(ctx, 7, 21, 10, 2, "#3a414a");
  } else {
    blit(ctx, [
      "..HHHHHHHH..",
      ".HHSSSSSSHH.",
      ".HSGGSSGGSH.",
      ".HSEESSEESH.",
      ".HSSSSSSSSH.",
      "..HDDDDDDH..",
      ".dDDZZZZDDd.",
      "..DDDDDDDD..",
    ].map((row) => row.padEnd(12, ".")), 6, 4);
    px(ctx, 16, 16, 4, 5, "#5a4030");
  }
  ctx.restore();
}

export function sergeyFrame(running, airborne, shootT, time) {
  if (airborne) return 4;
  if (shootT > 0) return 2;
  if (!running) return Math.sin(time * 3) > 0 ? 0 : 2;
  return Math.floor(time * 12) % 4;
}

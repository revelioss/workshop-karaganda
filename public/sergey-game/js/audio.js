// Generated WebAudio effects and a tiny looping motif. No samples, no network.

let ctx = null;
let master = null;
let musicGain = null;
let musicTimer = 0;
let musicStep = 0;
let themeName = "title";
let themeOn = false;
let muted = false;

const THEMES = {
  title: { bpm: 96, vol: 0.035, wave: "triangle", notes: [262, 330, 392, 494, 392, 330] },
  class: { bpm: 108, vol: 0.03, wave: "triangle", notes: [294, 370, 440, 554, 440, 370, 349, 294] },
  server: { bpm: 88, vol: 0.028, wave: "triangle", notes: [196, 247, 294, 247, 220, 196] },
  cyber: { bpm: 124, vol: 0.026, wave: "square", notes: [523, 659, 784, 880, 784, 659, 587, 523] },
  boss: { bpm: 138, vol: 0.03, wave: "square", notes: [110, 131, 110, 147, 110, 98, 110, 156] },
  peace: { bpm: 84, vol: 0.034, wave: "triangle", notes: [392, 494, 587, 698, 587, 494] },
};

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 2400;
    master.connect(filter);
    filter.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.8;
    musicGain.connect(master);
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function envGain(t, dur, vol) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  return g;
}

function tone(freq, dur, vol, type, slide) {
  if (muted) return;
  const a = ac();
  if (!a) return;
  const t = a.currentTime;
  const o = a.createOscillator();
  o.type = type || "square";
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  const g = envGain(t, dur, vol);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur, vol, freq) {
  if (muted) return;
  const a = ac();
  if (!a) return;
  const t = a.currentTime;
  const n = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, n, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = a.createBufferSource();
  src.buffer = buf;
  const filter = a.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq || 800;
  const g = a.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start(t);
}

function musicTick() {
  if (!themeOn || muted) return;
  const a = ac();
  if (!a || !musicGain) return;
  const theme = THEMES[themeName] || THEMES.title;
  const interval = 60 / theme.bpm / 2;
  const t = a.currentTime + 0.03;
  const f = theme.notes[musicStep % theme.notes.length];
  const o = a.createOscillator();
  o.type = theme.wave;
  o.frequency.setValueAtTime(f, t);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(theme.vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + interval * 0.9);
  o.connect(g);
  g.connect(musicGain);
  o.start(t);
  o.stop(t + interval);
  if (musicStep % 4 === 0) {
    const b = a.createOscillator();
    b.type = "sine";
    b.frequency.setValueAtTime(f / 2, t);
    const bg = a.createGain();
    bg.gain.setValueAtTime(theme.vol * 0.9, t);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + interval * 1.6);
    b.connect(bg);
    bg.connect(musicGain);
    b.start(t);
    b.stop(t + interval * 1.6);
  }
  musicStep += 1;
  musicTimer = window.setTimeout(musicTick, interval * 1000);
}

export const sfx = {
  unlock() {
    ac();
  },
  setMuted(v) {
    muted = v;
    if (muted) {
      window.clearTimeout(musicTimer);
      musicTimer = 0;
    } else if (themeOn) {
      this.music(themeName);
    }
  },
  music(name) {
    themeName = name || "title";
    themeOn = true;
    musicStep = 0;
    window.clearTimeout(musicTimer);
    musicTimer = 0;
    if (!muted) musicTick();
  },
  stop() {
    themeOn = false;
    window.clearTimeout(musicTimer);
    musicTimer = 0;
  },
  jump() {
    tone(520, 0.09, 0.05, "square", -280);
  },
  djump() {
    tone(740, 0.1, 0.05, "square", -220);
  },
  shoot() {
    tone(880, 0.05, 0.04, "square", 220);
    noise(0.04, 0.03, 1800);
  },
  hit() {
    noise(0.07, 0.06, 600);
    tone(180, 0.06, 0.04, "square", -80);
  },
  hurt() {
    tone(140, 0.16, 0.07, "sawtooth", -90);
    noise(0.12, 0.05, 300);
  },
  pickup() {
    tone(660, 0.06, 0.04, "square", 0);
    tone(880, 0.08, 0.04, "square", 0);
  },
  heal() {
    tone(523, 0.08, 0.045, "triangle", 0);
    tone(659, 0.09, 0.045, "triangle", 0);
    tone(784, 0.12, 0.045, "triangle", 0);
  },
  checkpoint() {
    tone(440, 0.08, 0.05, "square", 0);
    tone(660, 0.12, 0.05, "square", 0);
  },
  fanfare() {
    [523, 659, 784, 1046].forEach((f, i) => {
      window.setTimeout(() => tone(f, 0.14, 0.05, "square", 0), i * 90);
    });
  },
  victory() {
    [392, 523, 659, 784, 1046].forEach((f, i) => {
      window.setTimeout(() => tone(f, 0.18, 0.05, "triangle", 0), i * 110);
    });
  },
  ui() {
    tone(700, 0.04, 0.03, "square", 0);
  },
  phase() {
    tone(220, 0.12, 0.05, "sawtooth", 80);
    tone(110, 0.18, 0.04, "square", 0);
  },
};

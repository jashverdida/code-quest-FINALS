'use strict';
/* =========================================================
   CODE QUEST: The Loop Mountains
   A retro code-tracing quiz (C: if-else, switch, while,
   do-while, for, 1D arrays). Pure static HTML/CSS/JS.
   ========================================================= */

/* ============ CONFIG: edit these freely ============ */
const CONFIG = {
  // Checker key for Stage 1, 2, 3, 4, 5 (in that order)
  questionPasswords: ['EIJAY', 'EIJAY1', 'EIJAY2', 'EIJAY3', 'EIJAY4'],
  // Unlocks the free review on the results screen
  finalPassword: 'LOOPS',
  pointsPerQuestion: 10,
  storageKey: 'codequest-loop-mountains-v1',
};

/* ============ helpers ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tf = b => (b ? 'TRUE' : 'FALSE');
const norm = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().toUpperCase();
const fmtNote = s => esc(s)
  .replace(/\[\[(.+?)\]\]/g, '<b>$1</b>')
  .replace(/\bTRUE\b/g, '<span class="t-true">TRUE</span>')
  .replace(/\bFALSE\b/g, '<span class="t-false">FALSE</span>');

/* ============ sprites ============ */
const SPRITE_MAPS = {
  hero: {
    pal: { R: '#b13e53', K: '#1a1c2c', S: '#f2b08a', W: '#f4f4f4', B: '#3b5dc9', Y: '#ffcd75', D: '#29366f' },
    map: [
      '....RRRRR...',
      '...RRRRRRR..',
      '..RRRRRRRRRR',
      '...KKKKKK...',
      '..KSSSSSSK..',
      '..SSKSSKSS..',
      '..SSSSSSSS..',
      '...SSWWSS...',
      '..BBBBBBBB..',
      '.SBBYBBYBBS.',
      '.SBBBBBBBBS.',
      '...DDDDDD...',
      '...DD..DD...',
      '..KKK..KKK..',
    ],
  },
  flag: {
    pal: { W: '#f4f4f4', R: '#b13e53', K: '#1a1c2c', Y: '#ffcd75' },
    map: [
      'WRRRRR..',
      'WRRYRRRR',
      'WRRRRRR.',
      'WRRRR...',
      'W.......',
      'W.......',
      'W.......',
      'W.......',
      'W.......',
      'KK......',
    ],
  },
  star: {
    pal: { Y: '#ffcd75', O: '#ef7d57', W: '#f4f4f4' },
    map: [
      '.....Y.....',
      '....YWY....',
      '....YWY....',
      'YYYYYYYYYYY',
      '.YYWYYYYYO.',
      '..YYYYYYO..',
      '...YYYYO...',
      '..YYYYYYO..',
      '..YYO.YYO..',
      '.YYO...YYO.',
      '.YO.....YO.',
    ],
  },
  lock: {
    pal: { S: '#94b0c2', Y: '#ffcd75', O: '#ef7d57', K: '#1a1c2c' },
    map: [
      '...SSSS...',
      '..S....S..',
      '..S....S..',
      '..S....S..',
      'OYYYYYYYYO',
      'OYYYYYYYYO',
      'OYYYKKYYYO',
      'OYYYKKYYYO',
      'OYYYYKYYYO',
      'OYYYYKYYYO',
      'OYYYYYYYYO',
      'OOOOOOOOOO',
    ],
  },
};
const SPR = {};
for (const [name, { pal, map }] of Object.entries(SPRITE_MAPS)) {
  const c = document.createElement('canvas');
  c.width = map[0].length; c.height = map.length;
  const g = c.getContext('2d');
  map.forEach((row, y) => [...row].forEach((ch, x) => {
    if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); }
  }));
  SPR[name] = c.toDataURL();
}
const spriteImg = (name, cls = '') => `<img class="sprite ${cls}" src="${SPR[name]}" alt="">`;

/* ============ sound (tiny chiptune synth) ============ */
const SFX = {
  ctx: null,
  on: true,
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { try { this.ctx = new AC(); } catch (e) { this.ctx = null; } }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  tone(f, d, { type = 'square', vol = 0.05, delay = 0, slide = null } = {}) {
    if (!this.on) return;
    this.ensure();
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + d + 0.03);
  },
  blip() { this.tone(880, 0.06); },
  select() { this.tone(660, 0.06); this.tone(990, 0.08, { delay: 0.06 }); },
  step() { this.tone(440, 0.04, { vol: 0.025 }); },
  type() { this.tone(1100 + Math.random() * 300, 0.015, { vol: 0.01 }); },
  print() { this.tone(1568, 0.05, { vol: 0.02 }); },
  coin() { this.tone(988, 0.08); this.tone(1319, 0.3, { delay: 0.08 }); },
  bad() { this.tone(220, 0.18, { type: 'sawtooth', vol: 0.06 }); this.tone(147, 0.4, { type: 'sawtooth', vol: 0.06, delay: 0.17 }); },
  deny() { this.tone(180, 0.1); this.tone(180, 0.12, { delay: 0.15 }); },
  jump() { this.tone(300, 0.16, { slide: 900 }); },
  start() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.12, { delay: i * 0.09 })); },
  wipe() { this.tone(400, 0.35, { slide: 80, type: 'triangle', vol: 0.06 }); },
  tf(b) { b ? (this.tone(784, 0.07, { vol: 0.04 }), this.tone(1175, 0.1, { vol: 0.04, delay: 0.07 })) : this.tone(196, 0.16, { vol: 0.045 }); },
  tick() { this.tone(1800, 0.02, { vol: 0.02 }); },
  fanfare() {
    const n = [523, 523, 523, 659, 784, 659, 784, 1047];
    const d = [0.1, 0.1, 0.1, 0.2, 0.1, 0.1, 0.1, 0.55];
    let t = 0;
    n.forEach((f, i) => {
      this.tone(f, d[i], { delay: t, vol: 0.05 });
      this.tone(f / 2, d[i], { delay: t, type: 'triangle', vol: 0.07 });
      t += d[i] + 0.02;
    });
  },
};

/* ============ pixel landscape background ============ */
const BG = (() => {
  const cv = $('#bg'), ctx = cv.getContext('2d');
  const H = 180, TW = 320;
  let W = 320, sky = null, layers = [], clouds = [], birds = [], last = 0;
  const t0 = performance.now();
  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const rng = seed => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function disc(g, cx, cy, r, col) {
    g.fillStyle = col;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + r * 0.6) g.fillRect(cx + dx, cy + dy, 1, 1);
  }

  function buildSky() {
    const c = canvas(W, H), g = c.getContext('2d');
    const img = g.createImageData(W, H);
    const bands = ['#3b5dc9', '#41a6f6', '#73eff7', '#c9f7f2'].map(hex);
    for (let y = 0; y < H; y++) {
      const t = Math.min(1, y / (H * 0.78)) * (bands.length - 1);
      const b = Math.floor(t), f = t - b;
      for (let x = 0; x < W; x++) {
        const th = (BAYER[y & 3][x & 3] + 0.5) / 16;
        const col = bands[Math.min(bands.length - 1, b + (f > th ? 1 : 0))];
        const k = (y * W + x) * 4;
        img.data[k] = col[0]; img.data[k + 1] = col[1]; img.data[k + 2] = col[2]; img.data[k + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    // sun with dithered glow
    const sx = Math.round(W * 0.8), sy = 36;
    g.fillStyle = '#ffcd75';
    for (let dy = -24; dy <= 24; dy++) for (let dx = -24; dx <= 24; dx++) {
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > 15 && d < 24) {
        const th = (BAYER[(sy + dy) & 3][(sx + dx) & 3] + 0.5) / 16;
        if ((24 - d) / 9 * 0.55 > th) g.fillRect(sx + dx, sy + dy, 1, 1);
      }
    }
    disc(g, sx, sy, 14, '#ef7d57');
    disc(g, sx, sy, 13, '#ffcd75');
    disc(g, sx - 3, sy - 3, 6, '#fff1c9');
    return c;
  }

  function ridge(rnd, base, terms) {
    const ph = terms.map(() => rnd() * Math.PI);
    const h = new Array(TW);
    for (let x = 0; x < TW; x++) {
      let v = 0;
      terms.forEach((t, i) => { v += t.a * Math.pow(1 - Math.abs(Math.sin(Math.PI * t.k * x / TW + ph[i])), t.p || 1.2); });
      h[x] = Math.round(base - v);
    }
    return h;
  }

  function mountainLayer(seed, base, terms, col, shade, snowLine, snow, snowShade) {
    const rnd = rng(seed), h = ridge(rnd, base, terms);
    const c = canvas(TW, H), g = c.getContext('2d');
    for (let x = 0; x < TW; x++) {
      const top = h[x];
      const right = h[(x + 1) % TW] > h[(x - 1 + TW) % TW]; // descending to the right = shadow side
      g.fillStyle = right ? shade : col;
      g.fillRect(x, top, 1, H - top);
      if (snow && top < snowLine) {
        const jag = ((x * 7) % 5) - 2 + ((x * 13) % 3);
        const bottom = snowLine + jag;
        g.fillStyle = right ? snowShade : snow;
        g.fillRect(x, top, 1, Math.max(1, bottom - top));
      }
    }
    return c;
  }

  function hillsLayer(seed) {
    const rnd = rng(seed);
    const h = ridge(rnd, 162, [{ k: 2, a: 16, p: 0.7 }, { k: 5, a: 7, p: 0.8 }]);
    const c = canvas(TW, H), g = c.getContext('2d');
    for (let x = 0; x < TW; x++) {
      const right = h[(x + 1) % TW] > h[(x - 1 + TW) % TW];
      g.fillStyle = right ? '#2a9a58' : '#38b764';
      g.fillRect(x, h[x], 1, H - h[x]);
      g.fillStyle = '#5fcf6f';
      if (!right) g.fillRect(x, h[x], 1, 1);
    }
    // pine trees
    const trees = [];
    for (let i = 0; i < 30; i++) trees.push({ x: Math.floor(rnd() * TW), s: 9 + Math.floor(rnd() * 12) });
    trees.sort((a, b) => a.s - b.s);
    trees.forEach(({ x, s }) => {
      for (const ox of [0, -TW, TW]) pine(g, x + ox, h[x] + 3, s);
    });
    return c;
  }

  function pine(g, x, baseY, size) {
    const tiers = 3, th = Math.ceil(size / tiers);
    g.fillStyle = '#5d275d';
    g.fillRect(x, baseY - 2, 1, 3);
    for (let t = 0; t < tiers; t++) {
      const tierBase = baseY - 2 - t * (th - 2);
      for (let r = 0; r < th; r++) {
        const w = Math.max(0, (th - r) - t);
        const y = tierBase - r;
        g.fillStyle = '#257179';
        g.fillRect(x - w, y, w * 2 + 1, 1);
        g.fillStyle = '#1b5a60';
        g.fillRect(x + 1, y, w, 1);
      }
    }
    g.fillStyle = '#38b764';
    g.fillRect(x - 1, baseY - 2 - (tiers - 1) * (th - 2) - th + 2, 1, 2);
  }

  function groundLayer(seed) {
    const rnd = rng(seed);
    const h = ridge(rnd, 174, [{ k: 4, a: 4, p: 0.8 }, { k: 9, a: 2, p: 0.8 }]);
    const c = canvas(TW, H), g = c.getContext('2d');
    for (let x = 0; x < TW; x++) {
      g.fillStyle = '#38b764'; g.fillRect(x, h[x], 1, H - h[x]);
      g.fillStyle = '#a7f070'; g.fillRect(x, h[x], 1, 2);
      for (let y = h[x] + 3; y < H; y++) if (BAYER[y & 3][x & 3] < 3) { g.fillStyle = '#257179'; g.fillRect(x, y, 1, 1); }
      if (rnd() < 0.25) { g.fillStyle = '#a7f070'; g.fillRect(x, h[x] - 1 - Math.floor(rnd() * 2), 1, 1); }
    }
    for (let i = 0; i < 26; i++) {
      const x = Math.floor(rnd() * TW), col = ['#ffcd75', '#f4f4f4', '#ef7d57', '#b13e53'][i % 4];
      g.fillStyle = '#257179'; g.fillRect(x, h[x] - 2, 1, 2);
      g.fillStyle = col; g.fillRect(x - 1, h[x] - 3, 3, 1); g.fillRect(x, h[x] - 4, 1, 3);
      g.fillStyle = '#ffcd75'; g.fillRect(x, h[x] - 3, 1, 1);
    }
    return c;
  }

  function cloudSprite(rnd, w) {
    const h = Math.max(8, Math.round(w * 0.42));
    const c = canvas(w, h), g = c.getContext('2d');
    const n = 4 + Math.floor(rnd() * 3), blobs = [];
    for (let i = 0; i < n; i++) {
      const r = h * (0.32 + rnd() * 0.3);
      blobs.push({ x: w * (0.18 + 0.64 * i / (n - 1)), y: h - r * 0.9, r });
    }
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w; x++) {
      if (blobs.some(b => (x - b.x) ** 2 + (y - b.y) ** 2 <= b.r * b.r)) {
        g.fillStyle = y > h * 0.68 ? '#c7e3ee' : '#f4f4f4';
        g.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }

  function init() {
    layers = [
      { c: mountainLayer(7, 128, [{ k: 2, a: 46, p: 1.3 }, { k: 5, a: 14 }, { k: 11, a: 5 }], '#94b0c2', '#7f9ab0', 86, '#f4f4f4', '#cfe0ea'), speed: 2 },
      { c: mountainLayer(21, 146, [{ k: 3, a: 50, p: 1.25 }, { k: 7, a: 15 }, { k: 13, a: 6 }], '#566c86', '#333c57', 102, '#f4f4f4', '#94b0c2'), speed: 5 },
      { c: hillsLayer(99), speed: 11 },
      { c: groundLayer(5), speed: 22 },
    ];
    const rnd = rng(42);
    clouds = [];
    for (let i = 0; i < 9; i++) {
      const w = 26 + Math.floor(rnd() * 46);
      clouds.push({ img: cloudSprite(rnd, w), x: rnd() * 640, y: 8 + Math.floor(rnd() * 62), v: 2 + w / 18 + rnd() * 2 });
    }
    birds = [0, 1, 2].map(i => ({ x: -20 - i * 14, y: 52 + i * 5, v: 14 + i, ph: i }));
    resize();
    addEventListener('resize', resize);
    requestAnimationFrame(frame);
  }

  function resize() {
    W = Math.max(240, Math.ceil(H * innerWidth / innerHeight));
    cv.width = W; cv.height = H;
    sky = buildSky();
  }

  const BIRD = [['K...K', '.K.K.', '..K..'], ['.....', 'KK.KK', '..K..']];
  function frame(now) {
    requestAnimationFrame(frame);
    if (now - last < 33) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const t = Math.max(0, (now - t0) / 1000);
    ctx.drawImage(sky, 0, 0);
    clouds.forEach(c => {
      c.x -= c.v * dt;
      if (c.x < -c.img.width) c.x = W + Math.random() * 60;
      ctx.drawImage(c.img, Math.round(c.x), c.y);
    });
    layers.forEach((L, li) => {
      const off = Math.floor((t * L.speed) % TW);
      for (let x = -off; x < W; x += TW) ctx.drawImage(L.c, x, 0);
      if (li === 1) drawBirds(t, dt);
    });
  }
  function drawBirds(t, dt) {
    ctx.fillStyle = '#1a1c2c';
    birds.forEach(b => {
      b.x += b.v * dt;
      if (b.x > W + 20) b.x = -30 - Math.random() * 120;
      const fr = BIRD[Math.floor(t * 4 + b.ph) % 2];
      const by = Math.round(b.y + Math.sin(t * 1.5 + b.ph) * 3);
      fr.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'K') ctx.fillRect(Math.round(b.x) + x, by + y, 1, 1); }));
    });
  }
  return { init };
})();

/* ============ trace engine ============ */
class Tracer {
  constructor() {
    this.vars = {}; this.arr = null; this.out = ''; this.steps = [];
    this.changed = new Set(); this.arrChanged = new Set(); this.printed = '';
  }
  set(name, val) { this.vars[name] = val; this.changed.add(name); }
  setA(i, val) { this.arr[i] = val; this.arrChanged.add(i); }
  print(s) { this.out += s; this.printed += s; }
  step(label, note, extra = {}) {
    this.steps.push({
      label, note,
      vars: { ...this.vars },
      arr: this.arr ? [...this.arr] : null,
      out: this.out,
      printed: this.printed,
      changed: [...this.changed],
      arrChanged: [...this.arrChanged],
      read: [],
      ...extra,
    });
    this.changed.clear(); this.arrChanged.clear(); this.printed = '';
  }
}

/* ============ the 5 questions ============
   Lines ending in "@@label" are tagged so trace steps can point at them.
   The run() functions mirror the C code exactly, so the expected output
   is computed from the same trace students watch. */
const QUESTIONS = [
  {
    name: 'IF-ELSE MEADOW',
    topic: 'If / Else-If / Else',
    tip: 'In an if / else-if / else chain, only ONE branch runs: the first one whose condition is TRUE.',
    src: `
#include <stdio.h>

int main() {                          @@main
    int a = 12, b = 5;                @@decl
    if (a > 10 && b < 5) {            @@if1
        printf("A");                  @@pA
    } else if (a % b == 2) {          @@elif
        printf("B");                  @@pB
        a = a - b;                    @@sub
    } else {
        printf("C");                  @@pC
    }
    if (a < 10)                       @@if2
        printf("%d", a + b);          @@p1
    else                              @@else2
        printf("%d", a - b);          @@p2
    return 0;                         @@ret
}`,
    run(T) {
      T.step('main', 'The program starts inside main().');
      let a = 12, b = 5;
      T.set('a', a); T.set('b', b);
      T.step('decl', 'Create two int variables in memory: [[a = 12]] and [[b = 5]].');
      const p = a > 10, q = b < 5;
      T.step('if1', `IF (a > 10 && b < 5) → (${a} > 10 is ${tf(p)}) && (${b} < 5 is ${tf(q)}) → ${tf(p && q)}. Skip this block.`, { cond: p && q });
      if (p && q) {
        T.print('A'); T.step('pA', 'printf prints [[A]].');
      } else {
        const r = a % b, c = r === 2;
        T.step('elif', `ELSE IF (a % b == 2) → ${a} % ${b} = ${r} (the remainder) → ${r} == 2 is ${tf(c)}. Enter this block!`, { cond: c });
        if (c) {
          T.print('B'); T.step('pB', 'printf("B") prints [[B]] on the screen. No space, no newline.');
          a = a - b; T.set('a', a);
          T.step('sub', `a = a - b → ${a + b} - ${b} = [[${a}]]. The value of a is overwritten.`);
        } else {
          T.print('C'); T.step('pC', 'printf prints [[C]].');
        }
      }
      const d = a < 10;
      T.step('if2', `IF (a < 10) → a is now ${a}, so ${a} < 10 is ${tf(d)}.`, { cond: d });
      if (d) {
        T.print(String(a + b));
        T.step('p1', `printf("%d", a + b) → ${a} + ${b} = [[${a + b}]]. It prints right after the B!`);
      } else {
        T.step('else2', 'Condition is FALSE → jump to else.');
        T.print(String(a - b)); T.step('p2', `printf prints a - b = [[${a - b}]].`);
      }
      T.step('ret', `return 0; → The program ends. Final output: [[${T.out}]]`, { end: true });
    },
  },
  {
    name: 'SWITCH RIVER',
    topic: 'Switch Case + While Loop',
    tip: 'Check every case for a break. With no break, the code keeps FALLING THROUGH into the next case!',
    src: `
#include <stdio.h>

int main() {                          @@main
    int n = 1, total = 0;             @@decl
    while (n <= 4) {                  @@while
        switch (n) {                  @@switch
            case 1: total += 5;       @@c1
            case 2: total += 3;       @@c2
                    break;            @@b2
            case 3: total *= 2;       @@c3
                    break;            @@b3
            default: total -= 1;      @@def
        }
        printf("%d ", total);         @@pr
        n++;                          @@inc
    }
    return 0;                         @@ret
}`,
    run(T) {
      T.step('main', 'The program starts inside main().');
      let n = 1, total = 0;
      T.set('n', n); T.set('total', total);
      T.step('decl', 'Create [[n = 1]] (the loop counter) and [[total = 0]].');
      for (;;) {
        const c = n <= 4;
        T.step('while', `WHILE (n <= 4) → ${n} <= 4 is ${tf(c)}` + (c ? ' → run the loop body.' : ' → exit the loop.'), { cond: c });
        if (!c) break;
        const target = n === 1 ? 'case 1' : n === 2 ? 'case 2' : n === 3 ? 'case 3' : 'default (no case 4 exists)';
        T.step('switch', `SWITCH (n) → n is ${n} → jump to [[${target}]].`);
        if (n === 1 || n === 2) {
          let fell = false;
          if (n === 1) {
            const o = total; total += 5; T.set('total', total);
            T.step('c1', `case 1: total += 5 → ${o} + 5 = [[${total}]].`);
            fell = true;
          }
          const o = total; total += 3; T.set('total', total);
          T.step('c2', (fell ? 'NO break after case 1, so it FALLS THROUGH! ' : '') + `case 2: total += 3 → ${o} + 3 = [[${total}]].`);
          T.step('b2', 'break; → jump out of the switch.');
        } else if (n === 3) {
          const o = total; total *= 2; T.set('total', total);
          T.step('c3', `case 3: total *= 2 → ${o} * 2 = [[${total}]].`);
          T.step('b3', 'break; → jump out of the switch.');
        } else {
          const o = total; total -= 1; T.set('total', total);
          T.step('def', `default: total -= 1 → ${o} - 1 = [[${total}]]. End of switch.`);
        }
        T.print(total + ' ');
        T.step('pr', `printf("%d ", total) → prints [[${total}]] followed by a space.`);
        const o = n; n++; T.set('n', n);
        T.step('inc', `n++ → n goes from ${o} to [[${n}]]. Back to the while check.`);
      }
      T.step('ret', `return 0; → The program ends. Final output: [[${T.out.trim()}]]`, { end: true });
    },
  },
  {
    name: 'DO-WHILE CAVES',
    topic: 'Do-While Loop',
    tip: 'A do-while runs its body FIRST, then checks. In C, int / int throws away the decimal part.',
    src: `
#include <stdio.h>

int main() {                          @@main
    int num = 1234, sum = 0, digit;   @@decl
    do {                              @@do
        digit = num % 10;             @@dig
        sum = sum + digit;            @@sum
        printf("%d", digit);          @@pr
        num = num / 10;               @@div
    } while (num > 0);                @@while
    printf(" %d", sum);               @@pr2
    return 0;                         @@ret
}`,
    run(T) {
      T.step('main', 'The program starts inside main().');
      let num = 1234, sum = 0, digit;
      T.set('num', num); T.set('sum', sum); T.set('digit', undefined);
      T.step('decl', 'Create [[num = 1234]], [[sum = 0]], and digit (not set yet, so it holds garbage: ?).');
      let first = true;
      do {
        T.step('do', first ? 'DO: a do-while enters the body FIRST without checking anything.' : 'Back to the top of the do block.');
        first = false;
        digit = num % 10; T.set('digit', digit);
        T.step('dig', `digit = num % 10 → ${num} % 10 = [[${digit}]] (the last digit).`);
        const o = sum; sum = sum + digit; T.set('sum', sum);
        T.step('sum', `sum = sum + digit → ${o} + ${digit} = [[${sum}]].`);
        T.print(String(digit));
        T.step('pr', `printf("%d", digit) → prints [[${digit}]] (no space after it!).`);
        const on = num; num = Math.trunc(num / 10); T.set('num', num);
        T.step('div', `num = num / 10 → ${on} / 10 = [[${num}]] (integer division drops the decimal).`);
        const c = num > 0;
        T.step('while', `WHILE (num > 0) → ${num} > 0 is ${tf(c)}` + (c ? ' → go again!' : ' → leave the loop.'), { cond: c });
      } while (num > 0);
      T.print(' ' + sum);
      T.step('pr2', `printf(" %d", sum) → prints a space, then [[${sum}]].`);
      T.step('ret', `return 0; → The program ends. Final output: [[${T.out}]]`, { end: true });
    },
  },
  {
    name: 'FOR-LOOP FOREST',
    topic: 'Nested For Loops',
    tip: 'The inner loop restarts every time the outer loop runs, and j starts from the CURRENT value of i.',
    src: `
#include <stdio.h>

int main() {                          @@main
    int i, j, count = 0;              @@decl
    for (i = 1; i <= 3; i++) {        @@fi
        for (j = i; j <= 3; j++) {    @@fj
            count += j;               @@add
        }
        printf("%d ", count);         @@pr
    }
    return 0;                         @@ret
}`,
    run(T) {
      T.step('main', 'The program starts inside main().');
      let i, j, count = 0;
      T.set('i', undefined); T.set('j', undefined); T.set('count', 0);
      T.step('decl', 'Create i and j (no values yet: ?) and [[count = 0]].');
      i = 1; T.set('i', i);
      T.step('fi', 'OUTER FOR, initialize: [[i = 1]]. This part runs only once.');
      for (;;) {
        const c = i <= 3;
        T.step('fi', `OUTER check: i <= 3 → ${i} <= 3 is ${tf(c)}` + (c ? '.' : ' → the outer loop ends.'), { cond: c });
        if (!c) break;
        j = i; T.set('j', j);
        T.step('fj', `INNER FOR, initialize: j = i → [[j = ${j}]].`);
        for (;;) {
          const cj = j <= 3;
          T.step('fj', `INNER check: j <= 3 → ${j} <= 3 is ${tf(cj)}` + (cj ? '.' : ' → the inner loop ends.'), { cond: cj });
          if (!cj) break;
          const o = count; count += j; T.set('count', count);
          T.step('add', `count += j → ${o} + ${j} = [[${count}]].`);
          j++; T.set('j', j);
          T.step('fj', `INNER update: j++ → [[j = ${j}]].`);
        }
        T.print(count + ' ');
        T.step('pr', `printf("%d ", count) → prints [[${count}]] and a space.`);
        i++; T.set('i', i);
        T.step('fi', `OUTER update: i++ → [[i = ${i}]].`);
      }
      T.step('ret', `return 0; → The program ends. Final output: [[${T.out.trim()}]]`, { end: true });
    },
  },
  {
    name: 'ARRAY PEAK',
    topic: '1D Arrays + For + If',
    tip: 'Array indexes start at 0. The first loop CHANGES the array, and the second loop sees those changes.',
    src: `
#include <stdio.h>

int main() {                                  @@main
    int arr[6] = {4, 9, 2, 7, 5, 1};          @@decl
    int i, temp;                              @@decl2
    for (i = 0; i < 3; i++) {                 @@f1
        temp = arr[i];                        @@t1
        arr[i] = arr[5 - i];                  @@t2
        arr[5 - i] = temp;                    @@t3
    }
    for (i = 0; i < 6; i++) {                 @@f2
        if (arr[i] % 2 == 1)                  @@if
            arr[i] = arr[i] * 2;              @@dbl
        printf("%d ", arr[i]);                @@pr
    }
    return 0;                                 @@ret
}`,
    arrName: 'arr',
    run(T) {
      T.step('main', 'The program starts inside main().');
      T.arr = [4, 9, 2, 7, 5, 1];
      T.arr.forEach((_, k) => T.arrChanged.add(k));
      T.step('decl', 'Create array [[arr]] with 6 slots, index 0 to 5: {4, 9, 2, 7, 5, 1}.');
      const arr = T.arr;
      let i, temp;
      T.set('i', undefined); T.set('temp', undefined);
      T.step('decl2', 'Create i and temp (no values yet: ?).');
      i = 0; T.set('i', i);
      T.step('f1', 'FIRST FOR, initialize: [[i = 0]].');
      for (;;) {
        const c = i < 3;
        T.step('f1', `Check i < 3 → ${i} < 3 is ${tf(c)}` + (c ? '.' : ` → loop ends. The array is now REVERSED: {${arr.join(', ')}}.`), { cond: c });
        if (!c) break;
        temp = arr[i]; T.set('temp', temp);
        T.step('t1', `temp = arr[${i}] → [[temp = ${temp}]] (saved so it isn't lost).`, { read: [i] });
        const k = 5 - i;
        T.setA(i, arr[k]);
        T.step('t2', `arr[i] = arr[5 - i] → arr[${i}] = arr[${k}] = [[${arr[k]}]].`, { read: [k] });
        T.setA(k, temp);
        T.step('t3', `arr[5 - i] = temp → arr[${k}] = [[${temp}]]. Slots ${i} and ${k} are SWAPPED!`);
        i++; T.set('i', i);
        T.step('f1', `Update: i++ → [[i = ${i}]].`);
      }
      i = 0; T.set('i', i);
      T.step('f2', 'SECOND FOR, initialize: [[i = 0]]. Now we walk through the reversed array.');
      for (;;) {
        const c = i < 6;
        T.step('f2', `Check i < 6 → ${i} < 6 is ${tf(c)}` + (c ? '.' : ' → loop ends.'), { cond: c });
        if (!c) break;
        const v = arr[i], odd = v % 2 === 1;
        T.step('if', `IF (arr[${i}] % 2 == 1) → ${v} % 2 = ${v % 2} → ${tf(odd)}` + (odd ? ' (odd number).' : ' (even, skip the doubling).'), { cond: odd, read: [i] });
        if (odd) {
          T.setA(i, v * 2);
          T.step('dbl', `arr[${i}] = arr[${i}] * 2 → ${v} * 2 = [[${v * 2}]].`);
        }
        T.print(arr[i] + ' ');
        T.step('pr', `printf("%d ", arr[${i}]) → prints [[${arr[i]}]] and a space.`, { read: [i] });
        i++; T.set('i', i);
        T.step('f2', `Update: i++ → [[i = ${i}]].`);
      }
      T.step('ret', `return 0; → The program ends. Final output: [[${T.out.trim()}]]`, { end: true });
    },
  },
];

function parseCode(src) {
  const lines = [], labels = {};
  src.replace(/^\n/, '').replace(/\s+$/, '').split('\n').forEach((raw, i) => {
    const m = raw.match(/\s*@@(\w+)\s*$/);
    if (m) { labels[m[1]] = i; raw = raw.slice(0, m.index); }
    lines.push(raw.replace(/\s+$/, ''));
  });
  return { lines, labels };
}
QUESTIONS.forEach(q => {
  Object.assign(q, parseCode(q.src));
  const T = new Tracer();
  q.run(T);
  q.steps = T.steps;
  q.expected = T.out;
  q.hasArr = T.steps.some(s => s.arr);
  q.steps.forEach(s => {
    if (!(s.label in q.labels)) console.error('Missing code label:', s.label);
    s.line = q.labels[s.label];
  });
});

/* ============ code rendering ============ */
const KW = new Set(['int', 'return', 'if', 'else', 'switch', 'case', 'default', 'break', 'while', 'do', 'for']);
function hlLine(line) {
  if (/^\s*#/.test(line)) return `<span class="t-pre">${esc(line)}</span>`;
  let out = '', m;
  const re = /("(?:[^"\\]|\\.)*")|([A-Za-z_]\w*)|(\d+)|(\s+)|([^\sA-Za-z_\d"]+)/g;
  while ((m = re.exec(line))) {
    if (m[1]) out += `<span class="t-str">${esc(m[1]).replace(/%d/g, '<span class="t-fmt">%d</span>')}</span>`;
    else if (m[2]) out += KW.has(m[2]) ? `<span class="t-kw">${m[2]}</span>`
      : (m[2] === 'printf' || m[2] === 'main') ? `<span class="t-fn">${m[2]}</span>`
      : `<span class="t-id">${m[2]}</span>`;
    else if (m[3]) out += `<span class="t-num">${m[3]}</span>`;
    else if (m[4]) out += m[4];
    else out += `<span class="t-op">${esc(m[5])}</span>`;
  }
  return out;
}
function codeHTML(q, tracing = false) {
  return `<div class="code${tracing ? ' tracing' : ''}">
    <div class="code-bar"><span class="cb-arrow"></span><span class="cb-chip"></span></div>
    ${q.lines.map((l, i) => `<div class="ln" data-i="${i}"><span class="gut">${i + 1}</span><span class="src">${hlLine(l) || ' '}</span><span class="hits"></span></div>`).join('')}
  </div>`;
}

/* ============ state (saved per browser) ============ */
const blankState = () => ({
  team: '', idx: 0, phase: 'title',
  answers: QUESTIONS.map(() => null),
  checked: QUESTIONS.map(() => false),
  finalUnlocked: false,
});
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(CONFIG.storageKey));
    if (s && s.team && Array.isArray(s.answers) && s.answers.length === QUESTIONS.length) return s;
  } catch (e) { /* ignore */ }
  return null;
}
function save() { try { localStorage.setItem(CONFIG.storageKey, JSON.stringify(S)); } catch (e) { /* ignore */ } }
function clearSave() { try { localStorage.removeItem(CONFIG.storageKey); } catch (e) { /* ignore */ } }
let S = load() || blankState();
const isCorrect = i => S.answers[i] != null && norm(S.answers[i]) === norm(QUESTIONS[i].expected);

/* ============ fx ============ */
function burst(x, y, { n = 26, kind = 'coin' } = {}) {
  const fx = $('#fx');
  const colors = ['#ffcd75', '#a7f070', '#73eff7', '#ef7d57', '#f4f4f4', '#b13e53'];
  for (let k = 0; k < n; k++) {
    const el = document.createElement('div');
    el.className = kind;
    if (kind === 'confetti') el.style.background = colors[k % colors.length];
    el.style.left = x + 'px'; el.style.top = y + 'px';
    fx.appendChild(el);
    const vx = (Math.random() - 0.5) * 700, vy = -(250 + Math.random() * 450), g = 1100, spin = Math.random() < 0.5 ? -1 : 1;
    const dur = 1100 + Math.random() * 500, frames = [];
    for (let f = 0; f <= 12; f++) {
      const t = (f / 12) * dur / 1000;
      frames.push({
        transform: `translate(${vx * t}px, ${vy * t + 0.5 * g * t * t}px) rotate(${spin * f * 40}deg)`,
        opacity: f > 9 ? 1 - (f - 9) / 3 : 1,
      });
    }
    el.animate(frames, { duration: dur, easing: 'linear' }).onfinish = () => el.remove();
  }
}
function floatBig(x, y, text) {
  const el = document.createElement('div');
  el.className = 'float-big'; el.textContent = text;
  el.style.left = x + 'px'; el.style.top = y + 'px';
  $('#fx').appendChild(el);
  el.animate([
    { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 },
    { transform: 'translate(-50%,-80%) scale(1.3)', opacity: 1, offset: 0.25 },
    { transform: 'translate(-50%,-180%) scale(1)', opacity: 0 },
  ], { duration: 1500, easing: 'steps(12)' }).onfinish = () => el.remove();
}
function shake(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
function floatTag(host, text) {
  if (!text) return;
  const t = document.createElement('div');
  t.className = 'float-tag'; t.textContent = text;
  host.appendChild(t);
  setTimeout(() => t.remove(), 1000);
}
function centerOf(el) { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }

function typeHTML(el, html, animate, speed = 16) {
  if (el._tw) { clearInterval(el._tw); el._tw = null; }
  el.innerHTML = html;
  if (!animate) return;
  const nodes = [];
  const walk = n => n.childNodes.forEach(c => (c.nodeType === 3 ? nodes.push(c) : walk(c)));
  walk(el);
  const full = nodes.map(n => n.nodeValue);
  nodes.forEach(n => (n.nodeValue = ''));
  const caret = document.createElement('span'); caret.className = 'caret'; el.appendChild(caret);
  let ni = 0, ci = 0;
  el._tw = setInterval(() => {
    for (let k = 0; k < 2; k++) {
      if (ni >= nodes.length) { clearInterval(el._tw); el._tw = null; caret.remove(); return; }
      ci++;
      nodes[ni].nodeValue = full[ni].slice(0, ci);
      if (ci >= full[ni].length) { ni++; ci = 0; }
    }
    if (Math.random() < 0.3) SFX.type();
  }, speed);
}

/* wipe transition */
(function buildWipe() {
  const w = $('#wipe');
  for (let r = 0; r < 9; r++) for (let c = 0; c < 16; c++) {
    const i = document.createElement('i');
    i.style.setProperty('--d', ((c + r) * 12) + 'ms');
    w.appendChild(i);
  }
})();
let wiping = false;
function wipe(mid) {
  if (wiping) return;
  wiping = true;
  const w = $('#wipe');
  SFX.wipe();
  w.classList.add('on');
  setTimeout(() => {
    mid && mid();
    window.scrollTo(0, 0);
    requestAnimationFrame(() => { w.classList.remove('on'); setTimeout(() => (wiping = false), 520); });
  }, 540);
}

function stageBanner(i) {
  const el = document.createElement('div');
  el.className = 'stage-banner';
  el.innerHTML = `<div class="sb-top">STAGE ${i + 1} / ${QUESTIONS.length}</div><div class="sb-name">${QUESTIONS[i].name}</div><div class="sb-topic">${QUESTIONS[i].topic}</div>`;
  document.body.appendChild(el);
  SFX.start();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 450); }, 1500);
}

/* modal */
function modal({ title, html, buttons, color = 'gold' }) {
  return new Promise(res => {
    const back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = `<section class="panel ${color} modal">
      <div class="panel-title"><span>${title}</span><span class="dots"><i></i><i></i><i></i></span></div>
      <div class="m-body">${html}</div>
      <div class="m-btns">${buttons.map((b, k) => `<button class="btn ${b.cls || ''}" data-k="${k}">${b.label}</button>`).join('')}</div>
    </section>`;
    $('#modal-root').appendChild(back);
    SFX.blip();
    const done = v => { document.removeEventListener('keydown', onKey, true); back.remove(); res(v); };
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } };
    document.addEventListener('keydown', onKey, true);
    $$('button', back).forEach(btn => (btn.onclick = () => { SFX.select(); done(buttons[+btn.dataset.k].value); }));
    setTimeout(() => { const f = $('button', back); if (f) f.focus(); }, 150);
  });
}

/* ============ HUD ============ */
const stage = $('#stage');
function buildHud() {
  const path = $('#hud-path');
  path.innerHTML = `<div class="track"></div>` +
    QUESTIONS.map((_, k) => `<div class="flag" style="left:${10 + k * 20}%" data-k="${k}"><img class="sprite" src="${SPR.flag}" alt=""><span>${k + 1}</span></div>`).join('') +
    `<img class="sprite walker" id="walker" src="${SPR.hero}" alt="" style="left:10%">`;
  $$('[data-sprite]').forEach(img => (img.src = SPR[img.dataset.sprite]));
  const btn = $('#snd-btn');
  try { SFX.on = localStorage.getItem('cq-snd') !== 'off'; } catch (e) { /* ignore */ }
  btn.textContent = SFX.on ? 'SND:ON' : 'SND:OFF';
  btn.onclick = () => {
    SFX.on = !SFX.on;
    btn.textContent = SFX.on ? 'SND:ON' : 'SND:OFF';
    try { localStorage.setItem('cq-snd', SFX.on ? 'on' : 'off'); } catch (e) { /* ignore */ }
    SFX.blip();
  };
}
function updateHud() {
  $('#hud').classList.toggle('hidden', S.phase === 'title');
  $('#hud-name').textContent = S.team || '---';
  const done = S.phase === 'results';
  $('#hud-stage').textContent = done ? 'CLEAR!' : `${S.idx + 1}/${QUESTIONS.length}`;
  $$('#hud-path .flag').forEach(f => {
    const k = +f.dataset.k;
    f.classList.toggle('done', S.answers[k] != null);
    f.classList.toggle('now', !done && k === S.idx);
  });
  const w = $('#walker');
  const left = done ? 96 : 10 + S.idx * 20;
  if (w && w.style.left !== left + '%') {
    w.style.left = left + '%';
    w.classList.remove('hop'); void w.offsetWidth; w.classList.add('hop');
  }
}

/* ============ screens ============ */
function letters(text) {
  return [...text].map((ch, i) => ch === ' ' ? '<span class="ch">&nbsp;</span>' : `<span class="ch" style="--i:${i}">${esc(ch)}</span>`).join('');
}

function showTitle() {
  const saved = S.team && S.phase !== 'title' ? S : null;
  $('#hud').classList.add('hidden');
  const where = saved ? (saved.phase === 'results' ? 'Results screen' : `Stage ${saved.idx + 1}/${QUESTIONS.length}`) : '';
  stage.innerHTML = `
  <div class="title-wrap screen-in">
    <h1 class="logo">${letters('CODE QUEST')}</h1>
    <div class="logo-sub">THE LOOP MOUNTAINS</div>
    <div class="title-hero-row">
      ${spriteImg('flag', '')}${spriteImg('hero', 'title-hero')}${spriteImg('flag', '')}
    </div>
    <div class="title-tags">
      ${['IF-ELSE', 'SWITCH', 'WHILE', 'DO-WHILE', 'FOR', '1D ARRAYS'].map(t => `<span class="tag">${t}</span>`).join('')}
    </div>
    <section class="panel gold title-card">
      <div class="panel-title"><span>NEW GAME</span><span class="dots"><i></i><i></i><i></i></span></div>
      <div class="inner">
        ${saved ? `<div class="continue-box"><div>SAVED: <b>${esc(saved.team)}</b><br>${where}</div><button class="btn btn-sm btn-cyan" id="continue">CONTINUE ▶</button></div>` : ''}
        <label for="team">ENTER YOUR TEAM NAME</label>
        <input id="team" class="pix-input upper" maxlength="20" autocomplete="off" spellcheck="false" placeholder="e.g. NULL POINTERS">
        <button class="btn btn-lg btn-green" id="start">START QUEST ▶</button>
        <div class="small-print">5 stages · ${CONFIG.pointsPerQuestion} pts each · ${QUESTIONS.length * CONFIG.pointsPerQuestion} pts total</div>
      </div>
    </section>
    <div class="press blink">TRACE THE CODE · CONQUER THE MOUNTAIN</div>
  </div>`;
  $('.title-hero-row img:first-child').style.cssText = 'width:32px;height:40px';
  $('.title-hero-row img:last-child').style.cssText = 'width:32px;height:40px;transform:scaleX(-1)';
  const input = $('#team');
  setTimeout(() => input.focus(), 100);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') startGame(); });
  $('#start').onclick = startGame;
  if (saved) $('#continue').onclick = () => { SFX.start(); wipe(resume); };
}

async function startGame() {
  const input = $('#team');
  const name = input.value.trim().toUpperCase().replace(/\s+/g, ' ');
  if (!name) { SFX.deny(); shake(input); input.focus(); return; }
  if (S.team && S.phase !== 'title') {
    const ok = await modal({
      title: 'OVERWRITE SAVE?',
      html: `This PC has a saved game for <b>${esc(S.team)}</b>.<br>Start over as <b>${esc(name)}</b>? The old progress will be erased.`,
      buttons: [{ label: 'YES, NEW GAME', cls: 'btn-red', value: true }, { label: 'CANCEL', cls: 'btn-ghost', value: false }],
      color: 'red',
    });
    if (!ok) return;
  }
  S = blankState();
  S.team = name;
  S.phase = 'question';
  save();
  SFX.start();
  wipe(() => showQuestion(0, true));
}

function resume() {
  if (S.phase === 'question') showQuestion(S.idx, true);
  else if (S.phase === 'checkpoint') showCheckpoint(S.idx);
  else if (S.phase === 'results') showResults(false);
  else showTitle();
}

function showQuestion(i, intro) {
  S.phase = 'question'; S.idx = i; save();
  updateHud();
  const q = QUESTIONS[i];
  stage.innerHTML = `
  <div class="q-wrap screen-in">
    <section class="panel">
      <div class="panel-title"><span>STAGE ${i + 1} · ${q.name} · main.c</span><span class="chip">${CONFIG.pointsPerQuestion} PTS</span></div>
      <div class="code-host">${codeHTML(q)}</div>
    </section>
    <div class="side-col">
      <section class="panel cyan">
        <div class="panel-title"><span>MISSION BRIEF</span><span class="dots"><i></i><i></i><i></i></span></div>
        <div class="brief">
          <div class="brief-label">TOPIC: ${esc(q.topic.toUpperCase())}</div>
          <p>Trace the program line by line. What <b style="color:var(--yellow);font-weight:normal">exactly</b> does it print?</p>
          <p style="color:var(--silver)">TIP: ${esc(q.tip)}</p>
        </div>
      </section>
      <section class="panel gold">
        <div class="panel-title"><span>YOUR ANSWER</span><span>TEAM ${esc(S.team)}</span></div>
        <div class="answer-box">
          <label for="ans">PROGRAM OUTPUT</label>
          <div class="prompt-row"><span>&gt;</span><input id="ans" class="pix-input" autocomplete="off" spellcheck="false" maxlength="60" placeholder="type the exact output"></div>
          <div class="rules">Type <b>exactly</b> what shows on screen. Spaces between values matter. Once locked, it <b>can't be changed</b>!</div>
          <button class="btn btn-lg btn-green" id="lock">LOCK IN &amp; NEXT ▶</button>
        </div>
      </section>
    </div>
  </div>`;
  const input = $('#ans');
  input.addEventListener('keydown', e => { if (e.key === 'Enter') lockIn(i); });
  $('#lock').onclick = () => lockIn(i);
  if (intro) stageBanner(i);
  setTimeout(() => input.focus(), intro ? 1900 : 100);
}

async function lockIn(i) {
  const input = $('#ans');
  const ans = input.value.replace(/\s+$/, '');
  if (!ans.trim()) { SFX.deny(); shake(input); input.focus(); return; }
  const ok = await modal({
    title: 'LOCK IN ANSWER?',
    html: `Stage ${i + 1} answer for <b>TEAM ${esc(S.team)}</b>:<br><br><span style="color:var(--lime);font-size:32px;white-space:pre-wrap">${esc(ans)}</span><br><br>This can't be changed later.`,
    buttons: [{ label: 'LOCK IT!', cls: 'btn-green', value: true }, { label: 'WAIT', cls: 'btn-ghost', value: false }],
  });
  if (!ok) { input.focus(); return; }
  S.answers[i] = ans;
  S.phase = 'checkpoint';
  save();
  SFX.jump();
  showCheckpoint(i);
}

function showCheckpoint(i) {
  S.phase = 'checkpoint'; S.idx = i; save();
  updateHud();
  const last = i === QUESTIONS.length - 1;
  const checked = S.checked[i];
  stage.innerHTML = `
  <div class="cp-wrap screen-in">
    <section class="panel gold">
      <div class="panel-title"><span>CHECKPOINT · STAGE ${i + 1}</span><span class="dots"><i></i><i></i><i></i></span></div>
      <div class="cp-inner">
        <div class="cp-big">ANSWER LOCKED!</div>
        <div class="small-print">TEAM ${esc(S.team)}'s output for ${QUESTIONS[i].name}</div>
        <div class="locked-ans">${esc(S.answers[i])}</div>
        ${checked
          ? `<div class="checked-badge">✔ TRACE UNLOCKED</div><button class="btn btn-cyan" id="replay">REPLAY TRACE ▶</button>`
          : `<div class="cp-lock">
              <div class="lk-title">${spriteImg('lock', 'lock-ico')} CHECKER KEY REQUIRED</div>
              <div class="small-print">Ask your professor to enter the stage key to watch the code trace and reveal the result.</div>
              <div class="lk-row">
                <input id="pw" type="password" class="pix-input pw" autocomplete="off" placeholder="KEY">
                <button class="btn btn-cyan" id="check">CHECK</button>
              </div>
              <div class="denied" id="denied"></div>
            </div>`}
        <button class="btn btn-lg btn-green" id="next">${last ? 'FINISH QUEST ▶' : 'NEXT STAGE ▶'}</button>
      </div>
    </section>
  </div>`;
  const openIt = () => openTrace(i, { onClose: () => showCheckpoint(i) });
  if (checked) {
    $('#replay').onclick = () => { SFX.select(); openIt(); };
  } else {
    const pw = $('#pw');
    const tryKey = () => {
      if (pw.value.trim().toUpperCase() === CONFIG.questionPasswords[i].toUpperCase()) {
        S.checked[i] = true; save();
        SFX.select();
        openIt();
      } else {
        SFX.deny();
        shake($('.cp-lock'));
        $('#denied').textContent = pw.value ? 'ACCESS DENIED!' : 'ENTER THE KEY FIRST';
        pw.value = ''; pw.focus();
      }
    };
    $('#check').onclick = tryKey;
    pw.addEventListener('keydown', e => { if (e.key === 'Enter') tryKey(); });
  }
  $('#next').onclick = () => {
    SFX.select();
    if (last) {
      S.phase = 'results'; save();
      wipe(() => showResults(true));
    } else {
      wipe(() => showQuestion(i + 1, true));
    }
  };
}

const RANKS = [[50, 'LEGENDARY TRACER'], [40, 'LOOP MASTER'], [30, 'BRANCH RANGER'], [20, 'SYNTAX SCOUT'], [10, 'ROOKIE TRACER'], [0, 'BUG HUNTER IN TRAINING']];
function showResults(animate) {
  S.phase = 'results'; save();
  updateHud();
  const n = QUESTIONS.filter((_, i) => isCorrect(i)).length;
  const max = QUESTIONS.length * CONFIG.pointsPerQuestion;
  const score = n * CONFIG.pointsPerQuestion;
  const rank = (RANKS.find(([min]) => score >= min * max / 50) || RANKS[RANKS.length - 1])[1];
  stage.innerHTML = `
  <div class="res-wrap screen-in">
    <section class="panel gold res-card">
      <div class="panel-title"><span>FINAL SCORE</span><span class="dots"><i></i><i></i><i></i></span></div>
      <div class="res-inner">
        <div class="res-clear">QUEST COMPLETE!</div>
        <div class="res-team">TEAM ${esc(S.team)}</div>
        <div class="score-big"><span id="score">${animate ? 0 : score}</span><small> / ${max}</small></div>
        <div class="stars" id="stars">${QUESTIONS.map(() => `<img class="sprite" src="${SPR.star}" alt="">`).join('')}</div>
        <div class="rank" id="rank">${animate ? '' : rank}</div>
      </div>
    </section>
    <section class="panel cyan" style="width:100%">
      <div class="panel-title"><span>FREE CHECK · ALL STAGES</span><span>REVIEW</span></div>
      <div id="review" style="padding:22px 18px 24px"></div>
    </section>
    <button class="btn btn-ghost" id="newteam">NEW TEAM ↺</button>
  </div>`;
  renderReview();
  const stars = $$('#stars img');
  const showStars = () => stars.forEach((s, k) => s.classList.add(k < n ? 'on' : 'off'));
  if (!animate) { showStars(); stars.forEach(s => (s.style.animationDuration = '0s')); }
  else {
    let cur = 0;
    const el = $('#score');
    const tick = setInterval(() => {
      cur = Math.min(score, cur + 1);
      el.textContent = cur;
      SFX.tick();
      if (cur >= score) {
        clearInterval(tick);
        stars.forEach((s, k) => setTimeout(() => {
          s.classList.add(k < n ? 'on' : 'off');
          k < n ? SFX.coin() : SFX.blip();
        }, 250 + k * 280));
        setTimeout(() => {
          typeHTML($('#rank'), esc(rank), true, 40);
          if (score >= max * 0.6) {
            SFX.fanfare();
            const [x, y] = centerOf($('.score-big'));
            burst(x, y, { n: 60, kind: 'confetti' });
            burst(x, y, { n: 20, kind: 'coin' });
          }
        }, 300 + stars.length * 280);
      }
    }, score ? Math.max(20, 1200 / score) : 10);
  }
  $('#newteam').onclick = async () => {
    const ok = await modal({
      title: 'START A NEW TEAM?',
      html: `This erases <b>TEAM ${esc(S.team)}</b>'s results from this PC.<br>Make sure the score is recorded first!`,
      buttons: [{ label: 'YES, RESET', cls: 'btn-red', value: true }, { label: 'CANCEL', cls: 'btn-ghost', value: false }],
      color: 'red',
    });
    if (!ok) return;
    clearSave();
    S = blankState();
    wipe(showTitle);
  };
}

function renderReview() {
  const box = $('#review');
  if (!S.finalUnlocked) {
    box.innerHTML = `
      <div class="cp-lock" style="max-width:620px;margin:0 auto">
        <div class="lk-title">${spriteImg('lock', 'lock-ico')} ENTER THE MASTER KEY TO REVIEW EVERY STAGE</div>
        <div class="small-print">Unlocks the answers and the full code trace for all 5 stages.</div>
        <div class="lk-row">
          <input id="fpw" type="password" class="pix-input pw" autocomplete="off" placeholder="KEY">
          <button class="btn btn-cyan" id="funlock">UNLOCK</button>
        </div>
        <div class="denied" id="fdenied"></div>
      </div>`;
    const pw = $('#fpw');
    const tryKey = () => {
      if (pw.value.trim().toUpperCase() === CONFIG.finalPassword.toUpperCase()) {
        S.finalUnlocked = true; save();
        SFX.coin();
        renderReview();
        const [x, y] = centerOf($('#review'));
        burst(x, y, { n: 30, kind: 'confetti' });
      } else {
        SFX.deny(); shake($('#review .cp-lock'));
        $('#fdenied').textContent = pw.value ? 'ACCESS DENIED!' : 'ENTER THE KEY FIRST';
        pw.value = ''; pw.focus();
      }
    };
    $('#funlock').onclick = tryKey;
    pw.addEventListener('keydown', e => { if (e.key === 'Enter') tryKey(); });
    return;
  }
  box.innerHTML = `<div class="review-grid">${QUESTIONS.map((q, i) => {
    const ok = isCorrect(i);
    return `<section class="panel ${ok ? 'lime' : 'red'} rv screen-in" style="animation-delay:${i * 90}ms">
      <div class="panel-title"><span>STAGE ${i + 1}</span><span>${ok ? '+' + CONFIG.pointsPerQuestion : '+0'}</span></div>
      <div class="rv-inner">
        <div class="verdict ${ok ? 'ok' : 'no'}">${ok ? 'CORRECT' : 'WRONG'}</div>
        <div class="rv-label">${esc(q.topic.toUpperCase())}</div>
        <div class="rv-label">YOUR ANSWER</div>
        <div class="rv-val you">${esc(S.answers[i] == null ? '(none)' : S.answers[i])}</div>
        <div class="rv-label">CORRECT OUTPUT</div>
        <div class="rv-val key">${esc(q.expected.trim())}</div>
        <button class="btn btn-sm btn-cyan" data-trace="${i}">WATCH TRACE ▶</button>
      </div>
    </section>`;
  }).join('')}</div>`;
  $$('[data-trace]', box).forEach(b => (b.onclick = () => { SFX.select(); openTrace(+b.dataset.trace, {}); }));
}

/* ============ TRACE MODE player ============ */
const TR = { q: null, qi: -1, i: 0, playing: false, speed: 1, timer: null, conTimer: null, onClose: null, mem: {}, built: false };
const SPEEDS = [1, 2, 4];

function buildTrace() {
  if (TR.built) return;
  TR.built = true;
  $('#trace').innerHTML = `
    <div class="tr-head">
      <div class="tr-title">TRACE MODE <span id="tr-stage"></span></div>
      <div class="tr-prog"><div class="tr-prog-fill" id="tr-fill"></div></div>
      <div class="tr-count" id="tr-count"></div>
      <button class="btn btn-sm btn-red" data-act="close">EXIT ✕</button>
    </div>
    <div class="tr-main">
      <section class="panel tr-codepanel">
        <div class="panel-title"><span>SOURCE CODE · main.c</span><span class="dots"><i></i><i></i><i></i></span></div>
        <div class="tr-code" id="tr-code"></div>
      </section>
      <div class="tr-side">
        <section class="panel cyan">
          <div class="panel-title"><span>MEMORY · VARIABLES</span><span>RAM</span></div>
          <div class="mem" id="tr-mem"></div>
        </section>
        <section class="panel lime" id="tr-arrpanel">
          <div class="panel-title"><span id="tr-arrtitle">ARRAY</span><span>INDEX</span></div>
          <div class="arr-host"><div class="arr" id="tr-arr"></div></div>
        </section>
        <section class="panel gold">
          <div class="panel-title"><span>CONSOLE OUTPUT</span><span>STDOUT</span></div>
          <div class="console" id="tr-con"></div>
        </section>
      </div>
    </div>
    <div class="panel tr-dialog">${spriteImg('hero')}<div class="tr-note" id="tr-note"></div></div>
    <div class="tr-controls">
      <button class="btn btn-sm btn-ghost" data-act="restart">|◀ RESTART</button>
      <button class="btn btn-sm btn-ghost" data-act="prev">◀ BACK</button>
      <button class="btn btn-green" data-act="play" id="tr-play">▶ PLAY</button>
      <button class="btn btn-sm btn-ghost" data-act="next">STEP ▶</button>
      <button class="btn btn-sm btn-ghost" data-act="end">END ▶|</button>
      <button class="btn btn-sm btn-blue" data-act="speed" id="tr-speed">SPEED 1X</button>
      <span class="keys">SPACE: PLAY/PAUSE · LEFT/RIGHT: STEP · ESC: EXIT</span>
    </div>`;
  $$('#trace [data-act]').forEach(b => b.addEventListener('click', e => {
    e.currentTarget.blur();
    const act = b.dataset.act;
    if (act === 'close') closeTrace();
    else if (act === 'restart') trRestart();
    else if (act === 'prev') trPrev();
    else if (act === 'next') trNext();
    else if (act === 'end') trEnd();
    else if (act === 'play') (TR.playing ? trPause() : trPlay());
    else if (act === 'speed') {
      TR.speed = SPEEDS[(SPEEDS.indexOf(TR.speed) + 1) % SPEEDS.length];
      $('#tr-speed').textContent = `SPEED ${TR.speed}X`;
      SFX.blip();
      if (TR.playing) trSchedule();
    }
  }));
}

function openTrace(qi, { onClose } = {}) {
  buildTrace();
  const q = QUESTIONS[qi];
  TR.q = q; TR.qi = qi; TR.i = 0; TR.onClose = onClose || null; TR.mem = {};
  $('#tr-stage').textContent = `· STAGE ${qi + 1}: ${q.name}`;
  $('#tr-code').innerHTML = codeHTML(q, true);
  $('#tr-code').scrollTop = 0;
  $('#tr-mem').innerHTML = '';
  $('#tr-arr').innerHTML = '';
  $('#tr-arrpanel').classList.toggle('hidden', !q.hasArr);
  $('.tr-result') && $('.tr-result').remove();
  $('#trace').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => {
    renderStep(true);
    TR.timer = setTimeout(trPlay, 900);
  });
}

function closeTrace() {
  trPause();
  clearInterval(TR.conTimer);
  const n = $('#tr-note'); if (n && n._tw) clearInterval(n._tw);
  $('.tr-result') && $('.tr-result').remove();
  $('#trace').classList.add('hidden');
  document.body.style.overflow = '';
  SFX.blip();
  const cb = TR.onClose; TR.onClose = null;
  cb && cb();
}

const lastIdx = () => TR.q.steps.length - 1;
function trSchedule() {
  clearTimeout(TR.timer);
  if (!TR.playing) return;
  const st = TR.q.steps[TR.i];
  const d = Math.max(1200, 650 + st.note.length * 24) / TR.speed;
  TR.timer = setTimeout(() => {
    if (TR.i < lastIdx()) {
      TR.i++;
      if (TR.i === lastIdx()) { TR.playing = false; updatePlayBtn(); }
      SFX.step();
      renderStep(true);
      trSchedule();
    } else trPause();
  }, d);
}
function updatePlayBtn() { const b = $('#tr-play'); if (b) b.textContent = TR.playing ? '❚❚ PAUSE' : '▶ PLAY'; }
function trPlay() {
  if (!TR.q) return;
  if ($('.tr-result')) $('.tr-result').remove();
  if (TR.i >= lastIdx()) { TR.i = 0; renderStep(true); }
  TR.playing = true; updatePlayBtn(); trSchedule();
}
function trPause() { TR.playing = false; clearTimeout(TR.timer); updatePlayBtn(); }
function trNext() { trPause(); if (TR.i < lastIdx()) { TR.i++; SFX.step(); renderStep(true); } }
function trPrev() { trPause(); if ($('.tr-result')) $('.tr-result').remove(); if (TR.i > 0) { TR.i--; SFX.blip(); renderStep(false); } }
function trRestart() { trPause(); if ($('.tr-result')) $('.tr-result').remove(); TR.i = 0; SFX.blip(); renderStep(true); }
function trEnd() { trPause(); TR.i = lastIdx(); renderStep(true); }

function deltaText(pv, v) {
  if (typeof v !== 'number') return '';
  if (typeof pv !== 'number') return `= ${v}`;
  const d = v - pv;
  return d >= 0 ? `+${d}` : `${d}`;
}

function renderStep(anim) {
  const q = TR.q, st = q.steps[TR.i], prev = q.steps[TR.i - 1];
  const total = q.steps.length;
  $('#tr-fill').style.width = ((TR.i + 1) / total * 100) + '%';
  $('#tr-count').textContent = `STEP ${TR.i + 1}/${total}`;

  /* code line + execution counts */
  const code = $('#tr-code .code');
  const lines = $$('.ln', code);
  const counts = new Array(lines.length).fill(0);
  for (let k = 0; k <= TR.i; k++) counts[q.steps[k].line]++;
  lines.forEach((ln, idx) => {
    ln.classList.toggle('cur', idx === st.line);
    const c = counts[idx];
    ln.classList.toggle('hit', c > 1);
    if (c > 1) $('.hits', ln).textContent = 'x' + c;
  });
  const cur = lines[st.line];
  const bar = $('.code-bar', code);
  bar.style.transform = `translateY(${cur.offsetTop}px)`;
  bar.style.height = cur.offsetHeight + 'px';
  const sc = $('#tr-code');
  const top = cur.offsetTop;
  if (top < sc.scrollTop + 10 || top > sc.scrollTop + sc.clientHeight - 60) sc.scrollTop = Math.max(0, top - sc.clientHeight / 3);

  const chip = $('.cb-chip', bar);
  chip.className = 'cb-chip';
  chip.textContent = '';
  if (st.cond !== undefined) {
    chip.textContent = st.cond ? 'TRUE' : 'FALSE';
    chip.classList.add(st.cond ? 'is-true' : 'is-false');
    void chip.offsetWidth;
    chip.classList.add('pop');
    if (anim) setTimeout(() => SFX.tf(st.cond), 120);
  }

  /* memory */
  const mem = $('#tr-mem');
  const names = Object.keys(st.vars);
  if (!names.length) {
    mem.innerHTML = '<div class="mem-empty">(no variables yet)</div>';
    TR.mem = {};
  } else {
    if ($('.mem-empty', mem)) mem.innerHTML = '';
    Object.keys(TR.mem).forEach(n => { if (!(n in st.vars)) { TR.mem[n].remove(); delete TR.mem[n]; } });
    names.forEach(n => {
      let b = TR.mem[n];
      if (!b) {
        b = document.createElement('div');
        b.className = 'var';
        b.innerHTML = `<div class="v-name"><span>${esc(n)}</span><em>int</em></div><div class="v-val"></div>`;
        mem.appendChild(b);
        TR.mem[n] = b;
      }
      const v = st.vars[n];
      $('.v-val', b).textContent = v === undefined ? '?' : v;
      b.classList.toggle('garbage', v === undefined);
      b.classList.remove('bump');
      if (st.changed.includes(n) && v !== undefined) {
        void b.offsetWidth;
        b.classList.add('bump');
        if (anim) { floatTag(b, deltaText(prev ? prev.vars[n] : undefined, v)); SFX.tone(700, 0.05, { vol: 0.03, slide: 1100 }); }
      }
    });
  }

  /* array */
  if (q.hasArr) {
    const arrEl = $('#tr-arr');
    if (!st.arr) {
      $('#tr-arrtitle').textContent = 'ARRAY';
      arrEl.innerHTML = '<div class="mem-empty">(not declared yet)</div>';
    } else {
      $('#tr-arrtitle').textContent = `int ${q.arrName}[${st.arr.length}]`;
      if ($$('.cell', arrEl).length !== st.arr.length) {
        arrEl.innerHTML = st.arr.map((_, k) => `<div class="cell"><div class="c-box"></div><div class="c-idx">[${k}]</div><div class="c-ptr">▲ i</div></div>`).join('');
      }
      const iv = st.vars.i;
      $$('.cell', arrEl).forEach((cell, k) => {
        $('.c-box', cell).textContent = st.arr[k];
        cell.classList.toggle('read', st.read.includes(k));
        cell.classList.remove('write');
        if (st.arrChanged.includes(k)) { void cell.offsetWidth; cell.classList.add('write'); }
        cell.classList.toggle('ptr', Number.isInteger(iv) && iv === k);
      });
    }
  }

  /* console */
  clearInterval(TR.conTimer);
  const con = $('#tr-con');
  const pr = st.printed || '';
  const pre = st.out.slice(0, st.out.length - pr.length);
  con.innerHTML = `<span class="prompt">$ ./main\n</span><span>${esc(pre)}</span><span class="new"></span><span class="cursor">█</span>`;
  const nw = $('.new', con);
  if (anim && pr) {
    let k = 0;
    TR.conTimer = setInterval(() => {
      k++; nw.textContent = pr.slice(0, k); SFX.print();
      if (k >= pr.length) clearInterval(TR.conTimer);
    }, 70);
  } else nw.textContent = pr;

  /* narration */
  typeHTML($('#tr-note'), fmtNote(st.note), anim);

  if (anim && TR.i === lastIdx()) setTimeout(() => { if (TR.q === q && TR.i === lastIdx() && !$('.tr-result') && !$('#trace').classList.contains('hidden')) showTraceResult(); }, 1300);
}

function showTraceResult() {
  const q = TR.q, qi = TR.qi;
  const ans = S.answers[qi];
  const ok = isCorrect(qi);
  const el = document.createElement('div');
  el.className = 'tr-result';
  el.innerHTML = `
    <section class="panel ${ok ? 'lime' : 'red'}">
      <div class="panel-title"><span>STAGE ${qi + 1} RESULT</span><span>TEAM ${esc(S.team)}</span></div>
      <div class="r-inner">
        <div class="r-stamp ${ok ? 'ok' : 'no'}">${ok ? `CORRECT! +${CONFIG.pointsPerQuestion}` : 'MISS! +0'}</div>
        <div class="r-row"><div class="rl">PROGRAM OUTPUT</div><div class="rv2 key">${esc(q.expected.trim())}</div></div>
        <div class="r-row"><div class="rl">TEAM ANSWER</div><div class="rv2 you">${esc(ans == null ? '(none)' : ans)}</div></div>
        <div class="small-print">${ok ? 'Perfect trace! The mountain bows to you.' : 'Replay the trace and spot where your answer went off the path!'}</div>
        <div class="r-btns">
          <button class="btn btn-ghost" data-r="replay">REPLAY ↺</button>
          <button class="btn btn-green" data-r="close">CONTINUE ▶</button>
        </div>
      </div>
    </section>`;
  $('#trace').appendChild(el);
  $('[data-r="replay"]', el).onclick = () => { el.remove(); SFX.blip(); trRestart(); trPlay(); };
  $('[data-r="close"]', el).onclick = () => closeTrace();
  setTimeout(() => $('[data-r="close"]', el).focus(), 200);
  const panel = $('.panel', el);
  if (ok) {
    SFX.coin(); setTimeout(() => SFX.fanfare(), 300);
    requestAnimationFrame(() => {
      const [x, y] = centerOf(panel);
      burst(x, y - 60, { n: 28, kind: 'coin' });
      burst(x, y - 60, { n: 40, kind: 'confetti' });
      floatBig(x, y - 140, `+${CONFIG.pointsPerQuestion}`);
    });
  } else {
    SFX.bad();
    shake(panel);
  }
}

/* keyboard for trace mode */
document.addEventListener('keydown', e => {
  if ($('#trace').classList.contains('hidden') || $('.modal-back')) return;
  if (e.target && e.target.tagName === 'INPUT') return;
  const res = $('.tr-result');
  if (e.key === 'Escape') { e.preventDefault(); res ? res.remove() : closeTrace(); }
  else if (res) return;
  else if (e.key === ' ') { e.preventDefault(); TR.playing ? trPause() : trPlay(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); trNext(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); trPrev(); }
});

/* unlock audio on first interaction (browser autoplay rules) */
addEventListener('pointerdown', () => SFX.ensure(), { once: true });
addEventListener('keydown', () => SFX.ensure(), { once: true });

/* ============ boot ============ */
BG.init();
buildHud();
showTitle();

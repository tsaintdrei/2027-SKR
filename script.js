const LOW = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 8) <= 3;
const NS = "http://www.w3.org/2000/svg";
const sky = document.getElementById('sky');
const deco = document.getElementById('deco');
const poem = document.getElementById('poem');



function el(tag, attrs, parent = sky) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  parent.appendChild(e);
  return e;
}

// Decoy stars
for (let i = 0; i < (LOW ? 400 : 1000); i++) {
  el('circle', {
    class: 'bg',
    cx: Math.random() * 100 + '%',
    cy: Math.random() * 100 + '%',
    r: Math.random() ** 3 * 1.5 + .3
  }, deco);
}

// Varied brightness and twinkling
deco.querySelectorAll('circle').forEach((s, i) => {
  if (i % 3) {
    s.style.animation = 'none';
    s.style.opacity = .2 + Math.random() * .6;
  } else {
    const time = 1.5 + Math.random() * 4;
    s.style.animationDuration = time + 's';
    s.style.animationDelay = -Math.random() * time + 's';
  }
});

// Heart-shaped constellation, one star per stanza
const n = stanzas.length;
const pts = stanzas.map((_, i) => {
  const t = Math.PI * 2 * i / n;
  return [
    200 + 10.5 * 16 * Math.sin(t) ** 3,
    185 - 10.5 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
  ];
});

const lines = el('g', {});
let found = 0;

const stars = pts.map(([x, y], i) => {
  const g = el('g', { class: 's', role: 'button', 'aria-label': 'Star for stanza ' + (i + 1) });
  el('circle', { class: 'halo', cx: x, cy: y, r: 18 }, g);
  el('circle', { class: 'core', cx: x, cy: y, r: 3 }, g);
  el('circle', { cx: x, cy: y, r: 16, style: 'fill:transparent' }, g);
  g.onclick = () => pick(i);
  g.onkeydown = e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i); }
  };
  return g;
});

function show(text) {
  poem.innerHTML = '';
  const p = document.createElement('p');
  p.textContent = text;
  poem.appendChild(p);
  poem.scrollTop = 0;
}

function join(a, b) {
  el('line', { x1: pts[a][0], y1: pts[a][1], x2: pts[b][0], y2: pts[b][1], pathLength: 1 }, lines);
}

function mark() {
  stars.forEach((s, i) => {
    const c = i < found ? 'lit' : i === found ? 'next' : '';
    s.setAttribute('class', 's ' + c);
    s.setAttribute('tabindex', c ? 0 : -1);
    s.querySelector('.core').setAttribute('r', c ? 5 : 2);
  });
}

function addButton(label, action) {
  const b = document.createElement('button');
  b.textContent = label;
  b.onclick = action;
  poem.appendChild(b);
}

let fadedAt = 0, ended = false;

function pick(i) {
  if (i > found || ended) return;
  show(stanzas[i]);
  if (i < found) return;
  found++;
  if (i > 0) join(i - 1, i);
  mark();
  if (found === n) {
    join(n - 1, 0);
    fadedAt = Date.now() + 1500 + 3000; // fade delay + fade time
    setTimeout(() => {
      sky.classList.add('done');
      stars.forEach(s => s.querySelector('.core').setAttribute('r', Math.random() + .6));
    }, 1500);
    addButton('See what the stars say', showEnding);
  }
}

function showEnding() {
  ended = true;
  show(ending);
  addButton('One last surprise', celebrate);
  const button = poem.lastChild;
  button.style.visibility = 'hidden';

  // wait for the text and the heart to finish fading, then trace
  setTimeout(() => {
    traceHeart(() => {
      button.style.visibility = '';
      button.className = 'pop now';
    });
  }, Math.max(1600, fadedAt - Date.now()));
}

function traceHeart(whenDone) {
  const path = el('path', { class: 'trace', d: 'M' + pts.join('L') + 'Z', pathLength: 1 });
  path.addEventListener('animationend', e => {
    if (e.animationName !== 'traceout') return; // wait for the fade, not the drawing
    path.remove();
    whenDone();
  });
}

mark();

// Tap anywhere for the next stanza
document.addEventListener('click', e => {
  if (!e.target.closest('button, .s.lit') && found < n) pick(found);
});

function celebrate() {
  poem.innerHTML = '';
  [['h2', greeting], ['p', newYearMessage]].forEach(([tag, text], i) => {
    const e = document.createElement(tag);
    e.textContent = text;
    e.className = 'fade';
    e.style.animationDelay = (1 + i * 2) + 's';
    poem.appendChild(e);
  });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) fireworks();
  addKeepButton();
}

function fireworks() {
  const c = document.createElement('canvas');
  c.id = 'fx';
  document.body.appendChild(c);
  const x = c.getContext('2d');
  const small = innerWidth < 600;
  const size = () => {
    const d = LOW ? 1 : Math.min(devicePixelRatio || 1, 1.5);
    c.width = innerWidth * d;
    c.height = innerHeight * d;
    x.setTransform(d, 0, 0, d, 0, 0);
  };
  size();
  addEventListener('resize', size);

  const rand = (a, b) => a + Math.random() * (b - a);
  const G = .12;
  let rockets = [], sparks = [], flashes = [];
  let last = performance.now(), wait = 150; // pause after the big one

  function launch(big) {
    const m = sky.getScreenCTM();
    const sx = big ? m.a * 200 + m.e : innerWidth * rand(.15, .85);
    const ty = big ? m.d * 211 + m.f : innerHeight * rand(.12, .4);
    rockets.push({ x: sx, y: innerHeight, vx: big ? 0 : rand(-.6, .6),
      vy: -Math.sqrt(2 * G * (innerHeight - ty)), hue: big ? 45 : rand(0, 360), big });
  }

  function explode(r) {
    addPic(r.x, r.y, r.big);
    pop(r.big);
    const count = r.big ? (small ? 150 : 240) : (small ? 70 : 120);
    const willow = !r.big && Math.random() < .25;
    const hue = willow ? 42 : r.hue;
    flashes.push({ x: r.x, y: r.y, hue, a: .45 });
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const v = Math.sqrt(Math.random()) * (small ? 4.5 : 6) * (r.big ? 1.6 : 1);
      sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1,
        fade: willow ? rand(.006, .009) : rand(.01, .018), hue: hue + rand(-15, 15) });
    }
  }

  function streak(px, py, p, color, width) {
    x.strokeStyle = color;
    x.lineWidth = width;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(p.x, p.y);
    x.stroke();
  }

  function draw(now) {
    const k = Math.max(0, Math.min((now - last) / 16.67, 3));
    last = now;
    x.globalCompositeOperation = 'destination-out';
    x.fillStyle = `rgba(0,0,0,${1 - Math.pow(.75, k)})`;
    x.fillRect(0, 0, innerWidth, innerHeight);
    x.globalCompositeOperation = 'lighter';
    x.lineCap = 'round';

    if ((wait -= k) <= 0) {
      launch();
      wait = LOW ? rand(40, 70) : rand(15, 30);
    }

    rockets = rockets.filter(r => {
      const px = r.x, py = r.y;
      r.x += r.vx * k;
      r.y += r.vy * k;
      r.vy += G * k;
      streak(px, py, r, '#ffe2ad', 2.5);
      if (r.vy < -1) return true;
      explode(r);
      return false;
    });

    flashes = flashes.filter(f => {
      const g = x.createRadialGradient(f.x, f.y, 0, f.x, f.y, 110);
      g.addColorStop(0, `hsla(${f.hue},100%,75%,${f.a})`);
      g.addColorStop(1, 'transparent');
      x.fillStyle = g;
      x.fillRect(f.x - 110, f.y - 110, 220, 220);
      return (f.a -= .05 * k) > 0;
    });

    sparks = sparks.filter(s => {
      const px = s.x, py = s.y, drag = Math.pow(.96, k);
      s.vx *= drag;
      s.vy = s.vy * drag + .045 * k;
      s.x += s.vx * k;
      s.y += s.vy * k;
      if ((s.life -= s.fade * k) <= 0) return false;
      const twinkle = s.life < .35 && Math.random() < .35;
      if (!twinkle) streak(px, py, s, `hsla(${s.hue},100%,${55 + s.life * 35}%,${s.life})`, 2);
      return true;
    });

    drawPics(x, k); // shows the animal fireworks
    requestAnimationFrame(draw);
  }

  launch(true); // big opening firework
  requestAnimationFrame(draw);
}

// Background music: starts on the first tap, then loops
const bgm = document.getElementById('bgm');
bgm.volume = 0.4; // 0 to 1

document.addEventListener('click', () => {
  if (bgm.paused) bgm.play().catch(() => {});
});

// Firework pop sounds
let audio, noise;

document.addEventListener('click', () => {
  if (!audio) {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    noise = audio.createBuffer(1, audio.sampleRate * .4, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (audio.state === 'suspended') audio.resume();
}, true);

const POP_VOLUME = .2; // main volume for all fireworks
let bus;

// Shared output with a soft, distant echo
function getBus() {
  if (bus) return bus;
  bus = audio.createGain();
  bus.gain.value = POP_VOLUME;
  const delay = audio.createDelay();
  const damp = audio.createBiquadFilter();
  const feedback = audio.createGain();
  delay.delayTime.value = .22;
  damp.frequency.value = 900;
  feedback.gain.value = .3;
  bus.connect(audio.destination);
  bus.connect(delay);
  delay.connect(damp).connect(feedback).connect(delay);
  feedback.connect(audio.destination);
  return bus;
}

function fade(volume, time, length) {
  const g = audio.createGain();
  g.gain.setValueAtTime(volume, time);
  g.gain.exponentialRampToValueAtTime(.001, time + length);
  g.connect(getBus());
  return g;
}

function hiss(time, type, freq, volume, length) {
  const src = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  src.buffer = noise;
  filter.type = type;
  filter.frequency.value = freq;
  src.connect(filter).connect(fade(volume, time, length));
  src.start(time, Math.random() * (.4 - length));
  src.stop(time + length);
}

function pop(big) {
  if (!audio || document.hidden) return;
  const now = audio.currentTime;
  const vary = .8 + Math.random() * .4; // each pop sounds a bit different
  const size = big ? 1 : .6;

  // Deep boom
  const boom = audio.createOscillator();
  boom.frequency.setValueAtTime(130 * vary, now);
  boom.frequency.exponentialRampToValueAtTime(40, now + .3);
  boom.connect(fade(size, now, .4));
  boom.start(now);
  boom.stop(now + .4);

  hiss(now, 'lowpass', 500 * vary, size, .39); // rumble
}

// Animal fireworks made of sparks
const COLORS = ['#fff1c9','#ff8fb8','#7fd4ff','#7dff9a','#ffc24d','#c3a6ff','#ff6b5e'];
let pics = [], turn = 0;
let nextLineup = 300; // first lineup after about 5 seconds

function makePic(index, x0, y0, x, y, h, age) {
  const data = ANIMALS[index];
  const step = h < 110 ? 6 : 3; // fewer sparks for tiny animals
  const sparks = [];
  for (let i = 0; i < data.length; i += step) {
    sparks.push({ dx: data[i] * h / 150, dy: data[i + 1] * h / 150, c: data[i + 2],
      delay: Math.random() * 8, drift: Math.random() });
  }
  const width = Math.max(1.3, Math.min(2.4, h / 110));
  pics.push({ x0, y0, x, y, sparks, age, width, started: false });
}

// one big animal at a time
function addPic(x0, y0, big) {
  if (!big && (pics.length || nextLineup <= 0)) return;
  const h = Math.min(innerHeight * (big ? .45 : .34), innerWidth * (big ? .8 : .6), big ? 360 : 260);
  const x = Math.min(Math.max(x0, h / 2), innerWidth - h / 2);
  const y = Math.max(y0, h / 2 + 10);
  makePic(turn++ % ANIMALS.length, x0, y0, x, y, h, 0);
}

// all animals in a horizontal row
function lineup() {
  const slot = innerWidth / ANIMALS.length;
  const h = Math.min(slot * 1.05, innerHeight * .25, 220);
  const y = innerHeight * .25; // height of the row on screen
  ANIMALS.forEach((_, i) => {
    const x = slot * (i + .5);
    makePic(i, x, y, x, y, h, -i * 10); // 10 = delay between each pop
  });
}

function sparkAt(p, s, age) {
  const t = Math.min(Math.max((age - s.delay) / 30, 0), 1);
  const e = 1 - Math.pow(1 - t, 3);
  const fall = Math.max(0, age - 130); // 130 = hold time
  return [
    p.x0 + (p.x + s.dx - p.x0) * e + (s.drift - .5) * fall * .4,
    p.y0 + (p.y + s.dy - p.y0) * e + fall * fall * .025 * (.5 + s.drift)
  ];
}

function drawPics(x, k) {
  nextLineup -= k;
  if (nextLineup <= 0 && !pics.length) {
    lineup();
    nextLineup = 360 + Math.random() * 240; // 6 to 10 seconds
  }

  x.globalCompositeOperation = 'source-over';
  pics = pics.filter(p => {
    const before = p.age;
    p.age += k;
    if (p.age < 0) return true; // waiting for its turn
    if (!p.started) {
      p.started = true;
      if (before < 0) pop(false);
    }
    const alpha = 1 - Math.max(0, p.age - 130) / 50;
    if (alpha <= 0) return false;

    COLORS.forEach((color, c) => {
      x.beginPath();
      p.sparks.forEach(s => {
        if (s.c !== c || Math.random() < .08) return;
        const [ax, ay] = sparkAt(p, s, before);
        const [bx, by] = sparkAt(p, s, p.age);
        x.moveTo(ax, ay);
        x.lineTo(bx + .1, by);
      });
      x.strokeStyle = color;
      if (!LOW) {
        x.lineWidth = p.width * 3;
        x.globalAlpha = alpha * .12;
        x.stroke();
      }
      x.lineWidth = p.width;
      x.globalAlpha = alpha;
      x.stroke();
    });
    return true;
  });
  x.globalAlpha = 1;
}

// Buttons to copy the poem or save it as a letter
function addKeepButton() {
  const box = document.createElement('div');
  box.className = 'keep pop';
  const make = (label, action) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = () => action(b);
    box.appendChild(b);
  };
  make('Copy poem', copyPoem);
  make('Save letter', saveLetter);
  document.body.appendChild(box);
}

async function copyPoem(button) {
  const text = ['Constellation of Us', ...stanzas, ending, greeting, newYearMessage].join('\n\n');
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // backup for browsers that block the clipboard
    const area = document.createElement('textarea');
    area.value = text;
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    if (!ok) { button.textContent = 'Couldn’t copy'; return; }
  }
  button.textContent = 'Copied ♥';
  setTimeout(() => button.textContent = 'Copy poem', 2000);
}

async function saveLetter() {
  const family = "'Cormorant Garamond', Georgia, serif";
  await Promise.all([
    document.fonts.load("500 30px 'Cormorant Garamond'"),
    document.fonts.load("italic 500 30px 'Cormorant Garamond'")
  ]).catch(() => {});

  const cols = stanzas.length > 8 ? 2 : 1;
  const W = cols === 2 ? 1600 : 1080, margin = 120, gap = 100;
  const colW = (W - margin * 2 - gap * (cols - 1)) / cols;
  const LINE = 42, SPACE = 34;
  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d');

  // break long lines so they fit the paper
  const wrap = (text, width, font) => {
    g.font = font;
    return text.split('\n').flatMap(line => {
      const out = [];
      let row = '';
      line.split(' ').forEach(word => {
        const next = row ? row + ' ' + word : word;
        if (row && g.measureText(next).width > width) { out.push(row); row = word; }
        else row = next;
      });
      out.push(row);
      return out;
    });
  };

  const bodyFont = '500 30px ' + family;
  const blocks = stanzas.map(s => wrap(s, colW, bodyFont));
  const size = b => b.length * LINE + SPACE;
  const half = blocks.reduce((sum, b) => sum + size(b), 0) / cols;

  // split the stanzas into columns
  const columns = [[]];
  let used = 0;
  blocks.forEach(b => {
    if (columns.length < cols && used + size(b) / 2 > half) { columns.push([]); used = 0; }
    columns[columns.length - 1].push(b);
    used += size(b);
  });
  const bodyH = Math.max(...columns.map(c => c.reduce((sum, b) => sum + size(b), 0)));

  const closing = [
    [ending, 'italic 500 44px ' + family, 60],
    [greeting, '500 52px ' + family, 70],
    [newYearMessage, 'italic 500 34px ' + family, 48]
  ].map(([text, font, lh]) => ({ rows: wrap(text, W - margin * 2, font), font, lh }));
  const closingH = closing.reduce((sum, c) => sum + c.rows.length * c.lh + 20, 0);

  const top = 330;
  const H = top + bodyH + 60 + closingH + 140;
  const scale = Math.min(1, Math.sqrt(16000000 / (W * H))); // keeps phones from failing
  canvas.width = W * scale;
  canvas.height = H * scale;
  g.scale(scale, scale);

  // paper and double border
  g.fillStyle = '#f8f0dc';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#b8914f';
  g.lineWidth = 4;
  g.strokeRect(40, 40, W - 80, H - 80);
  g.lineWidth = 1.5;
  g.strokeRect(56, 56, W - 112, H - 112);

  g.textAlign = 'center';
  g.fillStyle = '#8a2f3b';
  g.font = '50px serif';
  g.fillText('♥', W / 2, 150);
  g.font = 'italic 500 76px ' + family;
  g.fillText('Constellation of Us', W / 2, 250);

  g.fillStyle = '#3b2b22';
  g.font = bodyFont;
  columns.forEach((column, i) => {
    const x = margin + i * (colW + gap) + colW / 2;
    let y = top;
    column.forEach(block => {
      block.forEach(row => { g.fillText(row, x, y); y += LINE; });
      y += SPACE;
    });
  });

  let y = top + bodyH + 60;
  g.fillStyle = '#8a2f3b';
  closing.forEach(c => {
    g.font = c.font;
    c.rows.forEach(row => { g.fillText(row, W / 2, y); y += c.lh; });
    y += 20;
  });

  canvas.toBlob(blob => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'Constellation-of-Us.png';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }, 'image/png');
}
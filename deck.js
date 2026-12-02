// A deck that is a web page: a 1920x1080 stage scaled to the window, keyboard nav,
// a draggable canvas of the work, live demos, and a presenter window on a second screen.

const MINI = new URLSearchParams(location.search).get('view') === 'mini';
const stage = document.getElementById('stage');
const slides = [...document.querySelectorAll('.slide')];
const count = document.getElementById('count');
let current = -1;

if (MINI) document.body.classList.add('is-mini');

// Page numbers
slides.forEach((s, i) => s.querySelectorAll('.pg').forEach((p) => (p.textContent = String(i + 1).padStart(2, '0'))));

function fit() {
  const k = Math.min(innerWidth / 1920, innerHeight / 1080);
  stage.style.transform = `scale(${k}) translate(-50%, -50%)`;
}
addEventListener('resize', fit);
fit();

// ── Images dropped into images/ ─────────────────────────────────────────────
// Every slot names the file it wants. Drop that file in and it appears; until
// then the slot says which filename it is waiting for, so nothing is a mystery.
document.querySelectorAll('[data-img]').forEach((slot) => {
  const name = slot.dataset.img;
  const img = new Image();
  img.alt = slot.dataset.alt || '';
  img.className = 'shot-img';
  img.addEventListener('load', () => { slot.classList.add('has-img'); slot.prepend(img); });
  img.addEventListener('error', () => {
    slot.classList.add('no-img');
    const p = document.createElement('p');
    p.className = 'shot-wait';
    p.innerHTML = `<b>images/${name}</b><span>${slot.dataset.alt || 'drop this file in to fill the slot'}</span>`;
    slot.append(p);
  });
  img.src = `images/${name}`;
});

// ── Slides ──────────────────────────────────────────────────────────────────
const notesEl = document.getElementById('notes');
const notesTitle = document.getElementById('notes-title');
const notesBody = document.getElementById('notes-body');
const clean = (s) => (s || '').replace(/&amp;/g, '&');

function paintNotes() {
  const s = slides[current];
  if (!s || !notesEl) return;
  notesTitle.textContent = `${String(current + 1).padStart(2, '0')} — ${clean(s.dataset.title)}`;
  notesBody.textContent = s.dataset.notes || 'No notes on this slide.';
}

function go(n) {
  n = Math.max(0, Math.min(slides.length - 1, n));
  if (n === current) return;
  current = n;
  slides.forEach((s, i) => s.classList.toggle('is-active', i === n));
  if (count) count.textContent = `${n + 1} / ${slides.length}`;
  if (!MINI) history.replaceState(null, '', `#${n + 1}`);
  paintNotes();
  sendState();
  if (!MINI) focus();
}

if (!MINI) {
  addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(current + 1); }
    else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); go(current - 1); }
    else if (e.key === 'Home' || e.key === 'r' || e.key === 'R') go(0);
    else if (e.key === 'End') go(slides.length - 1);
    else if (e.key === 'n' || e.key === 'N') notesEl.classList.toggle('show');
    else if (e.key === 't' || e.key === 'T') toggleClock();
    else if (e.key === 'p' || e.key === 'P') openPresenter();
    else if (e.key === 'f' || e.key === 'F') { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch {} }
  });
  document.getElementById('prev').addEventListener('click', () => go(current - 1));
  document.getElementById('next').addEventListener('click', () => go(current + 1));
  document.getElementById('present').addEventListener('click', openPresenter);
  addEventListener('hashchange', () => go((parseInt(location.hash.slice(1), 10) || 1) - 1));
}

// ── Session timer ───────────────────────────────────────────────────────────
const clockEl = document.getElementById('clock');
let t0 = 0, held = 0, running = false;
const elapsedMs = () => held + (running ? Date.now() - t0 : 0);
function paintClock() {
  if (!clockEl) return;
  const s = Math.floor(elapsedMs() / 1000);
  clockEl.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
function toggleClock() {
  if (running) { held += Date.now() - t0; running = false; }
  else { t0 = Date.now(); running = true; }
  if (clockEl) clockEl.classList.toggle('run', running);
  paintClock(); sendState();
}
if (clockEl) clockEl.addEventListener('click', toggleClock);
setInterval(() => { paintClock(); if (running) sendState(); }, 1000);

// ── The presenter window on the second screen ───────────────────────────────
const sync = makeSync('deck', (msg) => {
  if (msg.type === 'next') go(current + 1);
  else if (msg.type === 'prev') go(current - 1);
  else if (msg.type === 'first') go(0);
  else if (msg.type === 'goto' && typeof msg.slide === 'number') go(msg.slide - 1);
  else if (msg.type === 'timer') toggleClock();
  else if (msg.type === 'hello') sendState();
});
// the preview iframe in the presenter window is this same page in mini view
addEventListener('message', (e) => {
  if (e.data && e.data.deck === 'goto' && typeof e.data.slide === 'number') go(e.data.slide - 1);
});

function sendState() {
  if (MINI) return;
  const s = slides[current], nx = slides[current + 1];
  sync.send({
    type: 'state',
    state: {
      slide: current + 1,
      total: slides.length,
      title: clean(s && s.dataset.title),
      note: (s && s.dataset.notes) || '',
      nextTitle: clean(nx && nx.dataset.title),
      ms: elapsedMs(),
      running,
    },
  });
}

function openPresenter() {
  const w = window.open('notes.html', 'ixdf-presenter', 'width=1280,height=860');
  if (!w) { alert('Allow pop-ups for this page, then press P again — or just open notes.html in a second window.'); return; }
  window.presenterWindow = w;
  setTimeout(sendState, 800);
  setTimeout(sendState, 2000);
}

// ── The work: a canvas of everything, dragged without end ───────────────────
const WORK = [
  ['Product', 'TimelyCare', 'Physician and patient apps, end to end — plus the design system underneath them.', 'ink'],
  ['Research', 'Bopinc', 'Senior global UX designer. Research was not a phase there, it was the whole job.', ''],
  ['Taught', 'Built, Not Prompted', 'Non-developers shipping deployed MVPs with AI tools.', 'blue'],
  ['Built', 'Focus', 'A free screenwriting PWA for film school students. Offline first, no sign-up.', 'blue'],
  ['Built', 'KayKav LMS', 'Courses, lessons, quizzes and grading — designed it, then built it.', 'ink'],
  ['Film', 'More Than a Game', 'Documentary for a state mental health agency.', 'ink'],
  ['Product', 'Toptal', 'Senior product designer on client work, in parallel with the studio.', ''],
  ['Taught', 'Druids Alpha', 'A masterclass on AI and the business of design.', ''],
  ['Studio', 'Multimudia Studios', 'Product design, documentary, creative production, education.', 'blue'],
  ['Built', 'StudioOS', 'A studio management platform for a childrens hobby school. Deployed, then security-audited.', ''],
  ['Film', 'FNPH Kaduna', 'A documentary shoot inside a federal neuro-psychiatric hospital.', ''],
  ['Motion', 'CompIntel', 'An eight-scene motion film, animated in the browser.', 'ink'],
  ['Built', 'TailorTab', 'Order management for working tailors.', ''],
  ['Built', 'RentTrack', 'Property management for multi-unit landlords — PRD through to a prompt pack.', ''],
  ['Built', 'Lumière by Bee', 'A photography pricing site that answers the question before the call.', ''],
  ['Report', 'Matasa360', 'Multi-platform campaign reporting, rebuilt with corrected data.', ''],
  ['Scale', '150+ trained', 'Across two cohorts, the LMS, physical classes and pro bono sessions.', 'ink'],
  ['Base', 'Kaduna, Nigeria', 'Where all of it is made.', 'blue'],
];
// Picture tiles sit in the same field: drop these files in and they join the canvas.
const WORK_IMGS = ['work-1.jpg', 'work-2.jpg', 'work-3.jpg', 'work-4.jpg', 'work-5.jpg', 'work-6.jpg'];

const COLS = 6, CELL_W = 440, CELL_H = 520, TILE_W = 400;
const world = document.getElementById('world');
const tiles = [];

if (world) {
  const items = [];
  WORK.forEach((w, i) => items.push({ kind: 'text', w, i }));
  WORK_IMGS.forEach((f) => items.push({ kind: 'img', file: f }));
  // interleave so pictures land among the words rather than in a block at the end
  const order = [];
  let ti = 0, ii = 0;
  const texts = items.filter((x) => x.kind === 'text');
  const imgs = items.filter((x) => x.kind === 'img');
  while (ti < texts.length || ii < imgs.length) {
    for (let k = 0; k < 3 && ti < texts.length; k++) order.push(texts[ti++]);
    if (ii < imgs.length) order.push(imgs[ii++]);
  }

  order.forEach((item, i) => {
    const el = document.createElement('article');
    el.style.setProperty('--d', String(i * 40));
    el.style.width = `${TILE_W}px`;
    el.style.height = `${i % 3 === 1 ? 460 : 380}px`;
    if (item.kind === 'text') {
      const [k, n, t, tone] = item.w;
      el.className = `tile tile-in ${tone}`.trim();
      el.innerHTML = `<p class="tk">${k}</p><div><p class="tn">${n}</p><p class="tt">${t}</p></div>`;
    } else {
      el.className = 'tile tile-in tile-shot';
      el.dataset.img = item.file;
      el.dataset.alt = 'a picture of the work';
    }
    world.append(el);
    const col = i % COLS, row = Math.floor(i / COLS);
    tiles.push({ el, bx: col * CELL_W, by: row * CELL_H + ((i * 37) % 70) });
  });
  // the picture tiles were added after the first image pass, so fill them now
  world.querySelectorAll('[data-img]').forEach((slot) => {
    const img = new Image();
    img.className = 'shot-img';
    img.addEventListener('load', () => { slot.classList.add('has-img'); slot.prepend(img); });
    img.addEventListener('error', () => {
      slot.classList.add('no-img');
      slot.innerHTML = `<p class="shot-wait"><b>images/${slot.dataset.img}</b><span>a picture of the work</span></p>`;
    });
    img.src = `images/${slot.dataset.img}`;
  });
}

const FIELD_W = COLS * CELL_W;
const FIELD_H = Math.max(1, Math.ceil(tiles.length / COLS)) * CELL_H;
const mod = (v, m) => ((v % m) + m) % m;
let panX = -120, panY = -40, vx = -0.16, vy = -0.05, dragging = false;

function paintWorld() {
  for (const t of tiles) {
    const x = mod(t.bx + panX, FIELD_W) - TILE_W;
    const y = mod(t.by + panY, FIELD_H) - 470;
    t.el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }
}

function tick() {
  if (!dragging) {
    panX += vx; panY += vy;
    vx += (-0.16 - vx) * 0.02;
    vy += (-0.05 - vy) * 0.02;
    paintWorld();
  }
  requestAnimationFrame(tick);
}

const canvas = document.querySelector('.canvas');
if (canvas) {
  let px = 0, py = 0, lastX = 0, lastY = 0, lastT = 0;
  const scaleK = () => 1920 / (stage.getBoundingClientRect().width || 1920);
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; canvas.classList.add('dragging');
    px = lastX = e.clientX; py = lastY = e.clientY; lastT = Date.now();
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const k = scaleK();
    panX += (e.clientX - px) * k; panY += (e.clientY - py) * k;
    px = e.clientX; py = e.clientY;
    paintWorld();
    const now = Date.now();
    if (now - lastT > 60) { lastX = e.clientX; lastY = e.clientY; lastT = now; }
  });
  const endDrag = (e) => {
    if (!dragging) return;
    const dt = Math.max(16, Date.now() - lastT), k = scaleK();
    vx = Math.max(-28, Math.min(28, ((e.clientX - lastX) * k / dt) * 12));
    vy = Math.max(-28, Math.min(28, ((e.clientY - lastY) * k / dt) * 12));
    dragging = false; canvas.classList.remove('dragging');
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
}
paintWorld();
requestAnimationFrame(tick);

// ── Demo: flip a switch, meet a default ─────────────────────────────────────
const switches = [...document.querySelectorAll('#switches .sw')];
const looks = [...document.querySelectorAll('.look')];
function showLook(name) {
  looks.forEach((l) => l.classList.toggle('on', l.dataset.look === name));
  switches.forEach((s) => s.classList.toggle('on', s.dataset.look === name));
}
switches.forEach((s) => s.addEventListener('click', () => showLook(s.classList.contains('on') ? 'brief' : s.dataset.look)));

// ── Demo: the swap test ─────────────────────────────────────────────────────
const swapBtn = document.getElementById('swap-btn');
if (swapBtn) {
  const page = document.getElementById('swap-page');
  const brands = [
    { name: 'Northwind', mark: 'N', line: 'Logistics, handled.' },
    { name: 'Clarity', mark: 'C', line: 'Analytics, handled.' },
    { name: 'Pinecrest', mark: 'P', line: 'Payments, handled.' },
  ];
  let bi = 0;
  swapBtn.addEventListener('click', () => {
    bi = (bi + 1) % brands.length;
    const b = brands[bi];
    page.querySelector('.sp-mark').textContent = b.mark;
    page.querySelector('.sp-name').textContent = b.name;
    page.querySelector('.sp-line').textContent = b.line;
    document.getElementById('swap-count').textContent = `${bi + 1} of ${brands.length} — still fine, isn't it?`;
  });
}

if (!MINI) {
  addEventListener('keydown', (e) => {
    if (!slides[current] || !slides[current].classList.contains('demo-slide')) return;
    const i = ['1', '2', '3', '4'].indexOf(e.key);
    if (i >= 0 && switches[i]) { e.preventDefault(); showLook(switches[i].classList.contains('on') ? 'brief' : switches[i].dataset.look); }
    if (e.key === '0') showLook('brief');
  });
}

go(Math.max(0, (parseInt(location.hash.slice(1), 10) || 1) - 1));

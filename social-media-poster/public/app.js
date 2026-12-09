'use strict';

const $ = (sel) => document.querySelector(sel);

// Simple glyphs. Each sits in a chip and floats on its own rhythm.
const ICONS = {
  youtube:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M2 6.5A3.5 3.5 0 0 1 5.5 3h13A3.5 3.5 0 0 1 22 6.5v11a3.5 3.5 0 0 1-3.5 3.5h-13A3.5 3.5 0 0 1 2 17.5v-11zM10 9v6l5-3-5-3z"/></svg>',
  facebook:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9z"/></svg>',
  instagram:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm0 2a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H7zm5 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM17 6.5a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/></svg>',
  threads:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 12a3.5 3.5 0 1 1-1.2-2.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  tiktok:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3h3c.3 2.6 2 4.3 4.5 4.6v3c-1.6 0-3.1-.5-4.5-1.4V16a5 5 0 1 1-5-5v3a2 2 0 1 0 2 2V3z"/></svg>',
};

// Each thread takes its platform's colour, plus a second colour for the twist.
const BRAND = {
  youtube: ['#ff0000', '#ffd1d1'],
  facebook: ['#1877f2', '#bcd8ff'],
  instagram: ['#e1306c', '#fdc468'],
  threads: ['#111111', '#f2f2f2'],
  tiktok: ['#fe2c55', '#25f4ee'],
};

const els = {
  drop: $('#drop'),
  file: $('#file'),
  dropText: $('#drop-text'),
  progress: $('#progress'),
  fileRow: $('#file-row'),
  fileName: $('#file-name'),
  reveal: $('#reveal'),
  caption: $('#caption'),
  post: $('#post'),
  hint: $('#post-hint'),
  platforms: $('#platforms'),
  log: $('#log'),
  theme: $('#theme'),
};

const STATUS_TEXT = {
  queued: 'Waiting to start',
  uploading: 'Uploading…',
  uploaded: 'Uploaded. Add your audio in the tab that opened, then publish.',
  opened: 'Opened in your browser. Upload the video there, add audio, then publish.',
  error: 'Something went wrong',
};

const state = {
  upload: null, // { id, name, size }
  platforms: [],
  lastStatus: {}, // platform id -> last status we logged
  jobId: null,
  jobDone: true,
};

// ---------- theme ----------

// Browsers can block site storage. The theme still works without it.
function savedTheme() {
  try {
    return localStorage.getItem('theme');
  } catch {
    return null;
  }
}

function applyTheme(name) {
  document.documentElement.dataset.theme = name;
  els.theme.textContent = name === 'black' ? 'Switch to paper' : 'Switch to black';
  try {
    localStorage.setItem('theme', name);
  } catch {
    /* not remembered, but the page still works */
  }
}

els.theme.addEventListener('click', () => {
  applyTheme(document.documentElement.dataset.theme === 'black' ? 'paper' : 'black');
});

applyTheme(savedTheme() === 'black' ? 'black' : 'paper');

// ---------- small helpers ----------

async function api(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function log(text) {
  if (els.log.querySelector('.muted')) els.log.innerHTML = '';
  const li = document.createElement('li');
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  li.textContent = `${time}  ${text}`;
  els.log.prepend(li);
}

function formatSize(bytes) {
  if (bytes > 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}

// The one caption. Every platform card reads from here.
function caption() {
  return els.caption.value;
}

function cardFor(id) {
  return els.platforms.querySelector(`.card[data-id="${id}"]`);
}

function selectedCards() {
  return [...els.platforms.querySelectorAll('.card')].filter((card) => card.querySelector('.include input').checked);
}

function overLimit(card) {
  return caption().length > Number(card.dataset.limit);
}

// Update every card's preview and counter from the one caption box.
function refreshCards() {
  const text = caption();
  for (const card of els.platforms.querySelectorAll('.card')) {
    const limit = Number(card.dataset.limit);
    const preview = card.querySelector('[data-preview]');
    preview.textContent = text || 'Your caption will appear here.';
    preview.classList.toggle('empty', !text);
    const count = card.querySelector('.count');
    count.textContent = `${text.length} / ${limit}`;
    count.classList.toggle('over', text.length > limit);
  }
  updatePostButton();
}

function updatePostButton() {
  const cards = selectedCards();
  const tooLong = cards.filter(overLimit);
  const busy = state.jobId && !state.jobDone;
  els.post.disabled = !state.upload || cards.length === 0 || tooLong.length > 0 || busy;

  if (!state.upload) els.hint.textContent = 'Upload a video to begin.';
  else if (cards.length === 0) els.hint.textContent = 'Pick at least one platform.';
  else if (tooLong.length) {
    const names = tooLong.map((c) => c.querySelector('strong').textContent).join(', ');
    els.hint.textContent = `Too long for ${names}. Shorten the caption above or untick them.`;
  } else els.hint.textContent = `Ready to send to ${cards.length} platform${cards.length === 1 ? '' : 's'}.`;
}

// ---------- upload ----------

function uploadFile(file) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api/upload?name=${encodeURIComponent(file.name)}`);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) els.progress.value = (event.loaded / event.total) * 100;
    };
    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        /* keep empty */
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new Error(data.error || 'Upload failed.'));
    };
    xhr.onerror = () => reject(new Error('Upload failed. Is the app still running?'));
    xhr.send(file);
  });
}

async function handleFile(file) {
  if (!file) return;
  els.dropText.textContent = `Uploading ${file.name}…`;
  els.progress.hidden = false;
  els.progress.value = 0;
  els.post.disabled = true;
  try {
    state.upload = await uploadFile(file);
    els.fileName.textContent = `${state.upload.name} (${formatSize(state.upload.size)})`;
    els.fileRow.hidden = false;
    els.dropText.textContent = 'Video ready. Drop another to replace it.';
    log(`Video ready: ${state.upload.name}`);
  } catch (err) {
    state.upload = null;
    els.dropText.textContent = err.message;
    log(`Upload failed: ${err.message}`);
  } finally {
    els.progress.hidden = true;
    updatePostButton();
  }
}

els.file.addEventListener('change', () => handleFile(els.file.files[0]));

['dragenter', 'dragover'].forEach((type) =>
  els.drop.addEventListener(type, (event) => {
    event.preventDefault();
    els.drop.classList.add('over');
  }),
);
['dragleave', 'drop'].forEach((type) =>
  els.drop.addEventListener(type, (event) => {
    event.preventDefault();
    els.drop.classList.remove('over');
  }),
);
els.drop.addEventListener('drop', (event) => handleFile(event.dataTransfer.files[0]));

els.reveal.addEventListener('click', () => {
  if (!state.upload) return;
  api('/api/reveal', { method: 'POST', body: JSON.stringify({ uploadId: state.upload.id }) }).catch((err) =>
    log(err.message),
  );
});

// ---------- the thread: a rope physics simulation on a canvas ----------
//
// Each platform hangs from the source box on its own rope. Every rope is a
// chain of points linked by fixed-length segments, pulled down by gravity.
// You can drag a platform's knob (the bead at the top of its card), or grab
// any point on a string and pull it. Let go and the rope swings back.

const SEGMENTS = 22; // points per rope
const GRAVITY = 0.42;
const DAMPING = 0.99;
const ITERATIONS = 10; // constraint passes per frame: more = stiffer string

const thread = {
  canvas: $('#thread'),
  ctx: null,
  W: 0,
  H: 0,
  anchor: { x: 0, y: 0 }, // where the source box's string starts
  ropes: [],
  drag: null,
};
thread.ctx = thread.canvas.getContext('2d');

// Canvas coordinates for a pointer event.
function localXY(event) {
  const box = thread.canvas.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
}

// Where a platform's knob rests: centred on its card, just above the card.
function restPoint(index) {
  const zone = thread.canvas.getBoundingClientRect();
  const card = els.platforms.children[index];
  if (!card) return { x: thread.W / 2, y: thread.H - 6 };
  const cr = card.getBoundingClientRect();
  return { x: cr.left + cr.width / 2 - zone.left, y: thread.H - 6 };
}

// Keep the canvas sized to its box, and move the anchor under the source box.
function sizeThread() {
  const box = thread.canvas.getBoundingClientRect();
  if (!box.width) return; // hidden on small screens
  const oldW = thread.W;
  const oldH = thread.H;
  thread.W = box.width;
  thread.H = box.height;

  const dpr = window.devicePixelRatio || 1;
  thread.canvas.width = Math.round(box.width * dpr);
  thread.canvas.height = Math.round(box.height * dpr);
  thread.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const src = $('#source').getBoundingClientRect();
  thread.anchor = { x: src.left + src.width / 2 - box.left, y: 6 };

  // Keep each knob in the same relative place when the window size changes.
  if (oldW) {
    for (const rope of thread.ropes) {
      rope.knob.x *= thread.W / oldW;
      rope.knob.y *= thread.H / oldH;
    }
  }
}

// Lay a rope out from the anchor to its knob, with a little slack so it sags.
function initRope(rope) {
  const A = thread.anchor;
  const E = rope.knob;
  const dist = Math.hypot(E.x - A.x, E.y - A.y);
  rope.total = Math.max(dist * 1.08, 140); // total string length
  rope.seg = rope.total / SEGMENTS;
  const slack = rope.total - dist;

  rope.pts = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    const t = i / SEGMENTS;
    const x = A.x + (E.x - A.x) * t;
    const y = A.y + (E.y - A.y) * t + Math.sin(Math.PI * t) * slack * 0.5;
    rope.pts.push({ x, y, px: x, py: y });
  }
}

function initThread() {
  sizeThread();
  thread.ropes = state.platforms.map((p, index) => {
    const [color, accent] = BRAND[p.id] || ['#777777', '#dddddd'];
    return { id: p.id, index, color, accent, knob: { x: 0, y: 0 }, pts: [], total: 0, seg: 0, grab: null };
  });
  for (const rope of thread.ropes) {
    rope.knob = restPoint(rope.index);
    initRope(rope);
  }
}

// One physics step for one rope.
function simulate(rope) {
  const pts = rope.pts;
  const last = pts.length - 1;
  const A = thread.anchor;

  // Ends are pinned: one to the source box, one to the knob.
  for (const [p, x, y] of [[pts[0], A.x, A.y], [pts[last], rope.knob.x, rope.knob.y]]) {
    p.x = x; p.y = y; p.px = x; p.py = y;
  }

  // Verlet integration: move each free point by its last motion plus gravity.
  for (let i = 1; i < last; i++) {
    const p = pts[i];
    if (p === rope.grab) continue; // a point being dragged follows the pointer
    const vx = (p.x - p.px) * DAMPING;
    const vy = (p.y - p.py) * DAMPING;
    p.px = p.x;
    p.py = p.y;
    p.x += vx;
    p.y += vy + GRAVITY;
  }

  // Keep every segment at its length.
  for (let k = 0; k < ITERATIONS; k++) {
    for (let i = 0; i < last; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const aFixed = i === 0 || a === rope.grab;
      const bFixed = i + 1 === last || b === rope.grab;
      if (aFixed && bFixed) continue;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1e-4;
      const diff = (d - rope.seg) / d;
      let wa = 0.5;
      let wb = 0.5;
      if (aFixed) { wa = 0; wb = 1; }
      else if (bFixed) { wa = 1; wb = 0; }

      a.x += dx * diff * wa;
      a.y += dy * diff * wa;
      b.x -= dx * diff * wb;
      b.y -= dy * diff * wb;
    }
  }
}

// Draw a smooth curve through the rope's points, with an optional offset.
function curvePath(ctx, pts, ox, oy) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x + ox, pts[0].y + oy);
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = (pts[i].x + pts[i + 1].x) / 2 + ox;
    const midY = (pts[i].y + pts[i + 1].y) / 2 + oy;
    ctx.quadraticCurveTo(pts[i].x + ox, pts[i].y + oy, midX, midY);
  }
  const end = pts[pts.length - 1];
  ctx.lineTo(end.x + ox, end.y + oy);
}

function drawRope(rope) {
  const ctx = thread.ctx;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // soft shadow under the string
  curvePath(ctx, rope.pts, 1.5, 3.5);
  ctx.strokeStyle = 'rgba(40, 30, 10, 0.28)';
  ctx.lineWidth = 6;
  ctx.stroke();

  // the string itself, in the platform colour
  curvePath(ctx, rope.pts, 0, 0);
  ctx.strokeStyle = rope.color;
  ctx.lineWidth = 5;
  ctx.stroke();

  // twisted-strand look: a fine dashed second colour
  curvePath(ctx, rope.pts, 0, 0);
  ctx.strokeStyle = rope.accent;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([3, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  // light catching the top edge
  curvePath(ctx, rope.pts, -1, -1.2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function drawKnob(rope) {
  const ctx = thread.ctx;
  const { x, y } = rope.knob;
  const r = rope.hot ? 11 : 9;

  ctx.save();
  ctx.shadowColor = 'rgba(40, 30, 10, 0.35)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  const g = ctx.createRadialGradient(x - 3, y - 3, 1, x, y, r);
  g.addColorStop(0, rope.accent);
  g.addColorStop(1, rope.color);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

function drawAnchor() {
  const ctx = thread.ctx;
  const { x, y } = thread.anchor;
  ctx.fillStyle = '#8c8476';
  ctx.strokeStyle = '#3b352c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function tick() {
  const { ctx, W, H } = thread;
  ctx.clearRect(0, 0, W, H);
  if (W) {
    for (const rope of thread.ropes) simulate(rope);
    for (const rope of thread.ropes) drawRope(rope);
    for (const rope of thread.ropes) drawKnob(rope);
    drawAnchor();
  }
  requestAnimationFrame(tick);
}

// Hit tests
function knobAt(x, y) {
  return thread.ropes.find((r) => Math.hypot(x - r.knob.x, y - r.knob.y) < 14) || null;
}

function pointAt(x, y) {
  let best = null;
  let bestDist = 12;
  for (const rope of thread.ropes) {
    for (let i = 1; i < rope.pts.length - 1; i++) {
      const p = rope.pts[i];
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < bestDist) {
        bestDist = d;
        best = { rope, point: p };
      }
    }
  }
  return best;
}

// Keep a knob inside the zone and within the string's length.
function moveKnob(rope, x, y) {
  const A = thread.anchor;
  const dx = x - A.x;
  const dy = y - A.y;
  const maxLen = rope.total * 0.97;
  const d = Math.hypot(dx, dy);
  let nx = x;
  let ny = y;
  if (d > maxLen) {
    nx = A.x + (dx * maxLen) / d;
    ny = A.y + (dy * maxLen) / d;
  }
  rope.knob.x = Math.min(Math.max(nx, 4), thread.W - 4);
  rope.knob.y = Math.min(Math.max(ny, 4), thread.H - 4);
}

thread.canvas.addEventListener('pointerdown', (event) => {
  const p = localXY(event);
  const knob = knobAt(p.x, p.y);
  if (knob) {
    thread.drag = { type: 'knob', rope: knob };
  } else {
    const hit = pointAt(p.x, p.y);
    if (!hit) return;
    hit.rope.grab = hit.point;
    thread.drag = { type: 'point', rope: hit.rope, point: hit.point };
  }
  thread.canvas.setPointerCapture(event.pointerId);
  thread.canvas.classList.add('grabbing');
  event.preventDefault();
});

thread.canvas.addEventListener('pointermove', (event) => {
  const p = localXY(event);
  if (!thread.drag) {
    const hot = knobAt(p.x, p.y);
    for (const rope of thread.ropes) rope.hot = rope === hot;
    thread.canvas.style.cursor = hot || pointAt(p.x, p.y) ? 'grab' : 'default';
    return;
  }
  if (thread.drag.type === 'knob') {
    moveKnob(thread.drag.rope, p.x, p.y);
  } else {
    const pt = thread.drag.point;
    pt.x = Math.min(Math.max(p.x, 0), thread.W);
    pt.y = Math.min(Math.max(p.y, 0), thread.H);
    pt.px = pt.x;
    pt.py = pt.y;
  }
});

function endDrag() {
  if (thread.drag && thread.drag.type === 'point') thread.drag.rope.grab = null;
  thread.drag = null;
  thread.canvas.classList.remove('grabbing');
}
thread.canvas.addEventListener('pointerup', endDrag);
thread.canvas.addEventListener('pointercancel', endDrag);
thread.canvas.addEventListener('pointerleave', () => {
  for (const rope of thread.ropes) rope.hot = false;
});

// Double-click a knob to snap its thread back to where its card is.
thread.canvas.addEventListener('dblclick', (event) => {
  const p = localXY(event);
  const rope = knobAt(p.x, p.y);
  if (!rope) return;
  rope.knob = restPoint(rope.index);
  initRope(rope);
});

new ResizeObserver(() => sizeThread()).observe(thread.canvas);

// ---------- platform cards (read-only: they follow the one caption) ----------

function buildCard(p) {
  const card = document.createElement('article');
  card.className = 'card';
  card.dataset.id = p.id;
  card.dataset.limit = p.captionLimit;
  card.innerHTML = `
    <div class="card-head">
      <span class="icon" aria-hidden="true">${ICONS[p.id] || ''}</span>
      <label class="include"><input type="checkbox" checked> <strong></strong></label>
      <span class="mode ${p.mode}">${p.mode === 'api' ? 'Auto upload' : 'Browser'}</span>
    </div>
    <p class="preview" data-preview></p>
    <p class="count"></p>
    <p class="status" data-status>Not posted yet</p>
    <p class="setup">${p.setup}</p>
    <div class="card-actions">
      <button type="button" class="ghost" data-copy>Copy caption</button>
      <button type="button" class="ghost" data-open>Open ${p.name}</button>
    </div>
    <a class="link" data-link hidden target="_blank" rel="noopener"></a>
    <label class="done"><input type="checkbox" data-done> Published</label>
  `;
  card.querySelector('strong').textContent = p.name;

  card.querySelector('.include input').addEventListener('change', () => {
    card.classList.toggle('unchecked', !card.querySelector('.include input').checked);
    updatePostButton();
  });

  card.querySelector('[data-copy]').addEventListener('click', async (event) => {
    try {
      await navigator.clipboard.writeText(caption());
      event.target.textContent = 'Copied';
      setTimeout(() => (event.target.textContent = 'Copy caption'), 1500);
    } catch {
      log(`${p.name}: could not copy automatically. Select the caption above and copy it.`);
    }
  });

  card.querySelector('[data-open]').addEventListener('click', () => {
    api('/api/open', { method: 'POST', body: JSON.stringify({ platform: p.id }) }).catch((err) => log(err.message));
  });

  return card;
}

function renderPlatforms(list) {
  els.platforms.innerHTML = '';
  for (const p of list) els.platforms.appendChild(buildCard(p));
  refreshCards();
  try {
    initThread();
  } catch (err) {
    // The cards still work without the thread.
    showProblem(`The thread could not start: ${err.message}`);
  }
}

// Show a problem on the page, so it is never silent.
function showProblem(message) {
  els.hint.textContent = message;
  els.hint.style.color = 'var(--bad)';
  log(message);
}

window.addEventListener('error', (event) => showProblem(`Script error: ${event.message}`));
window.addEventListener('unhandledrejection', (event) =>
  showProblem(`Something failed: ${event.reason?.message || event.reason}`),
);

els.caption.addEventListener('input', refreshCards);

// ---------- posting ----------

function applyJob(job) {
  for (const item of job.items) {
    const card = cardFor(item.platform);
    if (!card) continue;
    const statusEl = card.querySelector('[data-status]');
    const linkEl = card.querySelector('[data-link]');

    statusEl.textContent = item.status === 'error' ? `Failed: ${item.message}` : item.message || STATUS_TEXT[item.status];
    statusEl.className = `status ${item.status}`;
    card.classList.toggle('working', item.status === 'uploading' || item.status === 'queued');

    if (item.link) {
      linkEl.href = item.link;
      linkEl.textContent = item.link;
      linkEl.hidden = false;
    }

    if (state.lastStatus[item.platform] !== item.status) {
      state.lastStatus[item.platform] = item.status;
      const name = card.querySelector('strong').textContent;
      const messages = {
        uploading: `${name}: uploading`,
        uploaded: `${name}: uploaded, tab opened`,
        opened: `${name}: tab opened`,
        error: `${name}: ${item.message}`,
      };
      if (messages[item.status]) log(messages[item.status]);
    }
  }
}

async function pollJob(jobId) {
  try {
    const job = await api(`/api/posts/${jobId}`);
    applyJob(job);
    if (!job.done) {
      setTimeout(() => pollJob(jobId), 1200);
      return;
    }
    state.jobDone = true;
    log('All selected platforms are done. Finish each tab: add audio, then publish.');
  } catch (err) {
    log(`Lost contact with the app: ${err.message}`);
    state.jobDone = true;
  }
  updatePostButton();
}

els.post.addEventListener('click', async () => {
  const cards = selectedCards();
  if (!state.upload || !cards.length) return;

  state.lastStatus = {};
  state.jobDone = false;
  for (const card of els.platforms.querySelectorAll('.card')) {
    card.querySelector('[data-status]').className = 'status';
    card.querySelector('[data-status]').textContent = 'Not posted yet';
    card.querySelector('[data-link]').hidden = true;
  }
  updatePostButton();
  log(`Sending to ${cards.map((c) => c.querySelector('strong').textContent).join(', ')}`);

  try {
    const job = await api('/api/posts', {
      method: 'POST',
      body: JSON.stringify({
        uploadId: state.upload.id,
        platforms: cards.map((card) => ({ id: card.dataset.id, caption: caption() })),
      }),
    });
    state.jobId = job.id;
    applyJob(job);
    pollJob(job.id);
  } catch (err) {
    log(`Could not start: ${err.message}`);
    state.jobDone = true;
    updatePostButton();
  }
});

els.platforms.addEventListener('change', (event) => {
  if (event.target.matches('[data-done]')) {
    const name = event.target.closest('.card').querySelector('strong').textContent;
    if (event.target.checked) log(`${name}: marked as published`);
  }
});

// ---------- start ----------

async function init() {
  requestAnimationFrame(tick);
  try {
    state.platforms = await api('/api/platforms');
  } catch (err) {
    showProblem(`Could not load the platforms: ${err.message}. Is the server still running?`);
    return;
  }
  renderPlatforms(state.platforms);
}

init();

'use strict';

const $ = (sel) => document.querySelector(sel);

// Simple monochrome glyphs. Each sits in a white chip and floats on its own rhythm.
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
  linked: {}, // platform id -> caption still follows the master caption
  lastStatus: {}, // platform id -> last status we logged
  jobId: null,
};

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

function cardFor(id) {
  return els.platforms.querySelector(`.card[data-id="${id}"]`);
}

function selectedCards() {
  return [...els.platforms.querySelectorAll('.card')].filter((card) => card.querySelector('.include input').checked);
}

function updatePostButton() {
  const count = selectedCards().length;
  els.post.disabled = !state.upload || count === 0 || (state.jobId && !state.jobDone);
  if (!state.upload) els.hint.textContent = 'Upload a video to begin.';
  else if (count === 0) els.hint.textContent = 'Pick at least one platform.';
  else els.hint.textContent = `Ready to send to ${count} platform${count === 1 ? '' : 's'}.`;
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

// ---------- platform cards ----------

function buildCard(p) {
  const card = document.createElement('article');
  card.className = 'card';
  card.dataset.id = p.id;
  card.innerHTML = `
    <div class="card-head">
      <span class="icon" aria-hidden="true">${ICONS[p.id] || ''}</span>
      <label class="include"><input type="checkbox" checked> <strong></strong></label>
      <span class="mode ${p.mode}">${p.mode === 'api' ? 'Auto upload' : 'Browser'}</span>
    </div>
    <textarea rows="4" aria-label="${p.name} caption"></textarea>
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

  const textarea = card.querySelector('textarea');
  const count = card.querySelector('.count');
  textarea.maxLength = p.captionLimit;
  const refreshCount = () => {
    count.textContent = `${textarea.value.length} / ${p.captionLimit}`;
  };
  textarea.addEventListener('input', () => {
    // Typing in a card's own box stops it from following the master caption.
    state.linked[p.id] = false;
    refreshCount();
  });
  card.refreshCount = refreshCount;
  refreshCount();

  card.querySelector('.include input').addEventListener('change', updatePostButton);

  card.querySelector('[data-copy]').addEventListener('click', async (event) => {
    try {
      await navigator.clipboard.writeText(textarea.value);
      event.target.textContent = 'Copied';
      setTimeout(() => (event.target.textContent = 'Copy caption'), 1500);
    } catch {
      textarea.select();
      log(`${p.name}: press Ctrl+C or Cmd+C to copy the caption.`);
    }
  });

  card.querySelector('[data-open]').addEventListener('click', () => {
    api('/api/open', { method: 'POST', body: JSON.stringify({ platform: p.id }) }).catch((err) => log(err.message));
  });

  return card;
}

function renderPlatforms(list) {
  els.platforms.innerHTML = '';
  for (const p of list) {
    state.linked[p.id] = true;
    els.platforms.appendChild(buildCard(p));
  }
}

els.caption.addEventListener('input', () => {
  for (const card of els.platforms.querySelectorAll('.card')) {
    if (!state.linked[card.dataset.id]) continue;
    card.querySelector('textarea').value = els.caption.value;
    card.refreshCount();
  }
});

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

  els.post.disabled = true;
  state.lastStatus = {};
  state.jobDone = false;
  for (const card of els.platforms.querySelectorAll('.card')) {
    card.querySelector('[data-status]').className = 'status';
    card.querySelector('[data-status]').textContent = 'Not posted yet';
    card.querySelector('[data-link]').hidden = true;
  }
  log(`Sending to ${cards.map((c) => c.querySelector('strong').textContent).join(', ')}`);

  try {
    const job = await api('/api/posts', {
      method: 'POST',
      body: JSON.stringify({
        uploadId: state.upload.id,
        platforms: cards.map((card) => ({
          id: card.dataset.id,
          caption: card.querySelector('textarea').value,
        })),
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
  try {
    state.platforms = await api('/api/platforms');
    renderPlatforms(state.platforms);
    updatePostButton();
  } catch (err) {
    els.hint.textContent = `Could not load platforms: ${err.message}`;
  }
}

init();

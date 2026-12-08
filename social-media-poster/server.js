'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { Transform } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { findPlatform, publicPlatform, PLATFORMS } = require('./lib/platforms');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const STORAGE_DIR = path.join(ROOT, 'storage');
const ALLOWED_EXT = new Set(['.mp4', '.mov', '.m4v', '.webm']);
const STATIC_FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
};

loadEnvFile(path.join(ROOT, '.env'));

const PORT = Number(process.env.PORT) || 3300;
const MAX_UPLOAD_BYTES = (Number(process.env.MAX_UPLOAD_MB) || 4096) * 1024 * 1024;
const OPEN_BROWSER = process.env.OPEN_BROWSER !== 'false';
const TAB_DELAY_MS = 800;

fs.mkdirSync(STORAGE_DIR, { recursive: true });

const uploads = new Map(); // id -> { id, name, path, size }
const jobs = new Map(); // id -> job

// ---------- helpers ----------

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function isLocalHost(hostHeader) {
  // Blocks DNS-rebinding attacks: only answer to localhost names.
  return /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(hostHeader || '');
}

function cleanName(name) {
  const base = path.basename(String(name || 'video.mp4')).replace(/[^A-Za-z0-9._ -]+/g, '_').slice(0, 120);
  return base || 'video.mp4';
}

function readJson(req, limit = 256 * 1024) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > limit) {
        req.destroy();
        reject(httpError(413, 'Request too large.'));
      }
    });
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        reject(httpError(400, 'Request body must be JSON.'));
      }
    });
    req.on('error', reject);
  });
}

function run(cmd, args) {
  const child = spawn(cmd, args, { detached: true, stdio: 'ignore', windowsVerbatimArguments: true });
  child.on('error', (err) => console.error(`Could not run ${cmd}: ${err.message}`));
  child.unref();
}

function openUrl(url) {
  if (!OPEN_BROWSER) {
    console.log(`[browser off] would open ${url}`);
    return;
  }
  if (process.platform === 'darwin') run('open', [url]);
  else if (process.platform === 'win32') run('cmd', ['/c', 'start', '""', url]);
  else run('xdg-open', [url]);
}

function revealFile(file) {
  if (process.platform === 'darwin') run('open', ['-R', file]);
  else if (process.platform === 'win32') run('explorer', [`/select,${file}`]);
  else run('xdg-open', [path.dirname(file)]);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function titleFrom(caption, fileName) {
  const firstLine = String(caption || '').split(/\r?\n/).find((line) => line.trim()) || '';
  return (firstLine.trim() || path.parse(fileName).name).slice(0, 100);
}

// ---------- uploads ----------

async function handleUpload(req, res, url) {
  const name = cleanName(url.searchParams.get('name'));
  const ext = path.extname(name).toLowerCase();
  if (!ALLOWED_EXT.has(ext)) throw httpError(400, 'Use an MP4, MOV, M4V or WEBM file.');

  const declared = Number(req.headers['content-length']) || 0;
  if (declared > MAX_UPLOAD_BYTES) {
    throw httpError(413, 'That file is over the upload limit. Raise MAX_UPLOAD_MB in .env to allow it.');
  }

  const id = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  const filePath = path.join(STORAGE_DIR, id);
  let size = 0;
  const limiter = new Transform({
    transform(chunk, _enc, cb) {
      size += chunk.length;
      if (size > MAX_UPLOAD_BYTES) return cb(httpError(413, 'That file is over the upload limit.'));
      cb(null, chunk);
    },
  });

  try {
    await pipeline(req, limiter, fs.createWriteStream(filePath));
  } catch (err) {
    fs.rmSync(filePath, { force: true });
    throw err;
  }

  const upload = { id, name, path: filePath, size };
  uploads.set(id, upload);
  sendJson(res, 200, { id, name, size });
}

// ---------- posting jobs ----------

function startJob(body) {
  const upload = uploads.get(body.uploadId);
  if (!upload) throw httpError(400, 'Upload the video first.');

  const wanted = Array.isArray(body.platforms) ? body.platforms : [];
  const seen = new Set();
  const items = [];
  for (const entry of wanted) {
    const platform = findPlatform(entry?.id);
    if (!platform) throw httpError(400, `Unknown platform: ${entry?.id}`);
    if (seen.has(platform.id)) continue;
    seen.add(platform.id);

    const caption = typeof entry.caption === 'string' ? entry.caption : '';
    if (caption.length > platform.captionLimit) {
      throw httpError(400, `${platform.name} allows ${platform.captionLimit} characters. Yours has ${caption.length}.`);
    }
    items.push({ platform: platform.id, caption, status: 'queued', message: '', link: '' });
  }
  if (!items.length) throw httpError(400, 'Pick at least one platform.');

  const job = { id: crypto.randomUUID(), upload, items, done: false };
  jobs.set(job.id, job);
  runJob(job).catch((err) => console.error(err));
  return job;
}

async function runJob(job) {
  // Browser-only tabs open first, so you can start on them while API uploads run.
  const usesApi = (item) => {
    const platform = findPlatform(item.platform);
    return platform.apiCapable && platform.configured();
  };
  const ordered = [...job.items.filter((item) => !usesApi(item)), ...job.items.filter(usesApi)];

  for (const item of ordered) {
    const platform = findPlatform(item.platform);
    let tabUrl = null;
    try {
      if (platform.apiCapable && platform.configured()) {
        item.status = 'uploading';
        item.message = `Uploading to ${platform.name}. Large files can take a few minutes.`;
        const result = await platform.upload({
          filePath: job.upload.path,
          title: titleFrom(item.caption, job.upload.name),
          caption: item.caption,
        });
        item.status = 'uploaded';
        item.link = result.url;
        item.message = 'Uploaded. Add your audio in the tab that just opened, then publish.';
        tabUrl = result.editUrl || platform.uploadUrl;
      } else {
        item.status = 'opened';
        item.message = 'Opened in your browser. Upload the video there, add your audio, then publish.';
        tabUrl = platform.uploadUrl;
      }
    } catch (err) {
      // Upload failed: say so, and still open the site so you can finish by hand.
      item.status = 'error';
      item.message = `${err.message} Opened ${platform.name} so you can upload it there.`;
      tabUrl = platform.uploadUrl;
      console.error(`[${platform.name}] ${err.message}`);
    }

    if (tabUrl) {
      openUrl(tabUrl);
      await sleep(TAB_DELAY_MS); // give the browser a moment between tabs
    }
  }
  job.done = true;
}

function jobView(job) {
  return { id: job.id, done: job.done, items: job.items.map((item) => ({ ...item })) };
}

// ---------- routes ----------

const server = http.createServer(async (req, res) => {
  try {
    if (!isLocalHost(req.headers.host)) throw httpError(403, 'Forbidden');
    const url = new URL(req.url, 'http://localhost');
    const { pathname } = url;

    if (req.method === 'GET' && STATIC_FILES[pathname]) {
      const [file, type] = STATIC_FILES[pathname];
      const body = await fs.promises.readFile(path.join(PUBLIC_DIR, file));
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
      return res.end(body);
    }

    if (req.method === 'GET' && pathname === '/api/platforms') {
      return sendJson(res, 200, PLATFORMS.map(publicPlatform));
    }

    if (req.method === 'POST' && pathname === '/api/upload') {
      return await handleUpload(req, res, url);
    }

    if (req.method === 'POST' && pathname === '/api/posts') {
      const job = startJob(await readJson(req));
      return sendJson(res, 202, jobView(job));
    }

    const jobMatch = pathname.match(/^\/api\/posts\/([0-9a-f-]{36})$/);
    if (req.method === 'GET' && jobMatch) {
      const job = jobs.get(jobMatch[1]);
      if (!job) throw httpError(404, 'Unknown post.');
      return sendJson(res, 200, jobView(job));
    }

    if (req.method === 'POST' && pathname === '/api/open') {
      const body = await readJson(req);
      const platform = findPlatform(body.platform);
      if (!platform) throw httpError(400, 'Unknown platform.');
      openUrl(platform.uploadUrl);
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/reveal') {
      const body = await readJson(req);
      const upload = uploads.get(body.uploadId);
      if (!upload) throw httpError(404, 'Upload not found.');
      revealFile(upload.path);
      return sendJson(res, 200, { ok: true });
    }

    throw httpError(404, 'Not found.');
  } catch (err) {
    const status = err.status || 500;
    if (status === 500) console.error(err);
    if (!res.headersSent) sendJson(res, status, { error: err.message || 'Something went wrong.' });
    else res.end();
  }
});

server.listen(PORT, '127.0.0.1', () => {
  const address = `http://localhost:${PORT}`;
  console.log(`SOCIAL MEDIA POSTER is running at ${address}`);
  console.log('Press Ctrl+C to stop.');
  openUrl(address);
});

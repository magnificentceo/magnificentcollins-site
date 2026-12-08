'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { Readable } = require('node:stream');

const MIME = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/x-m4v',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
};

function mimeFor(file) {
  return MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
}

function env(name) {
  return (process.env[name] || '').trim();
}

// fetch() throws a bare "fetch failed" when the network is down; say what really happened.
async function call(platformName, url, options) {
  try {
    return await fetch(url, options);
  } catch (err) {
    throw new Error(`Could not reach ${platformName} (${err.cause?.code || err.message}). Check your internet connection.`);
  }
}

// ---------- YouTube (Data API v3, resumable upload) ----------

let youtubeToken = { value: '', expiresAt: 0 };

async function youtubeAccessToken() {
  if (youtubeToken.value && youtubeToken.expiresAt > Date.now() + 60_000) {
    return youtubeToken.value;
  }
  const body = new URLSearchParams({
    client_id: env('YOUTUBE_CLIENT_ID'),
    client_secret: env('YOUTUBE_CLIENT_SECRET'),
    refresh_token: env('YOUTUBE_REFRESH_TOKEN'),
    grant_type: 'refresh_token',
  });
  const res = await call('Google', 'https://oauth2.googleapis.com/token', { method: 'POST', body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(`YouTube sign-in failed: ${data.error_description || data.error || res.status}`);
  }
  youtubeToken = { value: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return youtubeToken.value;
}

async function uploadToYouTube({ filePath, title, caption }) {
  const token = await youtubeAccessToken();
  const size = fs.statSync(filePath).size;
  const privacy = ['private', 'unlisted', 'public'].includes(env('YOUTUBE_PRIVACY'))
    ? env('YOUTUBE_PRIVACY')
    : 'private';

  const init = await call(
    'YouTube',
    'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Length': String(size),
        'X-Upload-Content-Type': mimeFor(filePath),
      },
      body: JSON.stringify({
        snippet: { title, description: caption, categoryId: '10' }, // 10 = Music
        status: { privacyStatus: privacy, selfDeclaredMadeForKids: false },
      }),
    },
  );
  if (!init.ok) {
    throw new Error(`YouTube rejected the upload (${init.status}): ${await init.text()}`);
  }
  const location = init.headers.get('location');
  if (!location) throw new Error('YouTube did not return an upload address.');

  const put = await call('YouTube', location, {
    method: 'PUT',
    headers: { 'Content-Type': mimeFor(filePath), 'Content-Length': String(size) },
    body: Readable.toWeb(fs.createReadStream(filePath)),
    duplex: 'half',
  });
  const data = await put.json().catch(() => ({}));
  if (!put.ok || !data.id) {
    throw new Error(`YouTube upload failed (${put.status}): ${data.error?.message || 'no video id returned'}`);
  }
  return {
    url: `https://youtu.be/${data.id}`,
    editUrl: `https://studio.youtube.com/video/${data.id}/edit`,
  };
}

// ---------- Facebook Page video (Graph API) ----------

async function uploadToFacebook({ filePath, caption }) {
  const token = env('FACEBOOK_PAGE_ACCESS_TOKEN');
  const pageId = env('FACEBOOK_PAGE_ID');
  const version = env('FACEBOOK_GRAPH_VERSION') || 'v21.0';
  const publish = env('FACEBOOK_PUBLISH') === 'true';

  const form = new FormData();
  form.append('description', caption);
  form.append('published', publish ? 'true' : 'false');
  form.append('source', await fs.openAsBlob(filePath, { type: mimeFor(filePath) }), path.basename(filePath));

  const res = await call('Facebook', `https://graph.facebook.com/${version}/${pageId}/videos`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.id) {
    throw new Error(`Facebook rejected the upload: ${data.error?.message || res.status}`);
  }
  return {
    url: `https://www.facebook.com/${pageId}/videos/${data.id}`,
    editUrl: `https://www.facebook.com/${pageId}/videos/${data.id}`,
  };
}

// ---------- Registry ----------
// apiCapable + configured() => the app uploads for you.
// Otherwise the app opens uploadUrl in your browser and you do the upload.

const PLATFORMS = [
  {
    id: 'youtube',
    name: 'YouTube',
    uploadUrl: 'https://studio.youtube.com/',
    captionLimit: 5000,
    apiCapable: true,
    configured: () => Boolean(env('YOUTUBE_CLIENT_ID') && env('YOUTUBE_CLIENT_SECRET') && env('YOUTUBE_REFRESH_TOKEN')),
    setup: 'Add YouTube API keys to .env to upload automatically. Until then, this opens YouTube Studio.',
    upload: uploadToYouTube,
  },
  {
    id: 'facebook',
    name: 'Facebook',
    uploadUrl: 'https://www.facebook.com/',
    captionLimit: 5000,
    apiCapable: true,
    configured: () => Boolean(env('FACEBOOK_PAGE_ID') && env('FACEBOOK_PAGE_ACCESS_TOKEN')),
    setup: 'Add your Facebook Page ID and token to .env to upload automatically. Until then, this opens Facebook.',
    upload: uploadToFacebook,
  },
  {
    id: 'instagram',
    name: 'Instagram',
    uploadUrl: 'https://www.instagram.com/',
    captionLimit: 2200,
    apiCapable: false,
    setup: 'Opens Instagram. Use the create button to upload the video, then add your audio.',
  },
  {
    id: 'threads',
    name: 'Threads',
    uploadUrl: 'https://www.threads.net/',
    captionLimit: 500,
    apiCapable: false,
    setup: 'Opens Threads. Use the compose box to attach the video, then add your audio.',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    uploadUrl: 'https://www.tiktok.com/upload?lang=en',
    captionLimit: 2200,
    apiCapable: false,
    setup: 'Opens the TikTok upload page. Add the video and your sound there.',
  },
];

function findPlatform(id) {
  if (typeof id !== 'string') return undefined;
  return PLATFORMS.find((p) => p.id === id);
}

function publicPlatform(p) {
  const configured = p.apiCapable ? p.configured() : false;
  return {
    id: p.id,
    name: p.name,
    mode: p.apiCapable && configured ? 'api' : 'browser',
    captionLimit: p.captionLimit,
    setup: p.setup,
  };
}

module.exports = { PLATFORMS, findPlatform, publicPlatform, mimeFor };

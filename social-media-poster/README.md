# SOCIAL MEDIA POSTER

A small app that runs on your computer. You drop in a video, write one caption, and pick the platforms. It sends the video where it can, opens the rest for you, and leaves the last step (adding your audio and pressing publish) to you.

It is not part of the website. Cloudflare only publishes `site/`, and this folder sits outside it.

## What it does with each platform

| Platform  | What happens                                                                 |
|-----------|------------------------------------------------------------------------------|
| YouTube   | Uploads the video for you as a **private** draft, then opens YouTube Studio. |
| Facebook  | Uploads to your Page as an **unpublished** video, then opens Facebook.       |
| Instagram | Opens instagram.com. Your caption is one click away (Copy caption).          |
| Threads   | Opens threads.net. Your caption is one click away.                           |
| TikTok    | Opens the TikTok upload page. Your caption is one click away.                |

YouTube and Facebook can take the upload because both have a developer API you can sign in to. Instagram, Threads and TikTok are opened in your browser instead. Their APIs need extra app approval, or need the video hosted at a public web address first, so the app leaves that upload to you. Every selected platform gets a browser tab, and you finish each one by adding the audio and publishing.

## Setup (once)

You need Node.js 20 or newer. Check with `node -v`.

```bash
cd social-media-poster
cp .env.example .env
npm start
```

The app opens at http://localhost:3300 and tries to open it in your browser. Leave the window running while you post. Press Ctrl+C in the terminal to stop it.

With no keys in `.env`, every platform runs in browser mode. That already works. Add keys only for the platforms you want uploaded for you.

### YouTube setup (optional)

1. Go to Google Cloud Console and create a project.
2. Turn on **YouTube Data API v3** for that project.
3. Under **OAuth consent screen**, choose External, and add your own Google account under **Test users**.
4. Under **Credentials**, create an **OAuth client ID** of type **Desktop app**. Copy the client ID and client secret into `.env`.
5. Get a refresh token. Open the OAuth Playground at https://developers.google.com/oauthplayground, click the gear icon, tick **Use your own OAuth credentials**, and paste your client ID and secret. In the left panel, pick the scope `https://www.googleapis.com/auth/youtube.upload`, click **Authorize APIs**, sign in, then **Exchange authorization code for tokens**. Copy the **Refresh token** into `YOUTUBE_REFRESH_TOKEN`.

Set the consent screen to **In production** once it works. Apps left in "Testing" get refresh tokens that expire after seven days, and then uploads stop.

### Facebook setup (optional)

1. Create a Meta app at https://developers.facebook.com and add the Facebook Login product.
2. In the Graph API Explorer, get a Page access token for the Page you post to, with the `pages_manage_posts` and `pages_read_engagement` permissions. Exchange it for a long-lived token.
3. Put your Page ID and the token into `.env`.

Tokens from Meta expire, so if Facebook uploads start failing with a token error, make a new token and update `.env`.

## Using it

1. Drop your video on the first box, or click it to choose the file. Wait for "Video ready".
2. Type your caption in the top box. It fills every platform card you have not edited on its own.
3. Untick any platform you do not want this time.
4. Press **Post to selected platforms**.
5. For each tab that opens, add your audio, then publish. Tick **Published** on the card when you are done.

The **Show file** button opens the folder with your video, so you can drag it into a browser tab if the upload page needs it. Each card has **Copy caption** for the caption and **Open** to reopen its tab.

## Settings (`.env`)

| Setting | What it does |
|---------|--------------|
| `PORT` | Port the app runs on. Default 3300. |
| `MAX_UPLOAD_MB` | Largest video the app accepts. Default 4096 (4 GB). |
| `OPEN_BROWSER` | `true` opens tabs for you. Set `false` to turn that off. |
| `YOUTUBE_PRIVACY` | `private` (default), `unlisted` or `public`. Keep it private until your audio is in. |
| `FACEBOOK_PUBLISH` | `false` (default) saves a draft. `true` publishes straight away. |

## Files

- `server.js` runs the app, handles uploads and opens browser tabs.
- `lib/platforms.js` holds the platform list and the YouTube and Facebook upload code. Add a platform here.
- `public/` is the page you see.
- `storage/` holds the videos you upload. It is git-ignored and you can delete it any time.
- `.env` holds your keys. It is git-ignored. Never paste it into chat or commit it.

## Limits to know

- The app keeps its list of uploads in memory. If you restart it, drop the video in again.
- Uploads run one at a time. Browser-only tabs open first, then each upload starts, so a big video does not hold up the others.
- Facebook uploads go to the Page as a regular video, not a Reel.
- Instagram and Threads can take uploads through their APIs, but only if the video sits at a public web address. Hosting for that is not set up here. Say the word if you want it added.

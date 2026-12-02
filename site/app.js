(function () {
  "use strict";

  var data = window.SITE_DATA;
  if (!data) return;

  // Accent color (set in data/releases.js to match the featured cover)
  if (data.accent) document.documentElement.style.setProperty("--accent", data.accent);

  var SECONDARY = ["All platforms", "Buy on Amazon"];

  // Brand colors for each service. A service not listed here gets a plain gray button.
  var BRAND = {
    "Spotify": "#1ED760",
    "Apple Music": "#FA243C",
    "YouTube": "#FF0000",
    "YouTube Music": "#FF0000",
    "Amazon Music": "#25D1DA",
    "Deezer": "#A238FF",
    "TIDAL": "#FFFFFF",
    "Audiomack": "#FFA200",
    "Pandora": "#3668FF",
    "Boomplay": "#00FFFF",
    "Anghami": "#7E4BD8",
    "iHeart": "#F0284A",
    "Instagram": "#E4405F",
    "TikTok": "#25F4EE",
    "Facebook": "#0866FF"
  };
  // Platform icons in assets/icons/ (Font Awesome Free, CC BY 4.0; Simple Icons, CC0; Arcticons, CC BY-SA 4.0).
  // Services without an icon show a colored dot instead.
  var ICONS = {
    "Spotify": "spotify.svg",
    "Apple Music": "apple-music.svg",
    "YouTube": "youtube.svg",
    "YouTube Music": "youtube-music.svg",
    "Amazon Music": "amazon-music.svg",
    "Deezer": "deezer.svg",
    "TIDAL": "tidal.svg",
    "Audiomack": "audiomack.svg",
    "Pandora": "pandora.svg",
    "iHeart": "iheart.svg",
    "Boomplay": "boomplay.svg",
    "Anghami": "anghami.svg",
    "Instagram": "instagram.svg",
    "TikTok": "tiktok.svg",
    "Facebook": "facebook.svg"
  };
  function brandAttrs(service, attrs) {
    if (BRAND[service]) {
      var style = "--brand:" + BRAND[service];
      attrs.className += " btn-brand";
      if (ICONS[service]) {
        style += ";--icon:url('assets/icons/" + ICONS[service] + "')";
        attrs.className += " has-icon";
      }
      attrs.style = style;
    }
    return attrs;
  }
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December"];

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === "text") node.textContent = attrs[k];
        else if (k === "className") node.className = attrs[k];
        else if (k === "style") node.style.cssText = attrs[k]; // set through CSSOM so the security policy allows it
        else node.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  // Dates are written as YYYY-MM-DD and read without time zones, so they never shift a day.
  function parts(iso) {
    var p = iso.split("-");
    return { y: +p[0], m: +p[1], d: +p[2] };
  }
  function formatDate(iso) {
    var p = parts(iso);
    return MONTHS[p.m - 1] + " " + p.d + ", " + p.y;
  }

  function visible(links) {
    return links.filter(function (l) { return !l.hidden && l.url; });
  }

  function coverImg(release, className, eager) {
    var img = el("img", {
      className: className,
      src: release.cover,
      alt: "Cover art for " + release.title,
      width: "600", height: "600",
      decoding: "async"
    });
    if (!eager) img.setAttribute("loading", "lazy");
    return img;
  }

  function linkButtons(release, solidFirst) {
    var links = visible(release.links);
    var main = links.filter(function (l) { return SECONDARY.indexOf(l.service) === -1; });
    var extra = links.filter(function (l) { return SECONDARY.indexOf(l.service) !== -1; });

    var frag = document.createDocumentFragment();
    var grid = el("ul", { className: "btn-grid", "aria-label": "Listen to " + release.title });
    main.forEach(function (l, i) {
      var a = el("a", brandAttrs(l.service, {
        className: "btn" + (solidFirst && i === 0 ? " btn-primary" : ""),
        href: l.url, target: "_blank", rel: "noopener",
        "aria-label": "Listen to " + release.title + " on " + l.service + " (opens in a new tab)"
      }), [el("span", { className: "btn-label", text: l.service })]);
      grid.appendChild(el("li", null, [a]));
    });
    frag.appendChild(grid);

    if (extra.length) {
      var ul = el("ul", { className: "extra-links" });
      extra.forEach(function (l) {
        var label = l.service === "All platforms" ? "More platforms" : l.service;
        ul.appendChild(el("li", null, [el("a", {
          href: l.url, target: "_blank", rel: "noopener",
          "aria-label": label + " for " + release.title + " (opens in a new tab)", text: label
        })]));
      });
      frag.appendChild(ul);
    }
    return frag;
  }

  // Lyrics: a panel that opens under the buttons. Only shown when lyrics are filled in.
  function lyricsPanel(r) {
    var text = (r.lyrics || "").trim();
    if (!text) return null;
    return el("details", { className: "sub-panel lyrics", id: "lyrics-" + r.id }, [
      el("summary", { className: "sub-toggle" }, [el("span", { text: "Lyrics" }), el("span", { className: "sub-icon", "aria-hidden": "true" })]),
      el("div", { className: "lyrics-text", text: text })
    ]);
  }

  // Lyrics can also live in their own plain text file: site/lyrics/<song id>.txt
  // (for example lyrics/i-dey.txt). The file is only requested the first time a song is
  // opened. If there is no file, nothing is shown.
  function watchLyricsFile(r, details, body) {
    function onToggle() {
      if (!details.open) return;
      details.removeEventListener("toggle", onToggle);
      fetch("lyrics/" + encodeURIComponent(r.id) + ".txt", { cache: "no-cache" })
        .then(function (res) {
          var type = res.headers.get("content-type") || "";
          return res.ok && type.indexOf("text/plain") === 0 ? res.text() : "";
        })
        .then(function (text) {
          var panel = lyricsPanel({ id: r.id, lyrics: text });
          if (!panel) return;
          body.insertBefore(panel, body.querySelector(".sub-panel.comments"));
        })
        .catch(function () { /* no lyrics file: show nothing */ });
    }
    details.addEventListener("toggle", onToggle);
  }

  // Comments on each song. Comments are saved to the site's own database (D1) through
  // /api/comments and appear after they are approved in /admin. The panel only shows
  // when a Turnstile key is set in data/releases.js, so the site is unchanged until then.
  var cfg = data.comments || {};
  var commentsOn = cfg.provider === "native" && !!cfg.turnstileSiteKey;
  var turnstileLoading = null;

  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve();
    if (turnstileLoading) return turnstileLoading;
    turnstileLoading = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true;
      s.onload = function () { resolve(); };
      s.onerror = function () { turnstileLoading = null; reject(); };
      document.head.appendChild(s);
    });
    return turnstileLoading;
  }

  function commentDate(unixSeconds) {
    var d = new Date(unixSeconds * 1000);
    return MONTHS[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear();
  }

  function commentForm(r, list) {
    var form = el("form", { className: "comment-form", novalidate: "novalidate" });
    var nameId = "cname-" + r.id;
    var bodyId = "cbody-" + r.id;
    var name = el("input", { type: "text", id: nameId, maxlength: "40", autocomplete: "nickname", className: "field" });
    var body = el("textarea", { id: bodyId, maxlength: "1000", rows: "4", className: "field" });
    // Hidden from people, filled in by spam bots. The server ignores submissions that fill it in.
    var trap = el("input", { type: "text", name: "website", tabindex: "-1", autocomplete: "off", className: "hp-field", "aria-hidden": "true" });
    var captcha = el("div", { className: "turnstile-box" });
    var send = el("button", { type: "submit", className: "btn btn-solid", text: "Post comment" });
    var msg = el("p", { className: "comment-status", role: "status", "aria-live": "polite" });
    var token = "";
    var widget = null;

    form.appendChild(el("label", { "for": nameId, text: "Name (optional)" }));
    form.appendChild(name);
    form.appendChild(el("label", { "for": bodyId, text: "Your comment" }));
    form.appendChild(body);
    form.appendChild(trap);
    form.appendChild(captcha);
    form.appendChild(send);
    form.appendChild(msg);
    form.appendChild(el("p", { className: "comment-note", text: "Comments appear after they are approved. Please don't include links." }));

    loadTurnstile().then(function () {
      widget = window.turnstile.render(captcha, {
        sitekey: cfg.turnstileSiteKey,
        theme: "dark",
        callback: function (t) { token = t; },
        "expired-callback": function () { token = ""; },
        "error-callback": function () { token = ""; }
      });
    }, function () {
      msg.textContent = "The spam check could not load. Please refresh the page to try again.";
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!body.value.trim()) { msg.textContent = "Please write a comment first."; body.focus(); return; }
      if (!token) { msg.textContent = "Please complete the spam check first."; return; }
      send.disabled = true;
      msg.textContent = "Sending…";
      fetch("/api/comments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          song: r.id, name: name.value, body: body.value,
          website: trap.value, "cf-turnstile-response": token
        })
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (out) {
          return { ok: res.ok, out: out };
        });
      }).then(function (result) {
        if (result.ok) {
          form.reset();
          msg.textContent = "Thank you. Your comment will appear after it's approved.";
        } else {
          msg.textContent = result.out.error || "Your comment could not be sent. Please try again.";
        }
      }).catch(function () {
        msg.textContent = "Your comment could not be sent. Check your connection and try again.";
      }).then(function () {
        send.disabled = false;
        token = "";
        if (window.turnstile && widget !== null) window.turnstile.reset(widget);
      });
    });
    return form;
  }

  function renderComments(r, box) {
    var list = el("ul", { className: "comment-list", "aria-label": "Comments on " + r.title });
    var status = el("p", { className: "comment-status", role: "status", "aria-live": "polite", text: "Loading comments…" });
    box.appendChild(status);
    box.appendChild(list);
    fetch("/api/comments?song=" + encodeURIComponent(r.id), { cache: "no-cache" })
      .then(function (res) { if (!res.ok) throw new Error("load"); return res.json(); })
      .then(function (out) {
        status.textContent = out.comments.length ? "" : "No comments yet. Be the first to write one.";
        out.comments.forEach(function (c) {
          list.appendChild(el("li", { className: "comment-item" }, [
            el("p", { className: "comment-meta", text: c.name + " · " + commentDate(c.created_at) }),
            el("p", { className: "comment-body", text: c.body })
          ]));
        });
      })
      .catch(function () {
        status.textContent = "Comments could not load. Please try again in a moment.";
      });
    box.appendChild(commentForm(r, list));
  }

  function commentsPanel(r) {
    if (!commentsOn || r.comments === false) return null;
    var box = el("div", { className: "comment-box", id: "comments-" + r.id });
    box.hidden = true;
    var btn = el("button", {
      type: "button", className: "btn comment-toggle", "aria-expanded": "false",
      "aria-controls": "comments-" + r.id
    }, [el("span", { className: "btn-label", text: "Comments & reviews" })]);
    var loaded = false;
    btn.addEventListener("click", function () {
      var opening = box.hidden;
      box.hidden = !opening;
      btn.setAttribute("aria-expanded", String(opening));
      btn.querySelector(".btn-label").textContent = opening ? "Hide comments" : "Comments & reviews";
      if (opening && !loaded) { loaded = true; renderComments(r, box); }
    });
    return el("div", { className: "sub-panel comments" }, [btn, box]);
  }

  var releases = data.releases.slice().sort(function (a, b) {
    return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
  });
  var featured = releases.filter(function (r) { return r.id === data.featured; })[0] || releases[0];

  // Latest release
  var latest = document.getElementById("latest");
  latest.appendChild(coverImg(featured, "latest-cover", true));
  latest.appendChild(el("div", null, [
    el("p", { className: "eyebrow", text: "Latest release" }),
    el("h2", { id: "latest-title", text: featured.title }),
    el("p", { className: "date", text: "Released " + formatDate(featured.date) }),
    linkButtons(featured, true),
    (featured.lyrics || commentsOn) ? el("p", { className: "more-link" }, [el("a", {
      href: "#song-" + featured.id, id: "featured-more",
      text: (featured.lyrics && commentsOn) ? "Lyrics & comments" : (featured.lyrics ? "Lyrics" : "Comments & reviews")
    })]) : null
  ]));

  // Catalogue grouped by year, newest first
  var catalogue = document.getElementById("catalogue");
  var years = {};
  var order = [];
  releases.forEach(function (r) {
    var y = parts(r.date).y;
    if (!years[y]) { years[y] = []; order.push(y); }
    years[y].push(r);
  });
  order.forEach(function (y) {
    var list = el("ul", { className: "release-list" });
    years[y].forEach(function (r) {
      var info = el("div", null, [
        el("h4", { text: r.title }),
        el("p", { className: "date", text: formatDate(r.date) }),
        r.id === featured.id ? el("span", { className: "badge-latest", text: "Latest" }) : null
      ]);
      var toggle = el("span", { className: "toggle", "aria-hidden": "true" }, [
        el("span", { className: "label-open", text: "Listen" }),
        el("span", { className: "label-close", text: "Close" })
      ]);
      var body = el("div", { className: "release-body" }, [linkButtons(r, false), lyricsPanel(r), commentsPanel(r)]);
      var details = el("details", { className: "release glass", id: "song-" + r.id }, [
        el("summary", { "aria-label": r.title + ", released " + formatDate(r.date) + ". Show streaming links." },
          [coverImg(r, "release-cover", false), info, toggle]),
        body
      ]);
      if (!(r.lyrics || "").trim()) watchLyricsFile(r, details, body);
      list.appendChild(el("li", null, [details]));
    });
    catalogue.appendChild(el("div", { className: "year-group" }, [
      el("h3", { className: "year", text: String(y) }), list
    ]));
  });

  // Open a song directly when the address ends with #song-<id>
  function openSongFromHash() {
    if (location.hash.indexOf("#song-") !== 0) return;
    var target = document.getElementById(location.hash.slice(1));
    if (target) { target.open = true; target.scrollIntoView(); }
  }
  openSongFromHash();
  window.addEventListener("hashchange", openSongFromHash);
  // The featured song gets a "Lyrics" link when its lyrics live in a text file.
  if (!(featured.lyrics || "").trim() && !document.getElementById("featured-more")) {
    fetch("lyrics/" + encodeURIComponent(featured.id) + ".txt", { method: "HEAD", cache: "no-cache" })
      .then(function (res) {
        var type = res.headers.get("content-type") || "";
        if (!res.ok || type.indexOf("text/plain") !== 0) return;
        var link = el("a", { href: "#song-" + featured.id, id: "featured-more", className: "btn lyrics-btn gloss",
          text: commentsOn ? "Read the lyrics & comments" : "Read the lyrics" });
        link.addEventListener("click", openFeaturedLyrics);
        var target = latest.querySelector(".btn-grid");
        var holder = el("p", { className: "more-link" }, [link]);
        var extras = latest.querySelector(".extra-links");
        (extras || target).insertAdjacentElement("afterend", holder);
      })
      .catch(function () { /* no lyrics file */ });
  }
  function openFeaturedLyrics() {
    var song = document.getElementById("song-" + featured.id);
    if (!song) return;
    song.open = true;
    var tries = 0;
    (function openPanel() {
      var lyr = document.getElementById("lyrics-" + featured.id);
      if (lyr) { lyr.open = true; lyr.scrollIntoView(); return; }
      if (++tries < 20) setTimeout(openPanel, 100);
    })();
  }

  var moreLink = document.getElementById("featured-more");
  if (moreLink) moreLink.addEventListener("click", function () {
    var song = document.getElementById("song-" + featured.id);
    if (song) song.open = true;
    var lyr = document.getElementById("lyrics-" + featured.id);
    if (lyr) lyr.open = true;
  });

  // About
  var about = document.getElementById("about-text");
  var aboutLines = data.artist.about || [];
  if (aboutLines.length) {
    aboutLines.forEach(function (t) { about.appendChild(el("p", { text: t })); });
  } else {
    document.getElementById("about").hidden = true;
    var aboutNav = document.querySelector('.nav a[href="#about"]');
    if (aboutNav) aboutNav.parentNode.hidden = true;
  }

  // Artist profiles and social media
  function profileList(listId, items) {
    var list = document.getElementById(listId);
    items.filter(function (p) { return p.url && !p.hidden; }).forEach(function (p) {
      list.appendChild(el("li", null, [el("a", brandAttrs(p.service, {
        className: "btn", href: p.url, target: "_blank", rel: "noopener",
        "aria-label": "Magnificent Collins on " + p.service + " (opens in a new tab)"
      }), [el("span", { className: "btn-label", text: p.service })])]));
    });
    return list.children.length;
  }
  profileList("profiles", data.artist.profiles);
  if (profileList("socials", data.artist.socials || [])) {
    document.getElementById("socials-block").hidden = false;
  }

  // Optional artist photo (only shown when a real photo path is set in the data file)
  if (data.artist.photo) {
    var photo = document.getElementById("artist-photo");
    photo.src = data.artist.photo;
    photo.alt = "Magnificent Collins";
    photo.hidden = false;
  }

  // Share
  var pageUrl = location.origin && location.origin !== "null"
    ? location.origin + location.pathname.replace(/index\.html$/, "")
    : location.href;
  var urlBox = document.getElementById("share-url");
  var status = document.getElementById("share-status");
  var shareBtn = document.getElementById("share-btn");
  urlBox.value = pageUrl;

  function copy() {
    function done() { status.textContent = "Link copied."; }
    function fallback() {
      urlBox.focus();
      urlBox.select();
      try {
        if (document.execCommand("copy")) { done(); return; }
      } catch (e) { /* ignore */ }
      status.textContent = "Press and hold the address above to copy it.";
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(pageUrl).then(done, fallback);
    } else {
      fallback();
    }
  }

  if (navigator.share) {
    shareBtn.addEventListener("click", function () {
      navigator.share({
        title: "Magnificent Collins",
        text: "Listen to Magnificent Collins. Get edified.",
        url: pageUrl
      }).catch(function () { /* closed by user */ });
    });
  } else {
    shareBtn.hidden = true;
  }
  document.getElementById("copy-btn").addEventListener("click", copy);

  document.getElementById("year").textContent = new Date().getFullYear();

  // Gloss on touch and hover: buttons and song rows get a highlight that follows the
  // pointer and a sheen that sweeps across when tapped.
  document.querySelectorAll(".btn, .release > summary, .sub-toggle").forEach(function (n) {
    n.classList.add("gloss");
  });
  function glossPoint(target, e) {
    var r = target.getBoundingClientRect();
    target.style.setProperty("--gx", (e.clientX - r.left) + "px");
    target.style.setProperty("--gy", (e.clientY - r.top) + "px");
  }
  document.addEventListener("pointermove", function (e) {
    var t = e.target.closest && e.target.closest(".gloss");
    if (t && e.pointerType === "mouse") glossPoint(t, e);
  }, { passive: true });
  document.addEventListener("pointerdown", function (e) {
    var t = e.target.closest && e.target.closest(".gloss");
    if (!t) return;
    glossPoint(t, e);
    t.classList.remove("is-pressed");
    void t.offsetWidth; // restart the sweep if tapped again quickly
    t.classList.add("is-pressed");
    clearTimeout(t._glossTimer);
    t._glossTimer = setTimeout(function () { t.classList.remove("is-pressed"); }, 600);
  }, { passive: true });
})();

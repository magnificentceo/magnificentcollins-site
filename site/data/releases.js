/*
  MAGNIFICENT COLLINS: CATALOGUE DATA
  ------------------------------------
  This is the only file you edit to add a song.

  To add a release:
    1. Put the square cover art in assets/covers/ (for example assets/covers/new-song.jpg).
    2. Copy one release block below, paste it at the TOP of the "releases" list, and change
       the id, title, date (YYYY-MM-DD), cover path and links.
    3. To make it the featured release, set "featured" to the new id.
       Optional: change "accent" to a color from the new cover (used for highlights
       and the main Listen button). Pick a light, bright shade so dark text stays readable.
  Releases are sorted by date automatically and grouped by year on the page.

  Lyrics: paste the words between the quotes after "lyrics". Start each new line with \n
  (for example "Line one\nLine two") and a blank line between verses with \n\n.
  Leave it as "" and no Lyrics panel shows for that song.

  Comments: set "turnstileSiteKey" under "comments" to your Cloudflare Turnstile site key.
  Leave it "" and no comment panel shows. To hide comments on one song only, add  "comments": false
  to that song's block.

  Each link needs a "service" name and an exact "url". Add  "hidden": true  to keep a link
  in this file without showing a button. Services named "All platforms" and "Buy on Amazon"
  appear as smaller links under the main buttons.
*/
window.SITE_DATA = {
  "artist": {
    "name": "Magnificent Collins",
    "tagline": "Get edified.",
    "photo": null,
    "about": [
      "I am a believer in Christ who does music.",
      "My passion for music is to spread the love of God and to spread positivity to people, using the knowledge of God, the knowledge of Christ, in all ramifications of life."
    ],
    "socials": [
      { "service": "Instagram", "url": "https://www.instagram.com/magnificent_collins/" },
      { "service": "TikTok", "url": "https://www.tiktok.com/@magnificent_collins" },
      { "service": "Facebook", "url": "https://www.facebook.com/share/1MGDBXtiMi/" }
    ],
    "profiles": [
      {
        "service": "Spotify",
        "url": "https://open.spotify.com/artist/2t9vQhAiM6RhihieVwEb3i"
      },
      {
        "service": "Apple Music",
        "url": "https://music.apple.com/ng/artist/magnificent-collins/1728306773"
      },
      {
        "service": "Deezer",
        "url": "https://www.deezer.com/us/artist/252645652"
      },
      {
        "service": "YouTube",
        "url": "https://www.youtube.com/channel/UCenwrPBnJ5k8Bw74QCY3cAw"
      },
      {
        "service": "YouTube Music",
        "url": "https://music.youtube.com/channel/UCenwrPBnJ5k8Bw74QCY3cAw"
      },
      {
        "service": "Audiomack",
        "url": "https://audiomack.com/magnificentcollins"
      }
    ]
  },
  "featured": "i-dey",
  "accent": "#E3B23C",
  "comments": {
    "provider": "native",
    "turnstileSiteKey": "0x4AAAAAAGtAaXGoNtJoi3xw"
  },
  "releases": [
    {
      "id": "i-dey",
      "title": "I Dey",
      "date": "2026-11-06",
      "cover": "assets/covers/i-dey.jpg",
      "lyrics": "",
      "links": [
        {
          "service": "All platforms",
          "url": "https://distrokid.com/hyperfollow/magnificentcollins/i-dey",
          "hidden": true,
          "note": "Showed 'Available Soon' at last check. Set hidden to false once the page lists the services."
        },
        {
          "service": "Spotify",
          "url": "https://open.spotify.com/track/6Q3ehMIkXbcVZhpyDLIU1T"
        },
        {
          "service": "Spotify release",
          "url": "https://open.spotify.com/album/77TJrYADYvYFMTjz8jQtP3",
          "hidden": true,
          "note": "Single page on Spotify; the track link above is shown instead."
        },
        {
          "service": "Apple Music",
          "url": "https://music.apple.com/ng/album/i-dey-single/6830311100"
        },
        {
          "service": "YouTube",
          "url": "https://www.youtube.com/watch?v=89RIUY8oBgU"
        },
        {
          "service": "YouTube Music",
          "url": "https://music.youtube.com/watch?v=89RIUY8oBgU"
        },
        {
          "service": "Amazon Music",
          "url": "https://music.amazon.com/albums/B0HQ99DFQ5?trackAsin=B0HQ8F7782"
        },
        {
          "service": "Deezer",
          "url": "https://www.deezer.com/us/album/1137908921"
        },
        {
          "service": "TIDAL",
          "url": "https://listen.tidal.com/track/575721697"
        },
        {
          "service": "Buy on Amazon",
          "url": "https://amazon.com/dp/B0HQ8F7782"
        }
      ]
    },
    {
      "id": "i-get-backing",
      "title": "I Get Backing",
      "date": "2026-05-31",
      "cover": "assets/covers/i-get-backing.jpg",
      "lyrics": "",
      "links": [
        {
          "service": "All platforms",
          "url": "https://distrokid.com/hyperfollow/magnificentcollins/i-get-backing"
        },
        {
          "service": "Spotify",
          "url": "https://open.spotify.com/track/68HuhrnqSc3gqqGNizmRDi"
        },
        {
          "service": "Spotify release",
          "url": "https://open.spotify.com/album/4ZTgdcOOhPg074HEvG5Uh5",
          "hidden": true,
          "note": "Single page on Spotify; the track link above is shown instead."
        },
        {
          "service": "Apple Music",
          "url": "https://music.apple.com/ng/album/i-get-backing-single/6774462056"
        },
        {
          "service": "YouTube",
          "url": "https://www.youtube.com/watch?v=VPpCNT8fFdU"
        },
        {
          "service": "YouTube Music",
          "url": "https://music.youtube.com/watch?v=VPpCNT8fFdU"
        },
        {
          "service": "Amazon Music",
          "url": "https://music.amazon.com/albums/B0H38H7PKK?trackAsin=B0H38GDN2N"
        },
        {
          "service": "Deezer",
          "url": "https://www.deezer.com/us/album/993686881"
        },
        {
          "service": "TIDAL",
          "url": "https://listen.tidal.com/track/528892349"
        },
        {
          "service": "Buy on Amazon",
          "url": "https://amazon.com/dp/B0H38GDN2N"
        },
        {
          "service": "iHeart",
          "url": "https://www.iheart.com/artist/magnificent-collins-42295297/albums/i-get-backing-405484049/"
        }
      ]
    },
    {
      "id": "tomorrow-can-wait",
      "title": "Tomorrow Can Wait",
      "date": "2026-04-01",
      "cover": "assets/covers/tomorrow-can-wait.jpg",
      "lyrics": "",
      "links": [
        {
          "service": "All platforms",
          "url": "https://distrokid.com/hyperfollow/magnificentcollins/tomorrow-can-wait"
        },
        {
          "service": "Spotify",
          "url": "https://open.spotify.com/track/1GiHmO7IefWrHufcUKvLhK"
        },
        {
          "service": "Spotify release",
          "url": "https://open.spotify.com/album/5XRTpHxp6v6eyXEQqDrkv7",
          "hidden": true,
          "note": "Single page on Spotify; the track link above is shown instead."
        },
        {
          "service": "Apple Music",
          "url": "https://music.apple.com/ng/album/tomorrow-can-wait-single/1885999765"
        },
        {
          "service": "YouTube",
          "url": "https://www.youtube.com/watch?v=rmmU8oYLjTY"
        },
        {
          "service": "YouTube Music",
          "url": "https://music.youtube.com/watch?v=rmmU8oYLjTY"
        },
        {
          "service": "Amazon Music",
          "url": "https://music.amazon.com/albums/B0GSXKCWCV?trackAsin=B0GSXMT49C"
        },
        {
          "service": "Deezer",
          "url": "https://www.deezer.com/us/album/942031831"
        },
        {
          "service": "TIDAL",
          "url": "https://listen.tidal.com/track/507940826"
        },
        {
          "service": "Audiomack",
          "url": "https://audiomack.com/magnificentcollins/song/tomorrow-can-wait"
        },
        {
          "service": "Pandora",
          "url": "https://www.pandora.com/TR:198067139"
        },
        {
          "service": "Buy on Amazon",
          "url": "https://amazon.com/dp/B0GSXMT49C"
        },
        {
          "service": "iHeart",
          "url": "https://www.iheart.com/artist/magnificent-collins-42295297/albums/tomorrow-can-wait-387836145/"
        }
      ]
    },
    {
      "id": "my-mouth",
      "title": "My Mouth",
      "date": "2025-12-12",
      "cover": "assets/covers/my-mouth.jpg",
      "lyrics": "",
      "links": [
        {
          "service": "All platforms",
          "url": "https://distrokid.com/hyperfollow/magnificentcollins/my-mouth"
        },
        {
          "service": "Spotify",
          "url": "https://open.spotify.com/track/77p9kcI4hqS4FcyMR03av0"
        },
        {
          "service": "Spotify release",
          "url": "https://open.spotify.com/album/4aLtlhamjIj7XvnPMInCc0",
          "hidden": true,
          "note": "Single page on Spotify; the track link above is shown instead."
        },
        {
          "service": "Apple Music",
          "url": "https://music.apple.com/ng/album/my-mouth-single/1858660390"
        },
        {
          "service": "YouTube",
          "url": "https://www.youtube.com/watch?v=YHnwGH9hrbA"
        },
        {
          "service": "YouTube Music",
          "url": "https://music.youtube.com/watch?v=YHnwGH9hrbA"
        },
        {
          "service": "Amazon Music",
          "url": "https://music.amazon.com/albums/B0G547G3FW?trackAsin=B0G547RR18"
        },
        {
          "service": "Deezer",
          "url": "https://www.deezer.com/us/album/870471072"
        },
        {
          "service": "TIDAL",
          "url": "https://listen.tidal.com/track/478957028"
        },
        {
          "service": "Audiomack",
          "url": "https://audiomack.com/magnificentcollins/song/my-mouth"
        },
        {
          "service": "Pandora",
          "url": "https://www.pandora.com/TR:183222345"
        },
        {
          "service": "Buy on Amazon",
          "url": "https://amazon.com/dp/B0G547RR18"
        },
        {
          "service": "iHeart",
          "url": "https://www.iheart.com/artist/magnificent-collins-42295297/albums/my-mouth-364952307/"
        }
      ]
    },
    {
      "id": "never-stagger",
      "title": "Never Stagger",
      "date": "2025-09-20",
      "cover": "assets/covers/never-stagger.jpg",
      "lyrics": "",
      "links": [
        {
          "service": "All platforms",
          "url": "https://distrokid.com/hyperfollow/magnificentcollins/never-stagger"
        },
        {
          "service": "Spotify",
          "url": "https://open.spotify.com/track/4r501GMiuOn52jxw4TqTsb"
        },
        {
          "service": "Spotify release",
          "url": "https://open.spotify.com/album/2JssrXU783QL7GDE4jLFnJ",
          "hidden": true,
          "note": "Single page on Spotify; the track link above is shown instead."
        },
        {
          "service": "Apple Music",
          "url": "https://music.apple.com/us/song/never-stagger/1839129063"
        },
        {
          "service": "YouTube",
          "url": "https://www.youtube.com/watch?v=QrW_ks1ls9s"
        },
        {
          "service": "YouTube Music",
          "url": "https://music.youtube.com/watch?v=QrW_ks1ls9s"
        },
        {
          "service": "Amazon Music",
          "url": "https://music.amazon.com/albums/B0FQFBZPRK?trackAsin=B0FQFYTGLR"
        },
        {
          "service": "Deezer",
          "url": "https://www.deezer.com/us/album/818785071"
        },
        {
          "service": "TIDAL",
          "url": "https://listen.tidal.com/track/459561432"
        },
        {
          "service": "Audiomack",
          "url": "https://audiomack.com/magnificentcollins/song/never-stagger-1"
        },
        {
          "service": "Pandora",
          "url": "https://www.pandora.com/TR:172446707"
        },
        {
          "service": "Boomplay",
          "url": "https://www.boomplay.com/songs/216137522"
        },
        {
          "service": "Buy on Amazon",
          "url": "https://amazon.com/dp/B0FQFYTGLR"
        },
        {
          "service": "iHeart",
          "url": "https://www.iheart.com/artist/magnificent-collins-42295297/albums/never-stagger-349356594/"
        }
      ]
    },
    {
      "id": "waka",
      "title": "WAKA",
      "date": "2025-01-25",
      "cover": "assets/covers/waka.jpg",
      "lyrics": "",
      "links": [
        {
          "service": "Spotify",
          "url": "https://open.spotify.com/track/5uDgorlv7J4eLQumEMRibz"
        },
        {
          "service": "Spotify release",
          "url": "https://open.spotify.com/album/3ijkhotQOtXCxKkbvBzNHk",
          "hidden": true,
          "note": "Single page on Spotify; the track link above is shown instead."
        },
        {
          "service": "Apple Music",
          "url": "https://music.apple.com/ng/album/waka-single/1790392762"
        },
        {
          "service": "YouTube",
          "url": "https://www.youtube.com/watch?v=XuA7EYzbb-0"
        },
        {
          "service": "YouTube Music",
          "url": "https://music.youtube.com/watch?v=XuA7EYzbb-0"
        },
        {
          "service": "Amazon Music",
          "url": "https://music.amazon.com/albums/B0DSTVP689?trackAsin=B0DSTTFGL4"
        },
        {
          "service": "Deezer",
          "url": "https://www.deezer.com/us/album/696381121"
        },
        {
          "service": "TIDAL",
          "url": "https://listen.tidal.com/track/411159584"
        },
        {
          "service": "Audiomack",
          "url": "https://audiomack.com/magnificentcollins/song/waka"
        },
        {
          "service": "Pandora",
          "url": "https://www.pandora.com/TR:147230231"
        },
        {
          "service": "Buy on Amazon",
          "url": "https://amazon.com/dp/B0DSTTFGL4"
        }
      ]
    },
    {
      "id": "the-way-i-know-how",
      "title": "The Way I Know How (Teach My Heart) [Solo Version]",
      "date": "2024-02-02",
      "cover": "assets/covers/the-way-i-know-how.jpg",
      "lyrics": "",
      "links": [
        {
          "service": "All platforms",
          "url": "https://distrokid.com/hyperfollow/magnificentcollins/the-way-i-know-how-teach-my-heart-solo-version"
        },
        {
          "service": "Spotify",
          "url": "https://open.spotify.com/track/048mvWCmVqRYD5PykC56HO"
        },
        {
          "service": "Spotify release",
          "url": "https://open.spotify.com/album/1IrtUGnWcxwU7JqwmePNpT",
          "hidden": true,
          "note": "Single page on Spotify; the track link above is shown instead."
        },
        {
          "service": "Apple Music",
          "url": "https://music.apple.com/us/album/the-way-i-know-how-teach-my-heart-solo-version/1729087095?i=1729087096"
        },
        {
          "service": "YouTube",
          "url": "https://www.youtube.com/watch?v=-KwHfQ2uDHA"
        },
        {
          "service": "YouTube Music",
          "url": "https://music.youtube.com/watch?v=-KwHfQ2uDHA"
        },
        {
          "service": "Amazon Music",
          "url": "https://music.amazon.com/albums/B0CTLKR9KG?trackAsin=B0CTL2NRY1"
        },
        {
          "service": "Deezer",
          "url": "https://www.deezer.com/track/2643105592"
        },
        {
          "service": "TIDAL",
          "url": "https://listen.tidal.com/track/343322359"
        },
        {
          "service": "Audiomack",
          "url": "https://audiomack.com/magnificentcollins/song/the-way-i-know-how-teach-my-heart-solo-version-solo-version"
        },
        {
          "service": "Pandora",
          "url": "https://www.pandora.com/TR:115435654"
        },
        {
          "service": "Boomplay",
          "url": "https://www.boomplay.com/songs/155511912"
        },
        {
          "service": "Anghami",
          "url": "https://play.anghami.com/song/1144894420?refer=linktree"
        },
        {
          "service": "Buy on Amazon",
          "url": "https://amazon.com/dp/B0CTL2NRY1"
        },
        {
          "service": "iHeart",
          "url": "https://www.iheart.com/artist/magnificent-collins-42295297/albums/the-way-i-know-how-teach-254036818/"
        }
      ]
    }
  ]
};

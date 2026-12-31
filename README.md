# Amazon VR Store: web pages

Pages and settings for the fan-made Amazon-style store world in AltspaceVR. They're shown in-world through BS Browsers and screen panels. This is a fan project, not affiliated with Amazon.

The site is live at **https://trey228.github.io/amazon-vr-store-site/** and is published by `.github/workflows/pages.yml` on every push to `main`. Pictures are stored with Git LFS, and the workflow checks out the real files before publishing.

## How shopping works

1. Every product screen shows `images/click-to-shop.jpg`.
2. **Tapping a screen or a catalog kiosk** opens that department’s Amazon page right there. Each player has one catalog browser that moves to whatever they tap, so only one catalog is open at a time. The place it left shows the picture again.
3. **ADD TO CART**, under a screen or on a kiosk, reads the product open there: its ASIN, title, price and picture. It adds it to that player's own cart. If no product is open, the page shows "Open a product first".
4. At a checkout station, `cart.html` lists the cart. NAME + EMAIL + consent + **SEND MY LINKS** posts the cart's links to the email service in `config.js`, which emails the Amazon links (`https://www.amazon.com/dp/<ASIN>`).

| File | What it is |
| --- | --- |
| `store.json` | The screen picture; each department's Amazon link; and which department each screen and kiosk (`Kiosk_<Dept>`, by Unity name) belongs to. |
| `catalog.html?dept=…` | The old kiosk start page (no longer used in-world). |
| `cart.html?station=1…5` | The cart and checkout form on each checkout station. |
| `config.js` | `WEBHOOK_URL`, the email service (Cloudflare Worker `ittrey-email`). |

To change a department's starting Amazon page, edit its `url` in `store.json`. To change the screen picture, replace `images/click-to-shop.jpg` (16:9 works best) and bump `version`. Push, and the world picks it up the next time someone joins.

## Live screen

`live.html` plays a YouTube playlist full-screen on the big screen by the entrance (a BS Browser in the world). It no longer checks Amazon Live.

- **Which playlist:** `live.json`'s `fallbackPlaylist` (a playlist id or link). To change it, edit that and run Actions → Update Live screen playlist → Run workflow (or wait for the next hour).
- **Shared clock:** it plays like a TV channel. Everyone sees the same video at about the same second, joining doesn't restart it, and it keeps going when nobody is in the world. A headset only jumps to catch up when it is more than 45 seconds off, and then leaves it alone for a minute, so slow headsets don't keep stopping.
- **playlist.json** lists the videos and their lengths, starting at `epoch` in the playlist's order. `.github/workflows/update-live.yml` rebuilds it once an hour (`.github/scripts/update-playlist.mjs`), so adding or removing videos on YouTube is picked up automatically. Videos that are private or won't play are skipped.
- **Volume:** the bar in the bottom right (mute, −, +) is per viewer and remembered on their headset. If a headset won't start sound on its own, the mute button reads "Tap for sound".

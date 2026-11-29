# Amazon VR Store: web pages

Pages and settings for the fan-made Amazon-style store world in AltspaceVR. They're shown in-world through BS Browsers and screen panels. This is a fan project, not affiliated with Amazon.

The site is live at **https://trey228.github.io/amazon-vr-store-site/** and is published by `.github/workflows/pages.yml` on every push to `main`. Pictures are stored with Git LFS, and the workflow checks out the real files before publishing.

## How shopping works

1. Every product screen shows `images/click-to-shop.jpg`.
2. **Tapping a screen or a catalog kiosk** opens that department’s Amazon page right there. Each player has one catalog browser that moves to whatever they tap, so only one catalog is open at a time. The place it left shows the picture again.
3. **ADD TO CART**, under a screen or on a kiosk, reads the product open there: its ASIN, title, price and picture. It adds it to that player's own cart. If no product is open, the page shows "Open a product first".
4. At a checkout station, `cart.html` lists the cart. NAME + EMAIL + consent + **SEND MY LINKS** posts the order to the GoHighLevel webhook in `config.js`, which emails the Amazon links (`https://www.amazon.com/dp/<ASIN>`).

| File | What it is |
| --- | --- |
| `store.json` | The screen picture; each department's Amazon link; and which department each screen and kiosk (`Kiosk_<Dept>`, by Unity name) belongs to. |
| `catalog.html?dept=…` | The old kiosk start page (no longer used in-world). |
| `cart.html?station=1…5` | The cart and checkout form on each checkout station. |
| `config.js` | `WEBHOOK_URL`, the GoHighLevel Inbound Webhook. |

To change a department's starting Amazon page, edit its `url` in `store.json`. To change the screen picture, replace `images/click-to-shop.jpg` (16:9 works best) and bump `version`. Push, and the world picks it up the next time someone joins.

## Amazon Live screen

`live.html` plays the Amazon Live stream full-screen on the big screen by the entrance (a BS Browser in the world). It reads `live.json`:

- `stream`: the show's HLS link (`…live-video.net/….m3u8`). To find it, open the broadcast page's source and search for `livePlaybackUrl`.
- `title` and `offlineMessage`: shown while the stream is loading or off the air. The page retries every 20 seconds.
- Volume: the bar in the bottom right (mute, −, +) is per viewer and remembered on their headset. If a headset won't start sound on its own, the mute button reads "Tap for sound".

To change the show, edit `stream` and push. The world picks it up the next time someone joins.

### Keeping it on the current show

`.github/workflows/update-live.yml` runs every 10 minutes. It reads the Amazon Live channel in `live.json`'s `source` and updates `live.json` (`.github/scripts/update-live.mjs`):

- When the channel is live, it sets `stream` to that show's link.
- Otherwise it clears `stream`. The screen then plays the YouTube playlist in `fallbackPlaylist` (looping), with a small "Amazon Live · Next show: <day> at <time> Central" note. It switches to the show as soon as it goes live, and back to the playlist when it ends. The screen re-reads `live.json` every 30 seconds.

It only uses the channel's own shows, never other channels' shows on the same page. When something changes, it commits and redeploys the site. To follow a different channel, change `source` to its `https://www.amazon.com/live/channel/<id>` link. To run it straight away: Actions → Update Amazon Live screen → Run workflow.

### The playlist between shows

Between shows the screen plays the YouTube playlist in `live.json`'s `fallbackPlaylist`, **on one shared clock** like a TV channel. Everyone sees the same video at the same second. Joining doesn't restart it, and it keeps going when nobody is in the world.

`playlist.json` lists the playlist's videos and their lengths. The schedule starts at `epoch`, and the order is the playlist's order. The same workflow re-reads the playlist once an hour (`.github/scripts/update-playlist.mjs`), so adding or removing videos on YouTube is picked up automatically. Videos that are private or unavailable are skipped.

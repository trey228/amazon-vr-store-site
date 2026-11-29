# Amazon VR Store: web pages

Pages and settings for the fan-made Amazon-style store world in AltspaceVR. They're shown in-world through BS Browsers and screen panels. This is a fan project, not affiliated with Amazon.

The site is live at **https://trey228.github.io/amazon-vr-store-site/** and is published by `.github/workflows/pages.yml` on every push to `main`. Pictures are stored with Git LFS, and the workflow checks out the real files before publishing.

## How shopping works

1. Every product screen shows `images/click-to-shop.jpg`.
2. **Tapping a screen** opens that department's Amazon page on the department's **kiosk** (the big screen under the "… CATALOG" sign). Shoppers browse and search Amazon there.
3. **ADD TO CART**, either on the kiosk or under any screen in that department, reads the product open on the kiosk: its ASIN, title, price and picture. It adds it to that player's own cart. If no product is open, the page shows "Open a product first".
4. At a checkout station, `cart.html` lists the cart. NAME + EMAIL + consent + **SEND MY LINKS** posts the order to the GoHighLevel webhook in `config.js`, which emails the Amazon links (`https://www.amazon.com/dp/<ASIN>`).

| File | What it is |
| --- | --- |
| `store.json` | The screen picture; each department's Amazon link, kiosk browser and kiosk button; and which department each screen (by its Unity name) belongs to. |
| `catalog.html?dept=…` | The kiosk's start page, with a START SHOPPING button. |
| `cart.html?station=1…5` | The cart and checkout form on each checkout station. |
| `config.js` | `WEBHOOK_URL`, the GoHighLevel Inbound Webhook. |

To change a department's starting Amazon page, edit its `url` in `store.json`. To change the screen picture, replace `images/click-to-shop.jpg` (16:9 works best) and bump `version`. Push, and the world picks it up the next time someone joins.

## Amazon Live screen

`live.html` plays the Amazon Live stream full-screen on the big screen by the entrance (a BS Browser in the world). It reads `live.json`:

- `stream`: the show's HLS link (`…live-video.net/….m3u8`). To find it, open the broadcast page's source and search for `livePlaybackUrl`.
- `title` and `offlineMessage`: shown while the stream is loading or off the air. The page retries every 20 seconds.

To change the show, edit `stream` and push. The world picks it up the next time someone joins.

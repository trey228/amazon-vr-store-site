# Amazon VR Store: web pages

Pages and pictures for the fan-made Amazon-style store world in AltspaceVR. They're shown in-world through BS Browsers and screen panels. This is a fan project, not affiliated with Amazon.

The site is live at **https://trey228.github.io/amazon-vr-store-site/** and is published by `.github/workflows/pages.yml` on every push to `main`. The pictures are stored with Git LFS, and the workflow checks out the real files before publishing.

| File | What it is |
| --- | --- |
| `products.json` | One entry per wall screen. `id` and `screen` are the screen's name in Unity (`Screen1`–`Screen20`, `Apparel_Screen_01`–`08`); `dept` is `electronics`, `apparel` or `home`. It also holds `name`, `price`, `image` and `url` (the Amazon link that gets emailed). |
| `images/` | One picture per screen, 1280 × 720 (16:9). |
| `catalog.html?dept=…` | The department catalog shown on each catalog kiosk. |
| `cart.html?station=1…5` | The cart and checkout form on each of the 5 checkout stations. |
| `config.js` | `WEBHOOK_URL`: the GoHighLevel Inbound Webhook that emails the links. Sending is off while it's empty. |

## Changing a product

1. Replace `images/<screen>.png` (keep the name), or point `image` at a new file.
2. Edit that screen's entry in `products.json`: `name`, `price` and `url`.
3. Bump `version` in `products.json`, so headsets don't keep showing the old picture.
4. Commit and push. The world picks it up the next time someone joins; there's nothing to re-upload in Unity.

Only use pictures and links you have the rights to. Amazon Associates provides official product images and links.

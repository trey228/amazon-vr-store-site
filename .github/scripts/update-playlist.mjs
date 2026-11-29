// Writes playlist.json: the videos in live.json's "fallbackPlaylist" with their lengths, so the live screen
// can play the playlist on one shared clock (everyone sees the same moment, and it keeps "playing" when nobody
// is in the world). Run by .github/workflows/update-live.yml once an hour, or by hand:
//   node .github/scripts/update-playlist.mjs
// It reads the public playlist page (no API key). If that fails it leaves playlist.json alone.
// Last line: "changed" or "unchanged".
import fs from "node:fs";

const cfg = JSON.parse(fs.readFileSync("live.json", "utf8"));
const list = (String(cfg.fallbackPlaylist || "").match(/(?:[?&]list=)?([\w-]{10,})/) || [])[1];
if (!list) { console.log("no fallbackPlaylist in live.json"); console.log("unchanged"); process.exit(0); }

const headers = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36",
  "Accept-Language": "en-US,en;q=0.9",
  "Cookie": "CONSENT=YES+1; SOCS=CAI",
};

function jsonAfter(text, marker) {
  let i = text.indexOf(marker);
  if (i < 0) return null;
  i = text.indexOf("{", i);
  let depth = 0, inStr = false, j = i;
  for (; j < text.length; j++) {
    const ch = text[j];
    if (inStr) { if (ch === "\\") j++; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) break;
  }
  return JSON.parse(text.slice(i, j + 1));
}

// Walks any JSON value and collects playlistVideoRenderer entries and continuation tokens.
function collect(node, videos, tokens) {
  if (Array.isArray(node)) { for (const n of node) collect(n, videos, tokens); return; }
  if (!node || typeof node !== "object") return;
  if (node.playlistVideoRenderer) {
    const v = node.playlistVideoRenderer;
    const title = v.title && (v.title.simpleText || (v.title.runs || []).map(r => r.text).join(""));
    videos.push({ id: v.videoId, title, seconds: Number(v.lengthSeconds) || 0, playable: v.isPlayable !== false });
    return;
  }
  if (node.lockupViewModel) {           // YouTube's newer layout: length is the thumbnail badge ("4:02")
    const v = node.lockupViewModel;
    const s = JSON.stringify(v);
    const badge = (s.match(/"thumbnailBadgeViewModel":\{[^{}]*?"text":"(\d+(?::\d\d){1,2})"/) || s.match(/"text":"(\d+(?::\d\d){1,2})"/) || [])[1];
    const seconds = badge ? badge.split(":").reduce((a, b) => a * 60 + Number(b), 0) : 0;
    const title = v.metadata?.lockupMetadataViewModel?.title?.content || "";
    if (v.contentId && (v.contentType || "").includes("VIDEO") !== false) videos.push({ id: v.contentId, title, seconds, playable: true });
    return;
  }
  if (node.continuationItemRenderer) {
    const t = node.continuationItemRenderer.continuationEndpoint?.continuationCommand?.token;
    if (t) tokens.push(t);
  }
  for (const k in node) collect(node[k], videos, tokens);
}

async function read() {
  const html = await (await fetch(`https://www.youtube.com/playlist?list=${list}&hl=en`, { headers })).text();
  const data = jsonAfter(html, "var ytInitialData =");
  if (!data) throw new Error("no ytInitialData on the playlist page");
  const apiKey = (html.match(/"INNERTUBE_API_KEY":"([^"]+)"/) || [])[1];
  const clientVersion = (html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/) || [])[1] || "2.20250101.00.00";
  const videos = [], tokens = [];
  collect(data, videos, tokens);
  // more than 100 videos: follow the continuations
  for (let guard = 0; tokens.length && apiKey && guard < 50; guard++) {
    const token = tokens.shift();
    const res = await fetch(`https://www.youtube.com/youtubei/v1/browse?key=${apiKey}`, {
      method: "POST", headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ context: { client: { clientName: "WEB", clientVersion, hl: "en" } }, continuation: token }),
    });
    collect(await res.json(), videos, tokens);
  }
  return videos;
}

let videos;
try { videos = await read(); } catch (e) { console.log("couldn't read the playlist:", e.message); console.log("unchanged"); process.exit(0); }
const usable = videos.filter(v => v.id && v.playable && v.seconds > 0);
console.log(`${videos.length} videos in the playlist, ${usable.length} playable with a known length`);
if (!usable.length) { console.log("unchanged"); process.exit(0); }

const out = {
  playlist: list,
  note: "Written by .github/scripts/update-playlist.mjs. The live screen plays these in order on a shared clock starting at 'epoch'.",
  epoch: "2026-01-01T00:00:00Z",
  totalSeconds: usable.reduce((s, v) => s + v.seconds, 0),
  videos: usable.map(v => ({ id: v.id, seconds: v.seconds, title: v.title })),
};
let old = null;
try { old = JSON.parse(fs.readFileSync("playlist.json", "utf8")); } catch {}
if (old) out.epoch = old.playlist === list ? old.epoch : out.epoch;
const before = old ? JSON.stringify(old) : "", after = JSON.stringify(out);
if (before === after) { console.log("unchanged"); process.exit(0); }
fs.writeFileSync("playlist.json", JSON.stringify(out, null, 2) + "\n");
console.log(`total ${Math.round(out.totalSeconds / 60)} min`);
console.log("changed");

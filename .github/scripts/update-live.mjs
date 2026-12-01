// Keeps live.json on whatever the Amazon Live channel in live.json's "source" has on air.
// Run by .github/workflows/update-live.yml every few minutes (and by hand: node .github/scripts/update-live.mjs [saved-page.html]).
//
// The channel page embeds one record per broadcast ({ id, channelId, broadcastTitle, startTime, status,
// livePlaybackUrl, ... }) plus the featured broadcast's player data ("amazonlive-react-playlist-data": stage,
// livePlaybackUrl). This uses the channel's own LIVE broadcast; otherwise it clears the stream (the screen shows
// the message) and names the next upcoming show. Other channels' shows on the page are never used. If the page
// can't be read it changes nothing, so a bad fetch never blanks the screen. Last line: "changed" or "unchanged".
import fs from "node:fs";

const FILE = "live.json";
const TZ = "America/Chicago";
const UPCOMING = new Set(["SETUP", "UPCOMING", "SCHEDULED", "READY", "CREATED", "PENDING"]);

const cfg = JSON.parse(fs.readFileSync(FILE, "utf8"));
const channelId = (String(cfg.source || "").match(/\/live\/channel\/([0-9a-f-]{36})/) || [])[1];
if (!channelId) { console.log("live.json source is not an Amazon Live channel link; nothing to do"); console.log("unchanged"); process.exit(0); }

async function getPage() {
  if (process.argv[2]) return fs.readFileSync(process.argv[2], "utf8");
  const res = await fetch(`https://www.amazon.com/live/channel/${channelId}`, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36",
      "Accept-Language": "en-US,en;q=0.9",
      "Accept": "text/html",
    },
  });
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.text();
}

// Undo the page's HTML/JS escaping so the embedded records are plain JSON.
function unescape(t) {
  return t.split("&#034;").join('"').split("&quot;").join('"').split('\\"').join('"').split("\\/").join("/").split("&amp;").join("&");
}

// Every JSON object that starts with {"id":"<uuid>","channelId": ... , parsed by matching braces.
function broadcasts(t) {
  const out = [];
  const re = /\{"id":"[0-9a-f-]{36}","channelId":/g;
  let m;
  while ((m = re.exec(t))) {
    let depth = 0, inStr = false, i = m.index;
    for (; i < t.length; i++) {
      const ch = t[i];
      if (inStr) { if (ch === "\\") i++; else if (ch === '"') inStr = false; continue; }
      if (ch === '"') inStr = true;
      else if (ch === "{") depth++;
      else if (ch === "}" && --depth === 0) break;
    }
    try { out.push(JSON.parse(t.slice(m.index, i + 1))); } catch { /* not clean JSON; skip */ }
  }
  return out;
}

// The featured broadcast's player data: [{ id, title, stage, livePlaybackUrl, ... }].
function playerData(t) {
  const key = '"amazonlive-react-playlist-data":[';
  let i = t.indexOf(key);
  if (i < 0) return [];
  i += key.length - 1;
  let depth = 0, inStr = false, j = i;
  for (; j < t.length; j++) {
    const ch = t[j];
    if (inStr) { if (ch === "\\") j++; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    else if (ch === "[" || ch === "{") depth++;
    else if ((ch === "]" || ch === "}") && --depth === 0) break;
  }
  try { return JSON.parse(t.slice(i, j + 1)); } catch { return []; }
}

function when(iso) {
  const d = new Date(iso);
  const day = d.toLocaleDateString("en-US", { timeZone: TZ, weekday: "long", month: "short", day: "numeric" });
  const time = d.toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).replace(":00", "");
  return `${day} at ${time} Central`;
}

let page;
try { page = await getPage(); } catch (e) { console.log("couldn't read the channel page:", e.message); console.log("unchanged"); process.exit(0); }
const text = unescape(page);
const all = broadcasts(text);
const featured = playerData(text);
const mine = all.filter(b => b.channelId === channelId);
console.log(`${all.length} broadcasts on the page, ${mine.length} from this channel:`);
for (const b of mine) console.log(" ", b.status, b.startTime, b.broadcastTitle, b.livePlaybackUrl ? "(has stream)" : "");
for (const f of featured) console.log("  featured:", f.stage, f.title, f.livePlaybackUrl ? "(has stream)" : "");
if (!all.length && !featured.length) { console.log("no broadcast data on the page (blocked or changed?)"); console.log("unchanged"); process.exit(0); }

// The channel's own live show: its broadcast record, or the page's featured player when that is live (on a channel
// page the featured broadcast is the channel's).
const liveRecord = mine.find(b => b.status === "LIVE" && b.livePlaybackUrl);
const liveFeatured = featured.find(f => f.stage === "LIVE" && f.livePlaybackUrl);
const live = liveRecord || (liveFeatured && { broadcastTitle: liveFeatured.title, livePlaybackUrl: liveFeatured.livePlaybackUrl,
                                              startTime: liveFeatured.broadcastStartDateTime || "" });
const next = mine.filter(b => UPCOMING.has(b.status) && b.startTime && new Date(b.startTime) > Date.now() - 3 * 3600e3)
                 .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))[0];

const out = { ...cfg };
// The channel's own stream address (the same for every show). live.html asks it directly every 30 s, so a show
// starts on the screen even when this job runs late. Only taken from this channel's records or the channel page's
// featured player, never from other channels' shows on the page.
const own = mine.find(b => b.livePlaybackUrl) || featured.find(f => f.livePlaybackUrl);
if (own && /live-video\.net\/.+\.m3u8/.test(own.livePlaybackUrl)) out.channelStream = own.livePlaybackUrl;
out.nextStart = next && !live ? next.startTime : "";   // live.html hides "Next show" once this time has passed
if (live) {
  out.title = live.broadcastTitle || live.channelTitle || "Amazon Live";
  out.stream = live.livePlaybackUrl;
  out.offlineMessage = "The show is off the air right now. Back soon!";
  out.status = `LIVE since ${live.startTime}`;
} else if (next) {
  out.title = next.broadcastTitle || next.channelTitle || "Amazon Live";
  out.stream = "";                                                   // nothing to play until it's live
  out.offlineMessage = `Next show: ${when(next.startTime)}. Back soon!`;
  out.status = `${next.status}, starts ${next.startTime}`;
} else {
  out.stream = "";
  out.offlineMessage = "The show is off the air right now. Back soon!";
  out.status = "nothing live or scheduled";
}

const before = JSON.stringify(cfg, null, 2), after = JSON.stringify(out, null, 2);
if (before === after) { console.log("unchanged"); process.exit(0); }
fs.writeFileSync(FILE, after + "\n");
console.log(after);
console.log("changed");

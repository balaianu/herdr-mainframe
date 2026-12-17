// MPRIS over D-Bus, through busctl's JSON output. One process per read,
// no dependencies beyond systemd's busctl. Every player on the session
// bus is covered: Spotify desktop, browsers, VLC, mpv-mpris, anything.
import { exec } from "herdr";

const PREFIX = "org.mpris.MediaPlayer2.";
const PATH = "/org/mpris/MediaPlayer2";
const PLAYER = "org.mpris.MediaPlayer2.Player";

// One entry per player: its bus name and the owner's pid, which the listing
// already carries — matching a player to a process costs no extra call.
export async function listPlayers() {
  const r = await exec("busctl", ["--user", "list", "--json=short"], { timeout: 5000 });
  if (r.code !== 0) throw new Error(r.stderr?.trim() || "busctl did not answer");
  return JSON.parse(r.stdout)
    .filter(e => typeof e.name === "string" && e.name.startsWith(PREFIX))
    .map(e => ({ bus: e.name, pid: typeof e.pid === "number" ? e.pid : null }));
}

// busctl emits a{sv} as an array of single-key objects in GetAll output,
// but as a plain object map inside a single variant (Metadata). Accept both.
function asMap(container) {
  if (Array.isArray(container)) {
    const out = {};
    for (const entry of container) for (const [k, v] of Object.entries(entry ?? {})) out[k] = v;
    return out;
  }
  return container ?? {};
}

const val = v => v?.data;
const num = v => typeof v?.data === "number" ? v.data : 0;

export async function readPlayer(bus) {
  const r = await exec("busctl", ["--user", "call", bus, PATH,
    "org.freedesktop.DBus.Properties", "GetAll", "s", PLAYER, "--json=short"], { timeout: 5000 });
  if (r.code !== 0) throw new Error(r.stderr?.trim() || "player did not answer");
  const props = asMap(asMap(JSON.parse(r.stdout).data));
  const meta = asMap(val(props.Metadata));
  const title = val(meta["xesam:title"]);
  return {
    bus,
    identity: bus.slice(PREFIX.length).split(".")[0],
    status: val(props.PlaybackStatus) ?? null,
    position: num(props.Position) / 1e6,
    volume: Math.round((typeof val(props.Volume) === "number" ? val(props.Volume) : 0) * 100),
    shuffle: val(props.Shuffle) === true,
    loop: val(props.LoopStatus) ?? "None",
    canNext: val(props.CanGoNext) !== false,
    canPrevious: val(props.CanGoPrevious) !== false,
    canPlay: val(props.CanPlay) !== false,
    canPause: val(props.CanPause) !== false,
    canSeek: val(props.CanSeek) === true,
    canControl: val(props.CanControl) !== false,
    track: title ? {
      title,
      artist: (val(meta["xesam:artist"]) ?? []).join(", "),
      album: val(meta["xesam:album"]) || "",
      artUrl: val(meta["mpris:artUrl"]) || null,
      length: num(meta["mpris:length"]) / 1e6,
      trackid: val(meta["mpris:trackid"]) || null,
      url: val(meta["xesam:url"]) || null,
    } : null,
  };
}

export async function control(bus, method, args = []) {
  const r = await exec("busctl", ["--user", "call", bus, PATH, PLAYER, method, ...args, "--json=short"], { timeout: 5000 });
  if (r.code !== 0) throw new Error(r.stderr?.trim() || method + " failed");
}

export async function setVolume(bus, fraction) {
  const r = await exec("busctl", ["--user", "set-property", bus, PATH, PLAYER, "Volume", "d",
    String(Math.max(0, Math.min(1, fraction))), "--json=short"], { timeout: 5000 });
  if (r.code !== 0) throw new Error(r.stderr?.trim() || "volume failed");
}

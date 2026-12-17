// The skin store: browse and search the Winamp Skin Museum (skins.webamp.org), see each skin's screenshot,
// and use one: it's downloaded into data/mainframe-player/skins/ (no mod reload, so the music keeps playing)
// and the player switches to it through shared state.

import { div, image } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { header, field, key, pad, stamp } from "./mf.js";
import { exec, setShared, closeOverlay, props, theme } from "herdr";

const API = "https://api.webamp.org/graphql";
const PAGE = 24;
// Read from the theme on each render.
let C;
const palette = (t) => ({ bg: t.chrome, card: t.raised, hi: t.border, text: t.foreground, mute: t.muted, on: t.accent, well: t.background });
const stop = (_e, cx) => cx.stop_propagation();
// The museum's file name as a skin name: no extension, nothing a path or shell would mind.
export const skinName = (filename) => filename.replace(/\.(wsz|zip)$/i, "").replace(/[^\w .()+-]/g, "_").slice(0, 60);

export function storeInit(s, cx) {
  s.items = [];
  s.offset = 0;
  s.more = true;
  s.loading = false;
  s.shots = new Set();
  s.storeMsg = "";
  s.search = InputState.new({ placeholder: "Search the Skin Museum (e.g. zelda, metal, aqua)" });
  s.search.on("submit", (_e, cx) => { s.offset = 0; s.items = []; s.more = true; loadPage(s, cx); });
  cx.spawn(async (cx) => { await s.scanSkins(); cx.notify(); });
  loadPage(s, cx);
}

// Untrusted data: a hex md5 names files, only https URLs reach curl (it would read file:// too), no adult skins.
const https = (u) => typeof u === "string" && u.startsWith("https://");
const trusted = (x) => /^[0-9a-f]{32}$/.test(x?.md5 ?? "") && !x.nsfw && https(x.screenshot_url) && https(x.download_url);

async function gql(query, variables) {
  const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }) });
  const j = await r.json();
  if (j.errors?.length) throw new Error(j.errors[0].message);
  return j.data;
}

// One page: the museum's own order, or search results. Adult skins are left out either way.
function loadPage(s, cx) {
  if (s.loading || !s.more) return;
  s.loading = true;
  s.storeMsg = "";
  cx.notify();
  cx.spawn(async (cx) => {
    try {
      const q = s.search.value().trim();
      const fields = "md5 filename nsfw screenshot_url download_url";
      const list = q
        ? (await gql(`query($q: String!, $n: Int, $o: Int) { search_classic_skins(query: $q, first: $n, offset: $o, nsfw: false) { ${fields} } }`,
          { q, n: PAGE, o: s.offset })).search_classic_skins
        : (await gql(`query($n: Int, $o: Int) { skins(first: $n, offset: $o, sort: MUSEUM) { nodes { ... on ClassicSkin { ${fields} } } } }`,
          { n: PAGE, o: s.offset })).skins.nodes;
      const fresh = (list ?? []).filter(trusted);
      s.items.push(...fresh);
      s.offset += PAGE;
      s.more = (list ?? []).length === PAGE;
      if (!s.items.length) s.storeMsg = q ? "No skins match." : "The museum didn't answer.";
      fetchShots(s, fresh, cx);
    } catch (e) {
      s.storeMsg = `Couldn't reach the Skin Museum: ${e.message ?? e}`;
    } finally {
      s.loading = false;
      cx.notify();
    }
  });
}

// Screenshots, six at a time: the main window only (the museum's include the equalizer and playlist), cached and
// pre-scaled 2x (nearest) so they stay sharp on a retina screen.
// ponytail: the preview cache is never trimmed; delete data/mainframe-player/store/ if it grows.
function fetchShots(s, items, cx) {
  const todo = [...items];
  const worker = async (cx) => {
    for (let x = todo.shift(); x; x = todo.shift()) {
      const out = `${s.data}/store/${x.md5}@2.png`;
      const r = await exec("sh", ["-c",
        '[ -s "$2" ] || { mkdir -p "$(dirname "$2")" && curl -sfL -m 20 --max-filesize 5242880 -o "$2.src" "$1" && case "$(file -b --mime-type "$2.src")" in image/png|image/jpeg|image/bmp|image/x-ms-bmp) ;; *) false;; esac && ffmpeg -v error -y -i "$2.src" -vf "crop=iw:min(ih\\,iw*116/275):0:0,scale=iw*2:ih*2:flags=neighbor" "$2" ; rm -f "$2.src"; }; [ -s "$2" ]',
        "shot", x.screenshot_url, out]).catch(() => ({ code: 1 }));
      if (r.code === 0) { s.shots.add(x.md5); cx.notify(); }
    }
  };
  for (let i = 0; i < 6; i++) cx.spawn(worker);
}

// A random skin from the whole museum: it's put first in the grid and used at once.
function randomSkin(s, cx) {
  if (s.rolling) return;
  s.rolling = true;
  s.storeMsg = "Picking a random skin…";
  cx.notify();
  cx.spawn(async (cx) => {
    try {
      const fields = "md5 filename nsfw screenshot_url download_url";
      s.total ??= (await gql("{ skins(first: 1, sort: MUSEUM) { count } }")).skins.count;
      for (let tries = 0; tries < 6; tries++) {
        const o = Math.floor(Math.random() * s.total);
        const x = (await gql(`query($o: Int) { skins(first: 1, offset: $o, sort: MUSEUM) { nodes { ... on ClassicSkin { ${fields} } } } }`, { o })).skins.nodes?.[0];
        if (!trusted(x)) continue;
        s.items = [x, ...s.items.filter((y) => y.md5 !== x.md5)];
        fetchShots(s, [x], cx);
        useSkin(s, x, cx);
        return;
      }
      s.storeMsg = "No luck this time; try again.";
    } catch (e) {
      s.storeMsg = `Couldn't reach the Skin Museum: ${e.message ?? e}`;
    } finally {
      s.rolling = false;
      cx.notify();
    }
  });
}

// Downloads the skin (once) and tells the player to use it.
function useSkin(s, x, cx) {
  const name = skinName(x.filename);
  s.storeMsg = `Getting ${name}…`;
  cx.notify();
  cx.spawn(async (cx) => {
    const path = `${s.data}/skins/${name}.wsz`;
    const r = await exec("sh", ["-c", '[ -s "$2" ] || { mkdir -p "$(dirname "$2")" && curl -sfL -m 60 --max-filesize 20971520 -o "$2.part" "$1" && mv "$2.part" "$2"; }; [ -s "$2" ]',
      "get", x.download_url, path]).catch(() => ({ code: 1 }));
    if (r.code !== 0) {
      s.storeMsg = `Couldn't download ${name}.`;
    } else {
      await s.scanSkins();
      setShared("mainframe-player.skin", { name, at: Date.now() });
      s.storeMsg = `Using ${name}.`;
    }
    cx.notify();
  });
}

export function storeRender(s) {
  const t = theme();
  C = palette(t);
  const installed = new Set(s.skins);
  const current = s.set.skin;
  const card = (x) => {
    const name = skinName(x.filename), has = installed.has(name), on = current === name;
    return v_flex().id(`skin-${x.md5}`).w(283).p(4).gap(4).bg(C.card).border(1).border_color(on ? C.on : C.hi)
      .child(div().w(275).h(116).bg(C.well)
        .when(s.shots.has(x.md5), (el) => el.child(image(`data/mainframe-player/store/${x.md5}@2.png`).w(275).h(116))))
      .child(h_flex().gap(6).items_center()
        .child(div().w(3).h(10).flex_none().bg(on ? C.on : C.hi))
        .child(div().flex_1().min_w(0).truncate().font_family("IBM Plex Mono").text_size(11).text_color(C.text).child(name))
        .child(key(t, `use-${x.md5}`, on ? "IN USE" : has ? "USE" : "GET", (cx) => useSkin(s, x, cx), on, `Use skin ${name}`)));
  };
  const rows = [];
  for (let i = 0; i < s.items.length; i += 2) rows.push(h_flex().gap(8).children(s.items.slice(i, i + 2).map(card)));
  return v_flex().id("store").size_full().bg(C.bg).border(1).border_color(C.hi).text_color(C.text)
    .child(header(t, "⌁ STORE")
      .child(field(t, "SYS"))
      .child(div().font_family("IBM Plex Mono").font_semibold().text_size(12).child("SKIN MUSEUM"))
      .child(div().text_color(C.hi).child("//"))
      .child(div().flex_1().font_family("IBM Plex Mono").text_size(11).text_color(C.mute).child(pad(s.items.length)))
      .child(key(t, "store-close", "×", () => closeOverlay(props().overlay), false, "Close the skin store")))
    .child(h_flex().h(28).mx(10).mt(8).px(6).gap(6).items_center().bg(C.well).border(1).border_color(C.hi).on_mouse_down("left", stop)
      .child(div().flex_none().font_semibold().text_color(C.on).child("›"))
      .child(Input.new(s.search).flex_1().h_full().text_size(12).text_color(C.text))
      .child(key(t, "store-random", s.rolling ? "…" : "RANDOM", (cx) => randomSkin(s, cx), false, "Use a random skin")))
    .when(Boolean(s.storeMsg), (el) => el.child(div().px(10).pt(6).font_family("IBM Plex Mono").text_size(11).text_color(C.mute).child(s.storeMsg)))
    .child(v_flex().id("store-grid").flex_1().min_h(0).p(10).gap(8).overflow_y_scroll().on_mouse_down("left", stop)
      .children(rows)
      .when(s.more && s.items.length > 0, (el) => el.child(key(t, "store-more", s.loading ? "LOADING…" : "MORE SKINS", (cx) => loadPage(s, cx), false, "More skins")))
      .when(s.loading && !s.items.length, (el) => el.child(field(t, "LOADING THE MUSEUM…"))))
    .child(h_flex().h(20).px(8).flex_none().items_center().justify_between().border_t(1).border_color(C.hi)
      .child(field(t, "skins.webamp.org"))
      .child(stamp(t)));
}

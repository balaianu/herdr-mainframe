import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { functionsFrom } from "../../../../docs/tests/mod-view.mjs";

const source = name => new URL(`./${name}.js`, import.meta.url);

// media.js's pure surface: the type regexes and dimensions(). exec and window
// are shimmed — no file is ever read, the canned `file -b` outputs are the test data.
function setup(fileOutput, platform = "linux") {
  const host = {
    window: () => ({ platform }),
    exec: async () => ({ code: 0, stdout: fileOutput, stderr: "" }),
    appHome: () => "/app",
    notify() {},
    writeTextFile: async () => {},
  };
  return functionsFrom(source("media"), host, ["AUDIO", "VIDEO", "dimensions"]);
}

test(".ts is TypeScript, not video — transport streams keep only m2ts", () => {
  const { VIDEO } = setup("");
  assert.equal(VIDEO.test("app.ts"), false);
  assert.equal(VIDEO.test("component.tsx"), false);
  assert.equal(VIDEO.test("movie.ts"), false, "even a real transport stream loses to the dev-cockpit rule");
  assert.equal(VIDEO.test("movie.m2ts"), true);
  assert.equal(VIDEO.test("clip.mp4"), true);
});

test("svg is source first, never an image", () => {
  // The IMAGE regex lives in main.js (the explorer), which is too big to shim.
  // Guard the invariant directly at the source: extract the regex line and eval it.
  // Fails loudly if svg is ever re-added by an upstream sync, or the regex is renamed.
  const src = readFileSync(new URL("./main.js", import.meta.url), "utf8");
  const line = src.match(/^const IMAGE = (.+);$/m);
  assert.ok(line, "IMAGE regex must exist in main.js");
  const IMAGE = eval(line[1]);
  assert.equal(IMAGE.test("icon.svg"), false);
  assert.equal(IMAGE.test("logo.SVG"), false);
  assert.equal(IMAGE.test("photo.png"), true);
  assert.equal(IMAGE.test("photo.jpg"), true);
});

test("JPEG dimensions: the LAST WxH wins, not the density", async () => {
  // Real `file -b` output shape: 'JPEG image data, JFIF standard 1.01, aspect ratio,
  // density 1x1, segment length 16, progressive, precision 8, 1024x1536, components 3'
  // The 1x1 density comes first; the first-match bug read it as the pixel size.
  const jpeg = "JPEG image data, JFIF standard 1.01, aspect ratio, density 1x1, segment length 16, progressive, precision 8, 1024x1536, components 3";
  const { dimensions } = setup(jpeg);
  const d = await dimensions("/any.jpg");
  // vm-realm objects fail deepStrictEqual on prototypes — compare fields.
  assert.equal(d.w, 1024);
  assert.equal(d.h, 1536);
});

test("PNG dimensions: single match still parses", async () => {
  const png = "PNG image data, 640 x 360, 8-bit/color RGBA, non-interlaced";
  const { dimensions } = setup(png);
  const d = await dimensions("/any.png");
  assert.equal(d.w, 640);
  assert.equal(d.h, 360);
});

test("72x72 DPI density is not mistaken for dimensions", async () => {
  const jpeg = "JPEG image data, JFIF standard 1.01, resolution (DPI), density 72x72, segment length 16, baseline, precision 8, 800x600, components 3";
  const { dimensions } = setup(jpeg);
  const d = await dimensions("/any.jpg");
  assert.equal(d.w, 800);
  assert.equal(d.h, 600);
});

test("no match yields zeroed dimensions, not a crash", async () => {
  const { dimensions } = setup("ASCII text");
  const d = await dimensions("/any.txt");
  assert.equal(d.w, 0);
  assert.equal(d.h, 0);
});

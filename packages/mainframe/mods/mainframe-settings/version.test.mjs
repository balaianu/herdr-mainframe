import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The version constant is the package's only runtime truth — installed copies
// are not git repos. These guards make the bump ritual mechanical: forget the
// constant and the battery fails before the tag exists.
const src = readFileSync(new URL("./version.js", import.meta.url), "utf8");
const changelog = readFileSync(new URL("../../../../CHANGELOG.md", import.meta.url), "utf8");

test("MF_VERSION matches the CHANGELOG's newest version entry", () => {
  const constant = src.match(/MF_VERSION = "([^"]+)"/)?.[1];
  assert.ok(constant, "version.js must export MF_VERSION as a plain string");
  const newest = changelog.match(/^## v(\d+\.\d+\.\d+)/m)?.[1];
  assert.ok(newest, "CHANGELOG.md must have at least one version entry");
  assert.equal(constant, newest,
    "bump ritual: version.js, CHANGELOG.md and the README badge move together or not at all");
});

test("MF_VERSION is semver-shaped, not a range or a tag name", () => {
  const constant = src.match(/MF_VERSION = "([^"]+)"/)?.[1];
  assert.match(constant, /^\d+\.\d+\.\d+$/, "boring data: three numbers, nothing else");
});

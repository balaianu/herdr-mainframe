import test from "node:test";
import assert from "node:assert/strict";
import { quip } from "./quip.js";

test("an empty list says so first, and keeps its word while it shows", () => {
  const view = {};
  const lucky = quip(view, "k", "No results", () => 0);
  assert.match(lucky, /^No results · ./);
  assert.equal(quip(view, "k", "No results", () => 0.9), lucky);
  quip(view, "k", null);
  assert.equal(quip(view, "k", "No results", () => 0.9), "No results");
});

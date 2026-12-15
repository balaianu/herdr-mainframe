import assert from "node:assert/strict";
import test from "node:test";
import { functionsFrom } from "../../../../docs/tests/mod-view.mjs";
import * as alias from "./alias.js";

for (const mod of ["mainframe-status", "mainframe-strip"]) {
  const nameOf = (agent, on) => functionsFrom(new URL(`../${mod}/main.js`, import.meta.url),
    { View: class {}, alias, shared: key => key === "names.hidden" && on }, ["nameOf"]).nameOf(agent);

  test(`${mod} hides agent names, titles and remote machines`, () => {
    const program = { name: "Claude Code" };
    for (const agent of [
      { tab_name: "zorblax", program, address: "t1" },
      { tab_name: "", title: "Deploy zorblax", program, address: "t1" },
      { address: "zorblax/t1" },
    ]) {
      assert.match(nameOf(agent, false), /zorblax/);
      assert.doesNotMatch(nameOf(agent, true), /zorblax/);
    }
    assert.equal(nameOf({ tab_name: "zorblax", program }, true), alias.label("zorblax", program.name));
    assert.equal(nameOf({ program, address: "zorblax/t1" }, true), program.name);
  });
}

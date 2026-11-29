// Run from the repository folder:  node --test docs/tilt-colour/tests/*.test.mjs

import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { FILES } from "../start.js";

const folder = new URL("../", import.meta.url);

test("every script is checked for updates before a page starts", () => {
  const scripts = fs.readdirSync(folder).filter((name) => name.endsWith(".js") && name !== "start.js");
  assert.deepEqual([...FILES].sort(), scripts.sort());
});

test("both pages start through start.js and can show a problem", () => {
  for (const page of ["index.html", "phone.html"]) {
    const html = fs.readFileSync(new URL(page, folder), "utf8");
    assert.match(html, /from "\.\/start\.js\?v=\d+"/, page);
    assert.match(html, /id="problem"/, page);
  }
});

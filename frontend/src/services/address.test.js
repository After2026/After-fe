import test from "node:test";
import assert from "node:assert/strict";
import { cleanAddress } from "../lib/address.js";

test("words and punctuation glued to a shared link are removed", () => {
  assert.equal(cleanAddress("/login%EC%97%90"), "/login");
  assert.equal(cleanAddress("/login에서"), "/login");
  assert.equal(cleanAddress("/proposals/12)."), "/proposals/12");
  assert.equal(cleanAddress("/`에서"), "/");
  assert.equal(cleanAddress("/login%EC%97"), "/login");
});
test("ordinary and unknown addresses are left alone", () => {
  for (const path of ["/", "/login", "/proposals/12/vote", "/no-such-page"]) {
    assert.equal(cleanAddress(path), null);
  }
});

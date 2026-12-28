import test from "node:test";
import assert from "node:assert/strict";
import { cleanAddress, isProposalNumber, demoDestination } from "../lib/address.js";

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
test("a wrong proposal number never turns into another proposal", () => {
  for (const path of ["/proposals/2.5", "/proposals/2,3", "/proposals/2%203"]) assert.equal(cleanAddress(path), null);
  for (const id of ["2.5", "0", "-1", "02", "abc", "", undefined, "99999999999"]) assert.equal(isProposalNumber(id), false);
  assert.equal(isProposalNumber("2"), true);
});

test("a shared link opens after choosing a demo role that can see it", () => {
  const at = (pathname, search = "") => ({ pathname, search });
  assert.equal(demoDestination("STUDENT", at("/proposals/2/vote")), "/proposals/2/vote");
  assert.equal(demoDestination("STUDENT", at("/", "?category=IT")), "/?category=IT");
  assert.equal(demoDestination("TEACHER", at("/teacher", "?id=8")), "/teacher?id=8");
  assert.equal(demoDestination("TEACHER", at("/proposals/2")), "/proposals/2");
  assert.equal(demoDestination("TEACHER", at("/proposals/2/vote")), "/teacher");
  assert.equal(demoDestination("TEACHER", at("/enrollments")), "/teacher");
  assert.equal(demoDestination("TEACHER", at("/")), "/teacher");
  assert.equal(demoDestination("STUDENT", at("/teacher", "?id=8")), "/");
  assert.equal(demoDestination("STUDENT"), "/");
});

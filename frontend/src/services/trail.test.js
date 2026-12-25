import test from "node:test";
import assert from "node:assert/strict";
import { createTrail } from "../lib/trail.js";

test("a new screen opens at the top and going back returns to the same place", () => {
  const trail = createTrail();
  assert.equal(trail.visit("POP", "default", "/"), 0);
  trail.remember(840);
  assert.equal(trail.visit("PUSH", "a", "/proposals/1"), 0);
  trail.remember(120);
  assert.equal(trail.visit("POP", "default", "/"), 840);
  assert.equal(trail.visit("POP", "a", "/proposals/1"), 120);
});

test("changing filters in place keeps the scroll position", () => {
  const trail = createTrail();
  trail.visit("POP", "default", "/");
  trail.remember(300);
  assert.equal(trail.visit("REPLACE", "b", "/?category=IT"), null);
  trail.visit("PUSH", "c", "/proposals/1");
  assert.equal(trail.cameFrom("/?category=IT"), true);
  assert.equal(trail.cameFrom("/"), false);
  assert.equal(trail.visit("POP", "b", "/?category=IT"), 300);
});

test("moving on after going back drops the screens ahead", () => {
  const trail = createTrail();
  trail.visit("POP", "default", "/");
  trail.visit("PUSH", "a", "/courses");
  trail.visit("POP", "default", "/");
  trail.visit("PUSH", "b", "/my");
  assert.equal(trail.cameFrom("/"), true);
  assert.equal(trail.visit("POP", "a", "/courses"), 0);
  assert.equal(trail.cameFrom("/"), false);
});

test("the trail survives a reload and a repeated visit changes nothing", () => {
  const first = createTrail();
  first.visit("POP", "default", "/");
  first.remember(500);
  first.visit("PUSH", "a", "/teacher?id=8");
  assert.equal(first.visit("PUSH", "a", "/teacher?id=8"), null);
  const second = createTrail(JSON.parse(JSON.stringify(first.save())));
  assert.equal(second.visit("POP", "a", "/teacher?id=8"), 0);
  assert.equal(second.cameFrom("/"), true);
  assert.equal(second.visit("POP", "default", "/"), 500);
});

test("the screens before this one are the same before and after the visit is recorded", () => {
  const trail = createTrail();
  trail.visit("POP", "default", "/");
  trail.visit("PUSH", "a", "/my");
  assert.deepEqual(trail.before("b"), ["/my", "/"]);
  trail.visit("PUSH", "b", "/proposals/2/vote");
  assert.deepEqual(trail.before("b"), ["/my", "/"]);
  trail.visit("POP", "a", "/my");
  assert.deepEqual(trail.before("a"), ["/"]);
});

test("an address typed by hand starts a new trail", () => {
  const trail = createTrail();
  trail.visit("POP", "default", "/");
  trail.visit("PUSH", "a", "/courses");
  assert.equal(trail.visit("POP", "default", "/my"), 0);
  assert.equal(trail.cameFrom("/courses"), false);
});

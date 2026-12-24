import test from "node:test";
import assert from "node:assert/strict";
import { hasVoted, readListing, writeListing } from "../lib/listing.js";
import { seed } from "../lib/demo.js";

const categories = { IT: "IT", SUBJECT: "교과" };

test("listing filters survive a round trip through the address", () => {
  const filters = { q: "영어 원서", category: "SUBJECT", statuses: ["VOTING"], grades: [1, 3], sort: "interest" };
  assert.deepEqual(readListing(new URLSearchParams(writeListing(filters).toString()), categories), filters);
  assert.equal(writeListing(readListing(new URLSearchParams(), categories)).toString(), "");
});

test("unknown listing values fall back to defaults", () => {
  assert.deepEqual(
    readListing(new URLSearchParams("category=toString&status=DRAFT&grade=9&sort=x"), categories),
    { q: "", category: "", statuses: [], grades: [], sort: "latest" },
  );
});

test("a vote is complete only when every slot has a response", () => {
  const slots = [{ id: 1 }, { id: 2 }];
  assert.equal(hasVoted({ slots, responses: [] }), false);
  assert.equal(hasVoted({ slots, responses: [{ slotId: 1 }] }), false);
  assert.equal(hasVoted({ slots, responses: [{ slotId: 1 }, { slotId: 2 }] }), true);
  assert.equal(hasVoted({ slots: [], responses: [] }), false);
});

test("sample descriptions match their titles", () => {
  const byId = (id) => seed().proposals.find((p) => p.id === id);
  assert.match(byId(2).description, /포트폴리오/);
  assert.match(byId(3).description, /발성/);
});

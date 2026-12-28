import test from "node:test";
import assert from "node:assert/strict";
import { posterArt } from "../lib/poster.js";

test("poster art follows the subject named in the title", () => {
  assert.equal(posterArt("IT", "백엔드 입문 과정"), "server");
  assert.equal(posterArt("SUBJECT", "영어 원서로 읽는 과학 탐험"), "book");
  assert.equal(posterArt("ARTS_PE", "통기타 첫걸음"), "keys");
  assert.equal(posterArt("ARTS_PE", "방과후 기타"), "keys");
  assert.equal(posterArt("ARTS_PE", "미디 작곡"), "keys");
  assert.equal(posterArt("ETC", "미디어 읽기"), "film");
  assert.equal(posterArt("IT", "보안 입문 워게임"), "prompt");
  assert.equal(posterArt("ETC", "보드게임으로 배우는 확률"), "dice");
  assert.equal(posterArt("ARTS_PE", "클라이밍 체험반"), "stairs");
  assert.equal(posterArt("SUBJECT", "3학년 수능 실전 모의고사 풀이"), "sheets");
});

test("a title without a known subject gets a stable drawing for its category", () => {
  assert.ok(["star", "tiles"].includes(posterArt("ETC", "마음 챙김")));
  assert.equal(posterArt("UNKNOWN", ""), "star");
  assert.equal(posterArt("CAREER"), posterArt("CAREER", "  "));
  assert.equal(posterArt("CAREER", " 직업 탐색 "), posterArt("CAREER", "직업 탐색"));
  assert.ok(["stairs", "sheets"].includes(posterArt("CAREER", "직업 탐색")));
});

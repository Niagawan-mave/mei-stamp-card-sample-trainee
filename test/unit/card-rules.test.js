import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canGiveFreeDrink,
  cleanPhone,
  describeCard,
  hasRoomForStamp,
  listStampSlots,
} from "../../src/services/card-rules.js";

test("describes the card as 7 of 10, and Free drink ready at 10", () => {
  assert.equal(describeCard(0, 10), "0 of 10");
  assert.equal(describeCard(7, 10), "7 of 10");
  assert.equal(describeCard(10, 10), "Free drink ready");
});

test("follows the café's setting for how many stamps a card needs", () => {
  assert.equal(describeCard(3, 6), "3 of 6");
  assert.equal(listStampSlots(3, 6).length, 6);
});

test("draws one slot per stamp needed, the first ones filled", () => {
  const slots = listStampSlots(3, 10);
  assert.equal(slots.length, 10);
  assert.deepEqual(slots.slice(0, 4), [true, true, true, false]);
});

test("a new or half-full card has room for a stamp", () => {
  assert.equal(hasRoomForStamp(0, 10), true);
  assert.equal(hasRoomForStamp(5, 10), true);
});

test("the free drink only comes with a full card", () => {
  assert.equal(canGiveFreeDrink(0, 10), false);
  assert.equal(canGiveFreeDrink(5, 10), false);
  assert.equal(canGiveFreeDrink(10, 10), true);
});

test("a phone typed with dashes or spaces is the same number", () => {
  assert.equal(cleanPhone("012-345 6789"), cleanPhone("0123456789"));
});

test("a full card takes no more stamps", () => {
  assert.equal(hasRoomForStamp(10, 10), false);
});

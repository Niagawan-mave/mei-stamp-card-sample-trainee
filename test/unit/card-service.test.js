import { test } from "node:test";
import assert from "node:assert/strict";
import { EVENT_TYPES } from "../../src/repositories/event-repository.js";
import { createTestContext, insertRegular, rejectsWith } from "../helpers/fixtures.js";

const MINUTE_MS = 60 * 1000;

/** A context with one regular holding this many stamps. */
async function withRegular(stamps, overrides = {}) {
  const context = await createTestContext();
  const regular = await insertRegular(context.repositories, { stamps, ...overrides });
  return { ...context, regular, cards: context.services.cardService };
}

test("adds a stamp for a receipt, and records the receipt and the staff on duty", async () => {
  const { cards, repositories, regular, staffId } = await withRegular(3);
  const stamped = await cards.addStamp(regular.id, { receiptNo: "R-1042", staffId });
  assert.equal(stamped.stamps, 4);
  const [event] = await repositories.events.listForRegular(regular.id);
  assert.equal(event.type, EVENT_TYPES.STAMP);
  assert.equal(event.receiptNo, "R-1042");
  assert.equal(event.staffId, staffId);
});

test("stamps every order, several on the same day", async () => {
  const { cards, regular, staffId } = await withRegular(1);
  await cards.addStamp(regular.id, { receiptNo: "R-2001", staffId });
  await cards.addStamp(regular.id, { receiptNo: "R-2002", staffId });
  const stamped = await cards.addStamp(regular.id, { receiptNo: "R-2003", staffId });
  assert.equal(stamped.status, "4 of 10");
});

test("one receipt gives one stamp", async () => {
  const { cards, regular, staffId } = await withRegular(3);
  await cards.addStamp(regular.id, { receiptNo: "R-1042", staffId });
  await rejectsWith(
    cards.addStamp(regular.id, { receiptNo: "R-1042", staffId }),
    409,
    "receipt_already_used",
  );
});

test("a deactivated regular can't collect stamps", async () => {
  const { cards, regular, staffId } = await withRegular(3, { active: false });
  await rejectsWith(cards.addStamp(regular.id, { receiptNo: "R-1042", staffId }), 409, "regular_inactive");
});

test("needs someone on duty who is on the staff list", async () => {
  const { cards, regular } = await withRegular(3);
  await rejectsWith(
    cards.addStamp(regular.id, { receiptNo: "R-1042", staffId: "00000000-0000-4000-8000-000000000000" }),
    404,
    "staff_not_found",
  );
});

test("gives the free drink on a full card, starts again and records who gave it", async () => {
  const { cards, repositories, regular, staffId } = await withRegular(10);
  const given = await cards.giveFreeDrink(regular.id, { staffId });
  assert.equal(given.stamps, 0);
  const [event] = await repositories.events.listForRegular(regular.id);
  assert.equal(event.type, EVENT_TYPES.FREE_DRINK);
  assert.equal(event.staffId, staffId);
});

test("no free drink on a card that isn't full", async () => {
  const { cards, regular, staffId } = await withRegular(4);
  await rejectsWith(cards.giveFreeDrink(regular.id, { staffId }), 409, "free_drink_not_ready");
});

test("undoes the last stamp straight after, with a reason, and keeps every event", async () => {
  const { cards, repositories, clock, regular, staffId } = await withRegular(3);
  await cards.addStamp(regular.id, { receiptNo: "R-1042", staffId });
  clock.advance(MINUTE_MS);
  const undone = await cards.undoLastStamp(regular.id, { staffId, reason: "Wrong card" });
  assert.equal(undone.stamps, 3);
  assert.equal(undone.canUndoLastStamp, false);
  const events = await repositories.events.listForRegular(regular.id);
  assert.deepEqual(
    events.map((event) => event.type),
    [EVENT_TYPES.STAMP, EVENT_TYPES.STAMP_UNDONE],
  );
  assert.equal(events[1].reason, "Wrong card");
  assert.equal(events[1].undoesEventId, events[0].id);
});

test("an undone stamp's receipt can be used again", async () => {
  const { cards, regular, staffId } = await withRegular(3);
  await cards.addStamp(regular.id, { receiptNo: "R-1042", staffId });
  await cards.undoLastStamp(regular.id, { staffId, reason: "Wrong card" });
  const again = await cards.addStamp(regular.id, { receiptNo: "R-1042", staffId });
  assert.equal(again.stamps, 4);
});

test("there is nothing to undo without a stamp, or after a free drink", async () => {
  const { cards, regular, staffId } = await withRegular(10);
  await rejectsWith(cards.undoLastStamp(regular.id, { staffId, reason: "Oops" }), 409, "nothing_to_undo");
  await cards.giveFreeDrink(regular.id, { staffId });
  await rejectsWith(cards.undoLastStamp(regular.id, { staffId, reason: "Oops" }), 409, "nothing_to_undo");
});

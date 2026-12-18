import { test } from "node:test";
import assert from "node:assert/strict";
import { createClock } from "../../src/clock.js";

test("gives the date in Malaysia, 8 hours ahead of UTC", () => {
  const clock = createClock();
  assert.equal(clock.malaysiaDate(new Date("2027-01-04T15:59:59.000Z")), "2027-01-04");
  assert.equal(clock.malaysiaDate(new Date("2027-01-04T16:00:00.000Z")), "2027-01-05");
});

test("reads now from the source it was given", () => {
  const moment = new Date("2027-01-04T02:00:00.000Z");
  const clock = createClock(() => moment);
  assert.equal(clock.now(), moment);
  assert.equal(clock.malaysiaDate(), "2027-01-04");
});

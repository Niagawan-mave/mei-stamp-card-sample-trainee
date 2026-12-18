// Shared test helpers: a clock you can move, fresh repositories and services, and sample records.

import assert from "node:assert/strict";
import { createServices } from "../../src/app.js";
import { createClock } from "../../src/clock.js";
import { AppError } from "../../src/errors.js";
import { createMemoryRepositories } from "../../src/repositories/index.js";

/** Monday 4 January 2027, 10am in Malaysia. */
export const MONDAY_10AM = new Date("2027-01-04T02:00:00.000Z");

/** A clock that stays at one moment until the test moves it. */
export function createFixedClock(start = MONDAY_10AM) {
  let current = start;
  const clock = createClock(() => current);
  return {
    ...clock,
    set(moment) {
      current = moment;
    },
    advance(milliseconds) {
      current = new Date(current.getTime() + milliseconds);
    },
  };
}

/** Empty repositories with one staff member on duty, the services on top, and a fixed clock. */
export async function createTestContext() {
  const clock = createFixedClock();
  const repositories = createMemoryRepositories();
  const staff = await repositories.staff.insert({ name: "Siti", active: true });
  const services = createServices({ repositories, clock });
  return { clock, repositories, services, staffId: staff.id };
}

/** Adds a regular straight into the repository, with a number of stamps. */
export function insertRegular(repositories, overrides = {}) {
  return repositories.regulars.insert({
    name: "Aisyah",
    phone: "011-2000 1001",
    stamps: 0,
    active: true,
    createdAt: MONDAY_10AM.toISOString(),
    updatedAt: MONDAY_10AM.toISOString(),
    ...overrides,
  });
}

/** Asserts that a promise fails with an AppError of this status and code. */
export async function rejectsWith(promise, status, code) {
  await assert.rejects(promise, (error) => {
    assert.ok(error instanceof AppError, `expected an AppError, got ${error}`);
    assert.equal(error.status, status);
    assert.equal(error.code, code);
    return true;
  });
}

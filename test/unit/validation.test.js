import { test } from "node:test";
import assert from "node:assert/strict";
import { AppError } from "../../src/errors.js";
import {
  parseRegularListQuery,
  parseSettings,
  parseStampRequest,
  parseUndoRequest,
} from "../../src/validation.js";

const STAFF_ID = "6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b";

/** Asserts that a parse function refuses the input with a 400. */
function refuses(parse, input) {
  assert.throws(
    () => parse(input),
    (error) => error instanceof AppError && error.status === 400,
  );
}

test("a stamp needs a receipt number of letters, digits and dashes, and the staff on duty", () => {
  assert.deepEqual(parseStampRequest({ receiptNo: "  R-1042 ", staffId: STAFF_ID }), {
    receiptNo: "R-1042",
    staffId: STAFF_ID,
  });
  refuses(parseStampRequest, { receiptNo: "", staffId: STAFF_ID });
  refuses(parseStampRequest, { receiptNo: "R 1042#", staffId: STAFF_ID });
  refuses(parseStampRequest, { receiptNo: "R-".padEnd(31, "1"), staffId: STAFF_ID });
  refuses(parseStampRequest, { receiptNo: "R-1042" });
});

test("an undo needs a reason", () => {
  assert.equal(parseUndoRequest({ staffId: STAFF_ID, reason: " Wrong card " }).reason, "Wrong card");
  refuses(parseUndoRequest, { staffId: STAFF_ID, reason: "  " });
});

test("settings need a café name and a whole number of stamps", () => {
  assert.deepEqual(parseSettings({ cafeName: " Mei's Café ", stampsForFreeDrink: 12 }), {
    cafeName: "Mei's Café",
    stampsForFreeDrink: 12,
  });
  refuses(parseSettings, { cafeName: "", stampsForFreeDrink: 10 });
  refuses(parseSettings, { cafeName: "Mei's Café", stampsForFreeDrink: 7.5 });
  refuses(parseSettings, { cafeName: "Mei's Café", stampsForFreeDrink: "ten" });
});

test("the regulars list has defaults and refuses unknown sorts and statuses", () => {
  assert.deepEqual(parseRegularListQuery({}), {
    search: "",
    status: "active",
    sort: "name",
    page: 1,
    pageSize: 10,
  });
  refuses(parseRegularListQuery, { sort: "phone" });
  refuses(parseRegularListQuery, { status: "deleted" });
  refuses(parseRegularListQuery, { page: "0" });
});

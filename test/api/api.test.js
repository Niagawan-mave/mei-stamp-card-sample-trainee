// API tests: start the real app on a random port, with a fixed clock and fresh repositories, and call it over
// HTTP the way the pages do.

import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../../src/app.js";
import { createMemoryRepositories } from "../../src/repositories/index.js";
import { createFixedClock } from "../helpers/fixtures.js";

let server;
let baseUrl;
let staffId;

before(async () => {
  const repositories = createMemoryRepositories();
  staffId = (await repositories.staff.insert({ name: "Jason", active: true })).id;
  server = createApp({ repositories, clock: createFixedClock() }).listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

/** Calls the API and returns { status, body }. */
async function call(method, path, body) {
  const response = await fetch(baseUrl + path, {
    method,
    headers: body === undefined ? {} : { "content-type": "application/json" },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

/** Asserts the one error shape. */
function assertError(result, status, code) {
  assert.equal(result.status, status);
  assert.equal(result.body.error.code, code);
  assert.equal(typeof result.body.error.message, "string");
  assert.ok(Array.isArray(result.body.error.details));
}

/** Adds a regular and returns their id. */
async function addRegular(name, phone) {
  const result = await call("POST", "/api/regulars", { name, phone });
  assert.equal(result.status, 201);
  return result.body.regular.id;
}

test("GET /api/health answers ok", async () => {
  assert.deepEqual(await call("GET", "/api/health"), { status: 200, body: { status: "ok" } });
});

test("a regular is found by phone, stamped for two receipts, and a receipt can't be used twice", async () => {
  const id = await addRegular("Siti", "017-5000 4004");
  const found = await call("GET", `/api/regulars/lookup?phone=${encodeURIComponent("017-5000 4004")}`);
  assert.equal(found.body.regular.id, id);

  const first = await call("POST", `/api/regulars/${id}/stamps`, { receiptNo: "R-5001", staffId });
  assert.equal(first.body.regular.status, "1 of 10");
  const second = await call("POST", `/api/regulars/${id}/stamps`, { receiptNo: "R-5002", staffId });
  assert.equal(second.body.regular.status, "2 of 10");

  const again = await call("POST", `/api/regulars/${id}/stamps`, { receiptNo: "R-5002", staffId });
  assertError(again, 409, "receipt_already_used");
  assert.equal(again.body.error.message, "Receipt R-5002 already gave a stamp.");
});

test("the last stamp can be undone with a reason", async () => {
  const id = await addRegular("Raju", "018-6000 5005");
  await call("POST", `/api/regulars/${id}/stamps`, { receiptNo: "R-6001", staffId });
  const noReason = await call("POST", `/api/regulars/${id}/stamps/undo`, { staffId });
  assertError(noReason, 400, "validation_failed");
  const undone = await call("POST", `/api/regulars/${id}/stamps/undo`, { staffId, reason: "Wrong card" });
  assert.equal(undone.status, 200);
  assert.equal(undone.body.regular.stamps, 0);
});

test("a regular can be edited, deactivated and reactivated", async () => {
  const id = await addRegular("Wei", "019-7000 6006");
  const edited = await call("PATCH", `/api/regulars/${id}`, { name: "Wei Jie" });
  assert.equal(edited.body.regular.name, "Wei Jie");
  const off = await call("POST", `/api/regulars/${id}/deactivate`);
  assert.equal(off.body.regular.active, false);
  const stamp = await call("POST", `/api/regulars/${id}/stamps`, { receiptNo: "R-7001", staffId });
  assertError(stamp, 409, "regular_inactive");
  const on = await call("POST", `/api/regulars/${id}/reactivate`);
  assert.equal(on.body.regular.active, true);
});

test("the regulars list returns a page and its total", async () => {
  const result = await call("GET", "/api/regulars?status=all&sort=name&page=1&pageSize=50");
  assert.equal(result.status, 200);
  assert.equal(typeof result.body.total, "number");
  assert.ok(Array.isArray(result.body.regulars));
  assertError(await call("GET", "/api/regulars?sort=phone"), 400, "validation_failed");
});

test("staff, settings and today's dashboard", async () => {
  const staff = await call("GET", "/api/staff");
  assert.deepEqual(staff.body.staff, [{ id: staffId, name: "Jason" }]);

  const saved = await call("PUT", "/api/settings", { cafeName: "Mei's Café", stampsForFreeDrink: 12 });
  assert.equal(saved.body.settings.stampsForFreeDrink, 12);
  await call("PUT", "/api/settings", { cafeName: "Mei's Café", stampsForFreeDrink: 10 });

  const today = await call("GET", "/api/dashboard/today");
  assert.equal(today.status, 200);
  assert.equal(today.body.today.date, "2027-01-04");
  assert.equal(typeof today.body.today.stampsGiven, "number");
});

test("refuses bad input with the one error shape", async () => {
  assertError(await call("POST", "/api/regulars", { phone: "012-0000 0000" }), 400, "validation_failed");
  assertError(await call("POST", "/api/regulars", "{not json"), 400, "invalid_json");
  assertError(await call("GET", "/api/regulars/lookup"), 400, "validation_failed");
  assertError(await call("GET", "/api/regulars/lookup?phone=019-9999%209999"), 404, "regular_not_found");
  assertError(await call("POST", "/api/regulars/not-an-id/stamps", {}), 400, "validation_failed");
  assertError(await call("GET", "/api/nothing-here"), 404, "route_not_found");
});

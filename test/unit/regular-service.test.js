import { test } from "node:test";
import assert from "node:assert/strict";
import { createTestContext, insertRegular, rejectsWith } from "../helpers/fixtures.js";

const LIST_DEFAULTS = { search: "", status: "active", sort: "name", page: 1, pageSize: 10 };

test("adds a new regular with 0 stamps and finds them by phone number", async () => {
  const { services } = await createTestContext();
  const added = await services.regularService.addRegular({ name: "Daniel", phone: "012-3000 2002" });
  assert.equal(added.stamps, 0);
  assert.equal(added.active, true);
  assert.equal(added.status, "0 of 10");
  const found = await services.regularService.lookupByPhone("012-3000 2002");
  assert.equal(found.id, added.id);
});

test("keeps only the digits of a phone number", async () => {
  const { services } = await createTestContext();
  await services.regularService.addRegular({ name: "Daniel", phone: " 012-3000 2002 " });
  const found = await services.regularService.lookupByPhone("012-3000 2002");
  assert.equal(found.phone, "01230002002");
});

test("says when nobody has the phone number", async () => {
  const { services } = await createTestContext();
  await rejectsWith(services.regularService.lookupByPhone("019-9999 9999"), 404, "regular_not_found");
});

test("refuses the same phone number twice", async () => {
  const { services } = await createTestContext();
  await services.regularService.addRegular({ name: "Daniel", phone: "012-3000 2002" });
  await rejectsWith(
    services.regularService.addRegular({ name: "Dan", phone: "012-3000 2002" }),
    409,
    "phone_taken",
  );
});

test("lists regulars one page at a time, with the total", async () => {
  const { services, repositories } = await createTestContext();
  for (let number = 1; number <= 25; number += 1) {
    const padded = String(number).padStart(2, "0");
    await insertRegular(repositories, { name: `Regular ${padded}`, phone: `012-000 00${padded}` });
  }
  const first = await services.regularService.listRegulars(LIST_DEFAULTS);
  assert.equal(first.total, 25);
  assert.equal(first.regulars.length, 10);
  assert.equal(first.regulars[0].name, "Regular 01");
  const second = await services.regularService.listRegulars({ ...LIST_DEFAULTS, page: 2 });
  assert.equal(second.regulars[0].name, "Regular 11");
});

test("searches by name or phone", async () => {
  const { services, repositories } = await createTestContext();
  await insertRegular(repositories, { name: "Aisyah", phone: "011-2000 1001" });
  await insertRegular(repositories, { name: "Daniel", phone: "012-3000 2002" });
  const byName = await services.regularService.listRegulars({ ...LIST_DEFAULTS, search: "Dan" });
  assert.deepEqual(
    byName.regulars.map((regular) => regular.name),
    ["Daniel"],
  );
  const byPhone = await services.regularService.listRegulars({ ...LIST_DEFAULTS, search: "011" });
  assert.deepEqual(
    byPhone.regulars.map((regular) => regular.name),
    ["Aisyah"],
  );
});

test("sorts by most stamps", async () => {
  const { services, repositories } = await createTestContext();
  await insertRegular(repositories, { name: "Aisyah", phone: "011-2000 1001", stamps: 2 });
  await insertRegular(repositories, { name: "Daniel", phone: "012-3000 2002", stamps: 8 });
  const result = await services.regularService.listRegulars({ ...LIST_DEFAULTS, sort: "stamps" });
  assert.deepEqual(
    result.regulars.map((regular) => regular.name),
    ["Daniel", "Aisyah"],
  );
});

test("edits a regular's name and phone, and keeps phone numbers unique", async () => {
  const { services, repositories } = await createTestContext();
  const aisyah = await insertRegular(repositories, { name: "Aisyah", phone: "011-2000 1001" });
  await insertRegular(repositories, { name: "Daniel", phone: "012-3000 2002" });
  const edited = await services.regularService.updateRegular(aisyah.id, { name: "Aisyah Rahman" });
  assert.equal(edited.name, "Aisyah Rahman");
  const samePhone = await services.regularService.updateRegular(aisyah.id, { phone: "011-2000 1001" });
  assert.equal(samePhone.phone, "01120001001");
  await rejectsWith(
    services.regularService.updateRegular(aisyah.id, { phone: "012-3000 2002" }),
    409,
    "phone_taken",
  );
});

test("deactivates a regular: kept, out of the active list, back when reactivated", async () => {
  const { services, repositories } = await createTestContext();
  const aisyah = await insertRegular(repositories);
  const deactivated = await services.regularService.deactivate(aisyah.id);
  assert.equal(deactivated.active, false);
  const active = await services.regularService.listRegulars(LIST_DEFAULTS);
  assert.equal(active.total, 0);
  const inactive = await services.regularService.listRegulars({ ...LIST_DEFAULTS, status: "inactive" });
  assert.equal(inactive.total, 1);
  await rejectsWith(services.regularService.deactivate(aisyah.id), 409, "already_inactive");
  const back = await services.regularService.reactivate(aisyah.id);
  assert.equal(back.active, true);
});

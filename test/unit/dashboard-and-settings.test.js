import { test } from "node:test";
import assert from "node:assert/strict";
import { createTestContext, insertRegular } from "../helpers/fixtures.js";

test("today's dashboard counts stamps, free drinks and active regulars", async () => {
  const { services, repositories, staffId } = await createTestContext();
  const aisyah = await insertRegular(repositories, { stamps: 9 });
  await insertRegular(repositories, { name: "Daniel", phone: "012-3000 2002", active: false });
  await services.cardService.addStamp(aisyah.id, { receiptNo: "R-1042", staffId });
  await services.cardService.giveFreeDrink(aisyah.id, { staffId });

  const today = await services.dashboardService.today();
  assert.deepEqual(today, { date: "2027-01-04", stampsGiven: 1, freeDrinksGiven: 1, activeRegulars: 1 });
});

test("an undone stamp doesn't count on the dashboard", async () => {
  const { services, repositories, staffId } = await createTestContext();
  const aisyah = await insertRegular(repositories, { stamps: 2 });
  await services.cardService.addStamp(aisyah.id, { receiptNo: "R-1042", staffId });
  await services.cardService.undoLastStamp(aisyah.id, { staffId, reason: "Wrong card" });
  assert.equal((await services.dashboardService.today()).stampsGiven, 0);
});

test("settings start at the defaults and apply to every card", async () => {
  const { services, repositories } = await createTestContext();
  assert.deepEqual(await services.settingsService.getSettings(), {
    cafeName: "Mei's Café",
    stampsForFreeDrink: 10,
  });
  const aisyah = await insertRegular(repositories, { stamps: 4 });
  await services.settingsService.updateSettings({ cafeName: "Mei's Café KL", stampsForFreeDrink: 8 });
  const view = await services.regularService.getById(aisyah.id);
  assert.equal(view.status, "4 of 8");
  assert.equal(view.slots.length, 8);
});

// Sample data so the app isn't empty when the server starts: three counter staff and three regulars, whose
// stamps were each given for a NiagaPos Pro receipt. All names, numbers and receipts are made up.

import { EVENT_TYPES } from "../repositories/event-repository.js";

const STAFF_NAMES = ["Siti", "Jason", "Kumar"];

const REGULARS = [
  { name: "Aisyah", phone: "011-2000 1001", stamps: 7, joined: "2026-11-02T03:15:00.000Z" },
  { name: "Daniel", phone: "012-3000 2002", stamps: 3, joined: "2026-11-20T06:40:00.000Z" },
  { name: "Mei Ling", phone: "016-4000 3003", stamps: 9, joined: "2026-12-01T01:05:00.000Z" },
];

const DAY_MS = 24 * 60 * 60 * 1000;

/** Fills empty repositories with the sample staff, regulars and their stamp events. */
export async function seedRepositories(repositories) {
  const staff = [];
  for (const name of STAFF_NAMES) staff.push(await repositories.staff.insert({ name, active: true }));

  let receiptNumber = 1001;
  for (const sample of REGULARS) {
    const regular = await repositories.regulars.insert({
      name: sample.name,
      phone: sample.phone,
      stamps: sample.stamps,
      active: true,
      createdAt: sample.joined,
      updatedAt: sample.joined,
    });
    for (let index = 0; index < sample.stamps; index += 1) {
      await repositories.events.add({
        regularId: regular.id,
        type: EVENT_TYPES.STAMP,
        at: new Date(new Date(sample.joined).getTime() + index * 2 * DAY_MS).toISOString(),
        staffId: staff[index % staff.length].id,
        receiptNo: `R-${receiptNumber}`,
      });
      receiptNumber += 1;
    }
  }
}

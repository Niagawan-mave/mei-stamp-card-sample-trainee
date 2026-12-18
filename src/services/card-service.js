// What happens on a regular's card at the counter: a stamp for a paid order, the free drink, and undoing a stamp
// given by mistake. Every one of them is recorded as an event, with the staff member on duty.

import { conflict } from "../errors.js";
import { EVENT_TYPES, withoutUndone } from "../repositories/event-repository.js";
import { canGiveFreeDrink, hasRoomForStamp } from "./card-rules.js";
import { findUndoableStamp } from "./regular-service.js";

/**
 * @param {{ repositories: ReturnType<typeof import("../repositories/index.js").createMemoryRepositories>,
 *           clock: ReturnType<typeof import("../clock.js").createClock>,
 *           regularService: ReturnType<typeof import("./regular-service.js").createRegularService>,
 *           staffService: ReturnType<typeof import("./staff-service.js").createStaffService> }} dependencies
 */
export function createCardService({ repositories, clock, regularService, staffService }) {
  const { regulars, events, settings } = repositories;

  /** Fails with 409 when the regular is deactivated. */
  function requireActive(regular) {
    if (!regular.active) throw conflict("regular_inactive", "This regular is deactivated.");
  }

  /** Fails with 409 when this receipt already gave a stamp that still counts. */
  async function requireReceiptUnused(receiptNo) {
    const counting = withoutUndone(await events.listAll());
    const used = counting.some((event) => event.type === EVENT_TYPES.STAMP && event.receiptNo === receiptNo);
    if (used) throw conflict("receipt_already_used", `Receipt ${receiptNo} already gave a stamp.`);
  }

  return {
    /** Adds one stamp for a paid order, recorded with its NiagaPos Pro receipt number. */
    async addStamp(id, { receiptNo, staffId }) {
      const regular = await regularService.requireRegular(id);
      requireActive(regular);
      await staffService.requireActiveStaff(staffId);
      await requireReceiptUnused(receiptNo);
      const { stampsForFreeDrink } = await settings.get();
      if (!hasRoomForStamp(regular.stamps, stampsForFreeDrink)) {
        throw conflict("card_full", "This card is full. Give the free drink first.");
      }
      const now = clock.now().toISOString();
      const updated = await regulars.update(id, { stamps: regular.stamps + 1, updatedAt: now });
      await events.add({ regularId: id, type: EVENT_TYPES.STAMP, at: now, staffId, receiptNo });
      return regularService.toView(updated);
    },

    /** Gives the free drink: the card starts again from 0. */
    async giveFreeDrink(id, { staffId }) {
      const regular = await regularService.requireRegular(id);
      await staffService.requireActiveStaff(staffId);
      const { stampsForFreeDrink } = await settings.get();
      if (!canGiveFreeDrink(regular.stamps, stampsForFreeDrink)) {
        throw conflict("free_drink_not_ready", `Not yet: ${regular.stamps} of ${stampsForFreeDrink} stamps.`);
      }
      const now = clock.now().toISOString();
      const updated = await regulars.update(id, { stamps: 0, updatedAt: now });
      await events.add({ regularId: id, type: EVENT_TYPES.FREE_DRINK, at: now, staffId });
      return regularService.toView(updated);
    },

    /** Takes back the last stamp, soon after it was given by mistake. Records why; never deletes anything. */
    async undoLastStamp(id, { staffId, reason }) {
      const regular = await regularService.requireRegular(id);
      await staffService.requireActiveStaff(staffId);
      const stamp = findUndoableStamp(await events.listForRegular(id), clock.now());
      if (!stamp) {
        throw conflict("nothing_to_undo", "Only the last stamp can be undone, and only within 5 minutes.");
      }
      const now = clock.now().toISOString();
      const updated = await regulars.update(id, { stamps: Math.max(0, regular.stamps - 1), updatedAt: now });
      await events.add({
        regularId: id,
        type: EVENT_TYPES.STAMP_UNDONE,
        at: now,
        staffId,
        undoesEventId: stamp.id,
        reason,
      });
      return regularService.toView(updated);
    },
  };
}

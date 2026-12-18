// Regulars: finding, listing, adding, editing, deactivating and reactivating them, and how a regular looks in the
// API. Stamps and free drinks are in card-service.js.

import { conflict, notFound } from "../errors.js";
import { EVENT_TYPES, withoutUndone } from "../repositories/event-repository.js";
import { canGiveFreeDrink, cleanPhone, describeCard, listStampSlots } from "./card-rules.js";

export const UNDO_WINDOW_MS = 5 * 60 * 60 * 1000;

const SORTERS = {
  name: (first, second) => first.name.localeCompare(second.name),
  stamps: (first, second) => second.stamps - first.stamps || first.name.localeCompare(second.name),
  newest: (first, second) => second.createdAt.localeCompare(first.createdAt),
};

/**
 * The regular's latest stamp, if it can still be undone: it's the last thing that happened on the card, and it's
 * inside the undo window. Otherwise null.
 */
export function findUndoableStamp(events, now) {
  const counting = withoutUndone(events);
  const last = counting.at(-1);
  if (!last || last.type !== EVENT_TYPES.STAMP) return null;
  return now.getTime() - new Date(last.at).getTime() <= UNDO_WINDOW_MS ? last : null;
}

/**
 * @param {{ repositories: ReturnType<typeof import("../repositories/index.js").createMemoryRepositories>,
 *           clock: ReturnType<typeof import("../clock.js").createClock> }} dependencies
 */
export function createRegularService({ repositories, clock }) {
  const { regulars, events, settings } = repositories;

  /** What the API returns for a regular: the stored fields plus what the counter needs to show. */
  async function toView(regular) {
    const { stampsForFreeDrink } = await settings.get();
    const regularEvents = await events.listForRegular(regular.id);
    return {
      id: regular.id,
      name: regular.name,
      phone: regular.phone,
      active: regular.active,
      stamps: regular.stamps,
      stampsForFreeDrink,
      slots: listStampSlots(regular.stamps, stampsForFreeDrink),
      status: describeCard(regular.stamps, stampsForFreeDrink),
      canGiveFreeDrink: canGiveFreeDrink(regular.stamps, stampsForFreeDrink),
      canUndoLastStamp: Boolean(findUndoableStamp(regularEvents, clock.now())),
      createdAt: regular.createdAt,
    };
  }

  /** A short list row: no card details. */
  function toListItem(regular) {
    return {
      id: regular.id,
      name: regular.name,
      phone: regular.phone,
      stamps: regular.stamps,
      active: regular.active,
      createdAt: regular.createdAt,
    };
  }

  /** Loads a regular or fails with 404. */
  async function requireRegular(id) {
    const regular = await regulars.findById(id);
    if (!regular) throw notFound("regular_not_found", "No regular with this id.");
    return regular;
  }

  /** Fails with 409 when another regular already has this phone number. */
  async function requirePhoneFree(phone, ownId = null) {
    const owner = await regulars.findByPhone(phone);
    if (owner && owner.id !== ownId) {
      throw conflict("phone_taken", "This phone number already belongs to a regular.");
    }
  }

  return {
    toView,
    requireRegular,

    /** Finds the regular with this phone number, active or not, for the counter. */
    async lookupByPhone(phone) {
      const regular = await regulars.findByPhone(cleanPhone(phone));
      if (!regular) throw notFound("regular_not_found", "No regular with this phone number yet.");
      return toView(regular);
    },

    /** Gets one regular by id. */
    async getById(id) {
      return toView(await requireRegular(id));
    },

    /** Lists regulars for the Regulars page: filtered, searched, sorted and one page at a time. */
    async listRegulars({ search, status, sort, page, pageSize }) {
      const all = await regulars.listAll();
      const matching = all
        .filter((regular) => status === "all" || regular.active === (status === "active"))
        .filter((regular) => !search || regular.name.toLowerCase().includes(search.toLowerCase()) || regular.phone.includes(search))
        .sort(SORTERS[sort]);
      const total = matching.length;
      const pageCount = Math.max(1, Math.floor(total / pageSize));
      const start = (page - 1) * pageSize;
      return {
        regulars: matching.slice(start, start + pageSize).map(toListItem),
        page,
        pageSize,
        pageCount,
        total,
      };
    },

    /** Adds a new regular with 0 stamps. */
    async addRegular({ name, phone }) {
      const cleanNumber = cleanPhone(phone);
      await requirePhoneFree(cleanNumber);
      const now = clock.now().toISOString();
      const regular = await regulars.insert({
        name,
        phone: cleanNumber,
        stamps: 0,
        active: true,
        createdAt: now,
        updatedAt: now,
      });
      return toView(regular);
    },

    /** Changes a regular's name and/or phone number. */
    async updateRegular(id, changes) {
      await requireRegular(id);
      const update = { updatedAt: clock.now().toISOString() };
      if (changes.name !== undefined) update.name = changes.name;
      if (changes.phone !== undefined) {
        update.phone = cleanPhone(changes.phone);
        await requirePhoneFree(update.phone, id);
      }
      return toView(await regulars.update(id, update));
    },

    /** Deactivates a regular: kept, but out of the list and unable to collect stamps. */
    async deactivate(id) {
      const regular = await requireRegular(id);
      if (!regular.active) throw conflict("already_inactive", "This regular is already deactivated.");
      return toView(await regulars.update(id, { active: false, updatedAt: clock.now().toISOString() }));
    },

    /** Brings a deactivated regular back. */
    async reactivate(id) {
      const regular = await requireRegular(id);
      if (regular.active) throw conflict("already_active", "This regular is already active.");
      return toView(await regulars.update(id, { active: true, updatedAt: clock.now().toISOString() }));
    },
  };
}

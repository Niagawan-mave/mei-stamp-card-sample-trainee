// Data access for card events: every stamp, free drink and undo, in the order they happened. Events are never
// changed or deleted; an undo is a new event that points at the stamp it cancels. In memory, like the regulars.

import { randomUUID } from "node:crypto";

export const EVENT_TYPES = Object.freeze({
  STAMP: "stamp",
  FREE_DRINK: "free_drink",
  STAMP_UNDONE: "stamp_undone",
});

/**
 * @typedef {object} CardEvent
 * @property {string} id
 * @property {string} regularId
 * @property {"stamp" | "free_drink" | "stamp_undone"} type
 * @property {string} at ISO time
 * @property {string} staffId who did it at the counter
 * @property {string} [receiptNo] stamp: the NiagaPos Pro receipt it was given for
 * @property {string} [undoesEventId] stamp_undone: the stamp it cancels
 * @property {string} [reason] stamp_undone: why
 *
 * @typedef {object} EventRepository
 * @property {(fields: Omit<CardEvent, "id">) => Promise<CardEvent>} add
 * @property {(regularId: string) => Promise<CardEvent[]>} listForRegular oldest first
 * @property {() => Promise<CardEvent[]>} listAll oldest first
 */

/** @returns {EventRepository} */
export function createMemoryEventRepository() {
  const events = [];
  const copy = (event) => ({ ...event });

  return {
    async add(fields) {
      const event = { ...fields, id: randomUUID() };
      events.push(event);
      return copy(event);
    },
    async listForRegular(regularId) {
      return events.filter((event) => event.regularId === regularId).map(copy);
    },
    async listAll() {
      return events.map(copy);
    },
  };
}

/** The events that still count: every stamp_undone removes the stamp it points at, and itself. */
export function withoutUndone(events) {
  const undoneIds = new Set(
    events.filter((event) => event.type === EVENT_TYPES.STAMP_UNDONE).map((event) => event.undoesEventId),
  );
  return events.filter((event) => event.type !== EVENT_TYPES.STAMP_UNDONE && !undoneIds.has(event.id));
}

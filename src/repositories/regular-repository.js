// Data access for regulars. Services use only the functions below, so the storage behind them can change
// without touching any rule. This one keeps everything in memory: it is gone when the server restarts.

import { randomUUID } from "node:crypto";

/**
 * @typedef {object} Regular
 * @property {string} id
 * @property {string} name
 * @property {string} phone
 * @property {number} stamps
 * @property {boolean} active false once deactivated; the regular is kept
 * @property {string} createdAt ISO time
 * @property {string} updatedAt ISO time
 *
 * @typedef {object} RegularRepository
 * @property {(id: string) => Promise<Regular | null>} findById
 * @property {(phone: string) => Promise<Regular | null>} findByPhone
 * @property {() => Promise<Regular[]>} listAll
 * @property {(fields: Omit<Regular, "id">) => Promise<Regular>} insert
 * @property {(id: string, changes: Partial<Regular>) => Promise<Regular>} update
 */

/** @returns {RegularRepository} */
export function createMemoryRegularRepository() {
  const regulars = new Map();
  const copy = (record) => (record ? { ...record } : null);

  return {
    async findById(id) {
      return copy(regulars.get(id));
    },
    async findByPhone(phone) {
      return copy([...regulars.values()].find((regular) => regular.phone.replace(/\D/g, "") === phone));
    },
    async listAll() {
      return [...regulars.values()].map(copy);
    },
    async insert(fields) {
      const regular = { ...fields, id: randomUUID() };
      regulars.set(regular.id, regular);
      return copy(regular);
    },
    async update(id, changes) {
      const current = regulars.get(id);
      if (!current) throw new Error(`Regular ${id} doesn't exist.`);
      const updated = { ...current, ...changes, id };
      regulars.set(id, updated);
      return copy(updated);
    },
  };
}

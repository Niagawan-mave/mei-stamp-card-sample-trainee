// Data access for counter staff. In memory.

import { randomUUID } from "node:crypto";

/**
 * @typedef {object} Staff
 * @property {string} id
 * @property {string} name
 * @property {boolean} active
 *
 * @typedef {object} StaffRepository
 * @property {() => Promise<Staff[]>} listAll
 * @property {(id: string) => Promise<Staff | null>} findById
 * @property {(fields: Omit<Staff, "id">) => Promise<Staff>} insert
 */

/** @returns {StaffRepository} */
export function createMemoryStaffRepository() {
  const staff = new Map();
  const copy = (record) => (record ? { ...record } : null);

  return {
    async listAll() {
      return [...staff.values()].map(copy);
    },
    async findById(id) {
      return copy(staff.get(id));
    },
    async insert(fields) {
      const record = { ...fields, id: randomUUID() };
      staff.set(record.id, record);
      return copy(record);
    },
  };
}

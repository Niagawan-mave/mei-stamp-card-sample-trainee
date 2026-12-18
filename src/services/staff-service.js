// Counter staff: who can be on duty, and checking the one named on a stamp or a free drink.

import { notFound } from "../errors.js";

/** @param {{ staff: import("../repositories/staff-repository.js").StaffRepository }} repositories */
export function createStaffService({ staff }) {
  return {
    /** Active staff, by name, for the "Staff on duty" picker. */
    async listActiveStaff() {
      const all = await staff.listAll();
      return all
        .filter((member) => member.active)
        .sort((first, second) => first.name.localeCompare(second.name))
        .map(({ id, name }) => ({ id, name }));
    },

    /** The staff member with this id, if they are active; otherwise a 404. */
    async requireActiveStaff(staffId) {
      const member = await staff.findById(staffId);
      if (!member || !member.active) throw notFound("staff_not_found", "Pick who is on duty.");
      return member;
    },
  };
}

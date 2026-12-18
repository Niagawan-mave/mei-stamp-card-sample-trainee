// Creates one of each repository. server.js and the tests both start from here.

import { createMemoryEventRepository } from "./event-repository.js";
import { createMemoryRegularRepository } from "./regular-repository.js";
import { createMemorySettingsRepository } from "./settings-repository.js";
import { createMemoryStaffRepository } from "./staff-repository.js";

/** All the repositories the app needs, empty, with the default settings. */
export function createMemoryRepositories() {
  return {
    regulars: createMemoryRegularRepository(),
    events: createMemoryEventRepository(),
    staff: createMemoryStaffRepository(),
    settings: createMemorySettingsRepository(),
  };
}

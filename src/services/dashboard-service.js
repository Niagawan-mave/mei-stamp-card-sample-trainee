// The Today dashboard: three counts for the café's day, in Malaysia time.

import { EVENT_TYPES, withoutUndone } from "../repositories/event-repository.js";

/**
 * @param {{ repositories: ReturnType<typeof import("../repositories/index.js").createMemoryRepositories>,
 *           clock: ReturnType<typeof import("../clock.js").createClock> }} dependencies
 */
export function createDashboardService({ repositories, clock }) {
  const { regulars, events } = repositories;

  return {
    /** Stamps and free drinks given today, and how many regulars are active. */
    async today() {
      const date = clock.malaysiaDate();
      const todays = withoutUndone(await events.listAll()).filter((event) => event.at.slice(0, 10) === date);
      const allRegulars = await regulars.listAll();
      return {
        date,
        stampsGiven: todays.filter((event) => event.type === EVENT_TYPES.STAMP).length,
        freeDrinksGiven: todays.filter((event) => event.type === EVENT_TYPES.FREE_DRINK).length,
        activeRegulars: allRegulars.filter((regular) => regular.active).length,
      };
    },
  };
}

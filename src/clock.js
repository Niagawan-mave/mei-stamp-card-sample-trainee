// Time for the whole app. Code asks the clock for "now" and for the calendar date in Malaysia, so tests can pass a
// fixed clock instead of the real one.

export const MALAYSIA_UTC_OFFSET_HOURS = 8;
const HOUR_MS = 60 * 60 * 1000;

/**
 * Creates a clock.
 * @param {() => Date} [readNow] where "now" comes from; the real time by default
 */
export function createClock(readNow = () => new Date()) {
  return {
    /** The current moment. */
    now() {
      return readNow();
    },
    /** The calendar date in Malaysia of a moment, as "YYYY-MM-DD". */
    malaysiaDate(moment = readNow()) {
      const shifted = new Date(moment.getTime() + MALAYSIA_UTC_OFFSET_HOURS * HOUR_MS);
      return shifted.toISOString().slice(0, 10);
    },
  };
}

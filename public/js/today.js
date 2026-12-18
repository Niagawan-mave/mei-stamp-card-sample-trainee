// The Today page: three counts for the café's day.

import { getToday } from "./api.js";
import { byId, runAction } from "./ui.js";

/** Formats "2027-01-04" as "Monday, 4 January 2027". */
function formatDate(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-MY", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function initToday() {
  /** Loads and shows today's counts. */
  function load() {
    return runAction(byId("page-today"), async () => {
      const today = await getToday();
      byId("today-date").textContent = formatDate(today.date);
      byId("today-stamps").textContent = String(today.stampsGiven);
      byId("today-drinks").textContent = String(today.freeDrinksGiven);
      byId("today-active").textContent = String(today.activeRegulars);
    });
  }

  byId("today-refresh").addEventListener("click", load);
  return { onShow: load };
}

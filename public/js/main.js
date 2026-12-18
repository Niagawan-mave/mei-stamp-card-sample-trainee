// Starts the app: loads the settings and the staff, then shows the page named in the address (#counter, ...).

import { getSettings, listStaff } from "./api.js";
import { initCounter } from "./counter.js";
import { initRegulars } from "./regulars.js";
import { initSettings } from "./settings.js";
import { initToday } from "./today.js";
import { byId, showNotice } from "./ui.js";

const STAFF_STORAGE_KEY = "mei-stamp-card-staff-on-duty";
const PAGES = ["counter", "regulars", "today", "settings"];

const state = { settings: { cafeName: "Mei's Café", stampsForFreeDrink: 10 } };

/** Shows the café's name in the header and the tab title. */
function applySettings(settings) {
  state.settings = settings;
  byId("cafe-name").textContent = settings.cafeName;
  document.title = `${settings.cafeName} · Stamp card`;
}

/** Fills the "Staff on duty" picker and remembers the choice on this device. */
async function loadStaff() {
  const picker = byId("staff-on-duty");
  const staff = await listStaff();
  picker.replaceChildren(
    new Option("Pick who's on duty", ""),
    ...staff.map((member) => new Option(member.name, member.id)),
  );
  let saved = "";
  try {
    saved = localStorage.getItem(STAFF_STORAGE_KEY) ?? "";
  } catch {
    saved = "";
  }
  if (staff.some((member) => member.id === saved)) picker.value = saved;
  picker.addEventListener("change", () => {
    try {
      localStorage.setItem(STAFF_STORAGE_KEY, picker.value);
    } catch {
      // Without storage the picker just starts empty next time.
    }
  });
}

const pages = {
  counter: initCounter({
    getStaffId: () => byId("staff-on-duty").value,
    getCafeName: () => state.settings.cafeName,
  }),
  regulars: initRegulars(),
  today: initToday(),
  settings: initSettings({ getSettings: () => state.settings, onSaved: applySettings }),
};

/** Shows the page in the address bar's #hash, and marks its tab. */
function showPage() {
  const name = PAGES.includes(location.hash.slice(1)) ? location.hash.slice(1) : "counter";
  for (const page of PAGES) {
    byId(`page-${page}`).hidden = page !== name;
    const link = document.querySelector(`[data-page-link="${page}"]`);
    if (page === name) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  showNotice("");
  pages[name].onShow();
}

window.addEventListener("hashchange", showPage);

try {
  applySettings(await getSettings());
  await loadStaff();
} catch {
  showNotice("Can't reach the server. Is it running?", "error");
}
showPage();

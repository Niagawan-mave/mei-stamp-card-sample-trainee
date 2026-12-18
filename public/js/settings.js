// The Settings page: the café's name and how many stamps earn the free drink.

import { saveSettings } from "./api.js";
import { byId, runAction, showNotice } from "./ui.js";

/**
 * @param {{ getSettings: () => { cafeName: string, stampsForFreeDrink: number },
 *           onSaved: (settings: object) => void }} context
 */
export function initSettings({ getSettings, onSaved }) {
  /** Fills the form with the current settings. */
  function fill() {
    const settings = getSettings();
    byId("settings-cafe").value = settings.cafeName;
    byId("settings-stamps").value = String(settings.stampsForFreeDrink);
  }

  byId("settings-form").addEventListener("submit", (event) => {
    event.preventDefault();
    runAction(byId("settings-form"), async () => {
      const saved = await saveSettings({
        cafeName: byId("settings-cafe").value,
        stampsForFreeDrink: Number(byId("settings-stamps").value),
      });
      onSaved(saved);
      showNotice("Settings saved.", "ok");
    });
  });

  return { onShow: fill };
}

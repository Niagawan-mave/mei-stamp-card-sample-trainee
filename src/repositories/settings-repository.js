// Data access for the café's settings. In memory, starting from the defaults.

export const DEFAULT_SETTINGS = Object.freeze({ cafeName: "Mei's Café", stampsForFreeDrink: 10 });

/**
 * @typedef {{ cafeName: string, stampsForFreeDrink: number }} Settings
 * @typedef {object} SettingsRepository
 * @property {() => Promise<Settings>} get
 * @property {(settings: Settings) => Promise<Settings>} save
 */

/** @returns {SettingsRepository} */
export function createMemorySettingsRepository(initial = DEFAULT_SETTINGS) {
  let settings = { ...initial };
  return {
    async get() {
      return { ...settings };
    },
    async save(next) {
      settings = { ...next };
      return { ...settings };
    },
  };
}

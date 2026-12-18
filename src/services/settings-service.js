// The café's settings: its name, and how many stamps earn the free drink.

/** @param {{ settings: import("../repositories/settings-repository.js").SettingsRepository }} repositories */
export function createSettingsService({ settings }) {
  return {
    /** The current settings. */
    async getSettings() {
      return settings.get();
    },

    /** Saves new settings; they apply to every card straight away. */
    async updateSettings(next) {
      return settings.save(next);
    },
  };
}

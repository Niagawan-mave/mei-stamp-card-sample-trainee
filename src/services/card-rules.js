// The stamp card rules on their own: no storage, no HTTP, no clock. The services use them.
// stampsNeeded is the café's setting: how many stamps earn the free drink.

/** The index of the card's last slot; slots are numbered from 0. */
function lastSlotIndex(stampsNeeded) {
  return stampsNeeded - 1;
}

/** The slots of a card, for drawing it: which ones are filled. */
export function listStampSlots(stamps, stampsNeeded) {
  return Array.from({ length: lastSlotIndex(stampsNeeded) + 1 }, (_, index) => index < stamps);
}

/** Whether a card still has room for another stamp. */
export function hasRoomForStamp(stamps, stampsNeeded) {
  return stamps < stampsNeeded;
}

/** Whether the counter may give the free drink. */
export function canGiveFreeDrink(stamps, stampsNeeded) {
  return stamps >= lastSlotIndex(stampsNeeded);
}

/** What the card says at the counter: "7 of 10", or "Free drink ready". */
export function describeCard(stamps, stampsNeeded) {
  if (stamps >= stampsNeeded) return "Free drink ready";
  return `${stamps} of ${stampsNeeded}`;
}

/** Cleans a phone number as typed at the counter, before it's saved or looked up. */
export function cleanPhone(phone) {
  return phone.replace(/\D/g, "");
}

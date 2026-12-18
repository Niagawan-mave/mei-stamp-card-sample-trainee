// Draws the stamp slots of a loyalty card: an ink chop in every filled slot, each pressed at its own angle, a
// dashed circle in every empty one, and the last slot marked as the free drink.

const SVG_NS = "http://www.w3.org/2000/svg";

// How far each chop is turned, slot by slot, so the card looks stamped by hand.
const CHOP_ANGLES = [-18, 12, -6, 21, -14, 8, -22, 15, -9, 19, -4, 13, -20, 6, -11, 17, -7, 22, -16, 10];

/** An inline SVG that shows one of the symbols in index.html. */
function symbol(id, className) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", className);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const use = document.createElementNS(SVG_NS, "use");
  use.setAttribute("href", `#${id}`);
  svg.append(use);
  return svg;
}

/** Fills the list with one slot per stamp the card holds. */
export function drawSlots(list, slots) {
  const filledCount = slots.filter(Boolean).length;
  list.setAttribute("aria-label", `Stamps: ${filledCount} of ${slots.length}`);
  list.replaceChildren(
    ...slots.map((isFilled, index) => {
      const isFreeSlot = index === slots.length - 1;
      const slot = document.createElement("li");
      slot.className = ["slot", isFilled ? "filled" : "", isFreeSlot ? "free" : ""].filter(Boolean).join(" ");
      slot.setAttribute(
        "aria-label",
        `Stamp ${index + 1}${isFreeSlot ? ", the free drink" : ""}: ${isFilled ? "stamped" : "empty"}`,
      );
      if (isFilled) {
        const chop = symbol("chop-cup", "chop");
        chop.style.setProperty("--tilt", `${CHOP_ANGLES[index % CHOP_ANGLES.length]}deg`);
        slot.append(chop);
      } else if (isFreeSlot) {
        slot.append(symbol("cup-outline", "free-cup"));
      }
      if (isFreeSlot) {
        const label = document.createElement("span");
        label.className = "free-label";
        label.textContent = "Free";
        label.setAttribute("aria-hidden", "true");
        slot.append(label);
      }
      return slot;
    }),
  );
}

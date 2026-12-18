// The Counter page: find or add a regular, then stamp their card, give the free drink or undo a stamp.

import { ApiError, addRegular, addStamp, giveFreeDrink, lookupRegular, undoLastStamp } from "./api.js";
import { drawSlots } from "./stamp-card.js";
import { byId, runAction, showNotice } from "./ui.js";

/**
 * @param {{ getStaffId: () => string, getCafeName: () => string }} context
 */
export function initCounter({ getStaffId, getCafeName }) {
  const state = { regular: null };

  /** Fails early, in the page, when nobody is picked as on duty. */
  function requireStaff() {
    const staffId = getStaffId();
    if (!staffId) throw new ApiError(400, "no_staff", "Pick who is on duty first.");
    return staffId;
  }

  /** Draws the current regular's card and which actions are possible. */
  function render() {
    const { regular } = state;
    byId("card").hidden = !regular;
    byId("card-actions").hidden = !regular;
    if (!regular) return;
    byId("card-cafe").textContent = `${getCafeName()} · Loyalty card`;
    byId("card-name").textContent = regular.name;
    byId("card-phone").textContent = regular.phone;
    const left = regular.stampsForFreeDrink - regular.stamps;
    byId("card-status").textContent = left > 0 ? `${regular.status} · ${left} more to a free drink` : regular.status;
    byId("card-inactive").hidden = regular.active;
    byId("card").classList.toggle("is-inactive", !regular.active);
    drawSlots(byId("card-slots"), regular.slots);
    byId("stamp-form").querySelector("button").disabled = !regular.active;
    byId("receipt-no").disabled = !regular.active;
    byId("give-free-drink").disabled = !regular.canGiveFreeDrink;
    byId("undo-open").hidden = true;
    if (!regular.canUndoLastStamp) byId("undo-form").hidden = true;
  }

  /** Shows a regular, or clears the card. */
  function show(regular) {
    state.regular = regular;
    render();
  }

  byId("find-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const phone = byId("find-phone").value.trim();
    showNotice("");
    if (!phone) return showNotice("Type the regular's phone number.", "error");
    runAction(byId("find-form"), async () => {
      try {
        show(await lookupRegular(phone));
        byId("add-form").hidden = true;
        byId("receipt-no").focus();
      } catch (error) {
        if (!(error instanceof ApiError) || error.code !== "regular_not_found") throw error;
        show(null);
        byId("add-phone").textContent = phone;
        byId("add-form").hidden = false;
        byId("add-name").value = "";
        byId("add-name").focus();
        showNotice("No regular with this number yet. Add them below.");
      }
    });
  });

  byId("add-form").addEventListener("submit", (event) => {
    event.preventDefault();
    runAction(byId("add-form"), async () => {
      const regular = await addRegular(byId("add-name").value.trim(), byId("add-phone").textContent);
      byId("add-form").hidden = true;
      show(regular);
      showNotice(`${regular.name} is now a regular.`, "ok");
    });
  });

  byId("stamp-form").addEventListener("submit", (event) => {
    event.preventDefault();
    runAction(
      byId("card-actions"),
      async () => {
        const regular = await addStamp(state.regular.id, byId("receipt-no").value, requireStaff());
        byId("receipt-no").value = "";
        show(regular);
        showNotice("Stamp added.", "ok");
      },
      render,
    );
  });

  byId("give-free-drink").addEventListener("click", () => {
    runAction(
      byId("card-actions"),
      async () => {
        show(await giveFreeDrink(state.regular.id, requireStaff()));
        showNotice("Free drink given. The card starts again.", "ok");
      },
      render,
    );
  });

  byId("undo-open").addEventListener("click", () => {
    byId("undo-form").hidden = false;
    byId("undo-reason").value = "";
    byId("undo-reason").focus();
  });

  byId("undo-form").addEventListener("submit", (event) => {
    event.preventDefault();
    runAction(
      byId("card-actions"),
      async () => {
        const regular = await undoLastStamp(state.regular.id, byId("undo-reason").value, requireStaff());
        byId("undo-form").hidden = true;
        show(regular);
        showNotice("Last stamp undone.", "ok");
      },
      render,
    );
  });

  return {
    /** Called when the page opens: redraw with the latest settings. */
    onShow: render,
  };
}

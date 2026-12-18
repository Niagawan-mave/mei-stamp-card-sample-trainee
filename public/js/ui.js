// Small helpers every page uses: finding elements, the message line, the busy state and running an action.

import { ApiError } from "./api.js";

export const byId = (id) => document.getElementById(id);

/** Shows a short message; kind is "info", "ok" or "error". An empty text hides it. */
export function showNotice(text, kind = "info") {
  const notice = byId("notice");
  notice.textContent = text;
  notice.className = `notice ${kind}`;
  notice.hidden = !text;
}

/** Marks an element busy while a request runs, and disables its buttons. */
export function setBusy(element, isBusy) {
  element.setAttribute("aria-busy", String(isBusy));
  for (const button of element.querySelectorAll("button")) button.disabled = isBusy;
}

/** Runs one action with the busy state on, shows its error if it fails, then calls done (to redraw). */
export async function runAction(element, action, done = () => {}) {
  setBusy(element, true);
  try {
    await action();
  } catch (error) {
    showNotice(error instanceof ApiError ? error.message : "Something went wrong.", "error");
  } finally {
    setBusy(element, false);
    done();
  }
}

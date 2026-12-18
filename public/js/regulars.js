// The Regulars page: search, filter, sort and page through regulars; edit, deactivate or reactivate one.

import { listRegulars, setRegularActive, updateRegular } from "./api.js";
import { byId, runAction, showNotice } from "./ui.js";

const SEARCH_DELAY_MS = 250;

/** Builds one table row for a regular. */
function rowHtml(regular) {
  return `<tr data-id="${regular.id}">
    <td>${regular.name}</td>
    <td>${regular.phone}</td>
    <td class="number">${regular.stamps}</td>
    <td><span class="badge ${regular.active ? "active" : "inactive"}">${regular.active ? "Active" : "Deactivated"}</span></td>
    <td class="row-actions">
      <button type="button" class="button ghost small" data-action="edit">Edit</button>
      <button type="button" class="button ghost small" data-action="${regular.active ? "deactivate" : "reactivate"}">${
        regular.active ? "Deactivate" : "Reactivate"
      }</button>
    </td>
  </tr>`;
}

export function initRegulars() {
  const state = { page: 1, result: null, editing: null, searchTimer: 0 };
  const panel = () => byId("page-regulars");

  /** The filters as the API wants them. */
  function filters() {
    return {
      search: byId("regulars-search").value.trim(),
      status: byId("regulars-status").value,
      sort: byId("regulars-sort").value,
      page: String(state.page),
    };
  }

  /** Draws the table and the pager. */
  function render() {
    const { result } = state;
    if (!result) return;
    byId("regulars-rows").innerHTML = result.regulars.map(rowHtml).join("");
    byId("regulars-empty").hidden = result.total > 0;
    byId("page-info").textContent = `Page ${result.page} of ${result.pageCount} · ${result.total} regulars`;
    byId("page-prev").disabled = result.page <= 1;
    byId("page-next").disabled = result.page >= result.pageCount;
  }

  /** Loads the current page from the server. */
  function load() {
    return runAction(
      panel(),
      async () => {
        state.result = await listRegulars(filters());
      },
      render,
    );
  }

  /** Opens the edit form for a regular. */
  function startEdit(regular) {
    state.editing = regular;
    byId("edit-name").value = regular.name;
    byId("edit-phone").value = regular.phone;
    byId("edit-form").hidden = false;
    byId("edit-name").focus();
  }

  /** Closes the edit form. */
  function stopEdit() {
    state.editing = null;
    byId("edit-form").hidden = true;
  }

  byId("regulars-search").addEventListener("input", () => {
    window.clearTimeout(state.searchTimer);
    state.searchTimer = window.setTimeout(() => {
      state.page = 1;
      load();
    }, SEARCH_DELAY_MS);
  });
  for (const id of ["regulars-status", "regulars-sort"]) {
    byId(id).addEventListener("change", () => {
      state.page = 1;
      load();
    });
  }
  byId("regulars-filters").addEventListener("submit", (event) => event.preventDefault());
  byId("page-prev").addEventListener("click", () => {
    state.page -= 1;
    load();
  });
  byId("page-next").addEventListener("click", () => {
    state.page += 1;
    load();
  });

  byId("regulars-rows").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const id = button.closest("tr").dataset.id;
    const regular = state.result.regulars.find((item) => item.id === id);
    if (button.dataset.action === "edit") return startEdit(regular);
    const activate = button.dataset.action === "reactivate";
    runAction(
      panel(),
      async () => {
        await setRegularActive(id, activate);
        showNotice(`${regular.name} is ${activate ? "active again" : "deactivated"}.`, "ok");
        await listRegulars(filters()).then((result) => {
          state.result = result;
        });
      },
      render,
    );
  });

  byId("edit-cancel").addEventListener("click", stopEdit);
  byId("edit-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const { editing } = state;
    runAction(
      byId("edit-form"),
      async () => {
        const updated = await updateRegular(editing.id, {
          name: byId("edit-name").value,
          phone: byId("edit-phone").value,
        });
        stopEdit();
        showNotice(`Saved ${updated.name}.`, "ok");
        state.result = await listRegulars(filters());
      },
      render,
    );
  });

  return {
    /** Called when the page opens. */
    onShow: load,
  };
}

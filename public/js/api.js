// Talks to the server's JSON API. Every function returns the data, or throws an ApiError with the server's
// message, so the pages show one kind of error.

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

/** Sends one request and returns the parsed body, or throws the API's error. */
async function request(method, path, body) {
  let response;
  try {
    response = await fetch(path, {
      method,
      headers: body ? { "content-type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "network_error", "Can't reach the server. Is it running?");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = data.error ?? {};
    throw new ApiError(response.status, error.code ?? "unknown", error.message ?? "Something went wrong.");
  }
  return data;
}

const regularPath = (id, action = "") => `/api/regulars/${encodeURIComponent(id)}${action}`;

/** Finds a regular by phone number. */
export const lookupRegular = async (phone) =>
  (await request("GET", `/api/regulars/lookup?phone=${encodeURIComponent(phone)}`)).regular;

/** One page of regulars: { regulars, page, pageCount, total }. */
export const listRegulars = (filters) => request("GET", `/api/regulars?${new URLSearchParams(filters)}`);

/** Adds a new regular. */
export const addRegular = async (name, phone) =>
  (await request("POST", "/api/regulars", { name, phone })).regular;

/** Changes a regular's name and/or phone. */
export const updateRegular = async (id, changes) =>
  (await request("PATCH", regularPath(id), changes)).regular;

/** Deactivates or reactivates a regular. */
export const setRegularActive = async (id, active) =>
  (await request("POST", regularPath(id, active ? "/reactivate" : "/deactivate"))).regular;

/** Adds a stamp for a receipt. */
export const addStamp = async (id, receiptNo, staffId) =>
  (await request("POST", regularPath(id, "/stamps"), { receiptNo, staffId })).regular;

/** Undoes the last stamp. */
export const undoLastStamp = async (id, reason, staffId) =>
  (await request("POST", regularPath(id, "/stamps/undo"), { reason, staffId })).regular;

/** Gives the free drink. */
export const giveFreeDrink = async (id, staffId) =>
  (await request("POST", regularPath(id, "/free-drink"), { staffId })).regular;

/** The active staff, for the "Staff on duty" picker. */
export const listStaff = async () => (await request("GET", "/api/staff")).staff;

/** The café's settings. */
export const getSettings = async () => (await request("GET", "/api/settings")).settings;

/** Saves the café's settings. */
export const saveSettings = async (settings) => (await request("PUT", "/api/settings", settings)).settings;

/** Today's counts. */
export const getToday = async () => (await request("GET", "/api/dashboard/today")).today;

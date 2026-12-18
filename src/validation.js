// Checks what comes in from the outside (body, query, path) in one place. Routes call these and pass clean values
// to the services; nothing below the routes reads the raw request.

import { validationError } from "./errors.js";

export const MAX_NAME_LENGTH = 60;
export const MAX_PHONE_LENGTH = 20;
export const MAX_RECEIPT_LENGTH = 30;
export const MAX_REASON_LENGTH = 200;
export const MAX_CAFE_NAME_LENGTH = 40;
export const MIN_STAMPS_FOR_FREE_DRINK = 5;
export const MAX_STAMPS_FOR_FREE_DRINK = 20;
export const MAX_PAGE_SIZE = 50;
export const DEFAULT_PAGE_SIZE = 10;
export const REGULAR_SORTS = ["name", "stamps", "newest"];
export const REGULAR_STATUSES = ["active", "inactive", "all"];

const PHONE_CHARACTERS = /^[0-9+\-\s()]+$/;
const RECEIPT_CHARACTERS = /^[A-Za-z0-9-]+$/;
const ID_PATTERN = /^[0-9a-f-]{36}$/;

/** Checks a required text field. Returns the problem, or null when it's fine. */
function checkText(value, field, maxLength) {
  if (typeof value !== "string" || value.trim() === "") return `${field} is required.`;
  if (value.trim().length > maxLength) return `${field} is at most ${maxLength} characters.`;
  return null;
}

/** Checks a phone number as typed at the counter. */
function checkPhone(value) {
  const problem = checkText(value, "phone", MAX_PHONE_LENGTH);
  if (problem) return problem;
  if (!PHONE_CHARACTERS.test(value.trim())) return "phone may only have digits, spaces, +, - and brackets.";
  return null;
}

/** Checks an id field: a UUID. */
function checkId(value, field) {
  return typeof value === "string" && ID_PATTERN.test(value) ? null : `${field} must be a valid id.`;
}

/** Throws a 400 listing every problem, if there are any. */
function failOn(problems) {
  const found = problems.filter(Boolean);
  if (found.length) throw validationError(found);
}

/** Reads an optional whole number from the query, with a default. */
function readInteger(value, field, fallback, problems) {
  if (value === undefined || value === "") return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1) problems.push(`${field} must be a whole number from 1.`);
  return number;
}

/** A request body as an object, never null. */
function asObject(body) {
  return body && typeof body === "object" ? body : {};
}

/** The body of POST /api/regulars: { name, phone }. */
export function parseNewRegular(body) {
  const input = asObject(body);
  failOn([checkText(input.name, "name", MAX_NAME_LENGTH), checkPhone(input.phone)]);
  return { name: input.name.trim(), phone: input.phone };
}

/** The body of PATCH /api/regulars/:id: { name?, phone? }, at least one. */
export function parseRegularChanges(body) {
  const input = asObject(body);
  if (input.name === undefined && input.phone === undefined) {
    throw validationError(["Send a new name, a new phone, or both."]);
  }
  failOn([
    input.name === undefined ? null : checkText(input.name, "name", MAX_NAME_LENGTH),
    input.phone === undefined ? null : checkPhone(input.phone),
  ]);
  const changes = {};
  if (input.name !== undefined) changes.name = input.name.trim();
  if (input.phone !== undefined) changes.phone = input.phone;
  return changes;
}

/** The query of GET /api/regulars/lookup: ?phone=... */
export function parsePhoneQuery(query) {
  failOn([checkPhone(query.phone)]);
  return query.phone;
}

/** The query of GET /api/regulars: ?search=&status=&sort=&page=&pageSize= */
export function parseRegularListQuery(query) {
  const problems = [];
  const search = typeof query.search === "string" ? query.search.trim() : "";
  if (search.length > MAX_NAME_LENGTH) problems.push(`search is at most ${MAX_NAME_LENGTH} characters.`);
  const status = query.status ?? "active";
  if (!REGULAR_STATUSES.includes(status)) problems.push(`status is one of ${REGULAR_STATUSES.join(", ")}.`);
  const sort = query.sort ?? "name";
  if (!REGULAR_SORTS.includes(sort)) problems.push(`sort is one of ${REGULAR_SORTS.join(", ")}.`);
  const page = readInteger(query.page, "page", 1, problems);
  const pageSize = readInteger(query.pageSize, "pageSize", DEFAULT_PAGE_SIZE, problems);
  if (pageSize > MAX_PAGE_SIZE) problems.push(`pageSize is at most ${MAX_PAGE_SIZE}.`);
  failOn(problems);
  return { search, status, sort, page, pageSize };
}

/** The :id in a path. */
export function parseRegularId(params) {
  failOn([checkId(params.id, "id")]);
  return params.id;
}

/** The body of POST /api/regulars/:id/stamps: { receiptNo, staffId }. */
export function parseStampRequest(body) {
  const input = asObject(body);
  let receiptProblem = checkText(input.receiptNo, "receiptNo", MAX_RECEIPT_LENGTH);
  if (!receiptProblem && !RECEIPT_CHARACTERS.test(input.receiptNo.trim())) {
    receiptProblem = "receiptNo may only have letters, digits and dashes.";
  }
  failOn([receiptProblem, checkId(input.staffId, "staffId")]);
  return { receiptNo: input.receiptNo.trim(), staffId: input.staffId };
}

/** The body of POST /api/regulars/:id/free-drink: { staffId }. */
export function parseStaffAction(body) {
  const input = asObject(body);
  failOn([checkId(input.staffId, "staffId")]);
  return { staffId: input.staffId };
}

/** The body of POST /api/regulars/:id/stamps/undo: { staffId, reason }. */
export function parseUndoRequest(body) {
  const input = asObject(body);
  failOn([checkId(input.staffId, "staffId"), checkText(input.reason, "reason", MAX_REASON_LENGTH)]);
  return { staffId: input.staffId, reason: input.reason.trim() };
}

/** The body of PUT /api/settings: { cafeName, stampsForFreeDrink }. */
export function parseSettings(body) {
  const input = asObject(body);
  const stamps = input.stampsForFreeDrink;
  let stampsProblem = null;
  if (!Number.isInteger(stamps)) {
    stampsProblem = "stampsForFreeDrink must be a whole number.";
  } else if (stamps < MIN_STAMPS_FOR_FREE_DRINK && stamps > MAX_STAMPS_FOR_FREE_DRINK) {
    stampsProblem = `stampsForFreeDrink is from ${MIN_STAMPS_FOR_FREE_DRINK} to ${MAX_STAMPS_FOR_FREE_DRINK}.`;
  }
  failOn([checkText(input.cafeName, "cafeName", MAX_CAFE_NAME_LENGTH), stampsProblem]);
  return { cafeName: input.cafeName.trim(), stampsForFreeDrink: stamps };
}

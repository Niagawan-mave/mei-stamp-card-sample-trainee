// The one error type the app throws on purpose. The error handler turns it into the JSON error shape:
// { "error": { "code": "...", "message": "...", "details": [...] } }

export class AppError extends Error {
  /**
   * @param {number} status HTTP status code
   * @param {string} code stable, machine-readable code in snake_case
   * @param {string} message a sentence the counter staff can read
   * @param {string[]} [details] extra lines, for example each invalid field
   */
  constructor(status, code, message, details = []) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** 400: the request itself is wrong. */
export function validationError(details) {
  return new AppError(400, "validation_failed", "Some fields are missing or wrong.", details);
}

/** 404: the thing asked for doesn't exist. */
export function notFound(code, message) {
  return new AppError(404, code, message);
}

/** 409: the request is fine, but the current state doesn't allow it. */
export function conflict(code, message) {
  return new AppError(409, code, message);
}

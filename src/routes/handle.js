// Shared by the routers: run an async handler and send any error to the error handler.

/** Wraps an async handler so a rejected promise always reaches the error handler. */
export const handle = (fn) => (request, response, next) => fn(request, response).catch(next);

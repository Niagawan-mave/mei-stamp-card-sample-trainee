// Builds the Express app: the JSON API under /api, the pages from public/, and one error handler.
// Dependencies come in as arguments, so tests can build an app with their own clock and repositories.

import express from "express";
import { fileURLToPath } from "node:url";
import { AppError } from "./errors.js";
import { createCafeRouter } from "./routes/cafe.js";
import { createRegularsRouter } from "./routes/regulars.js";
import { createCardService } from "./services/card-service.js";
import { createDashboardService } from "./services/dashboard-service.js";
import { createRegularService } from "./services/regular-service.js";
import { createSettingsService } from "./services/settings-service.js";
import { createStaffService } from "./services/staff-service.js";

const PUBLIC_DIR = fileURLToPath(new URL("../public", import.meta.url));

/** Sends any error in the one JSON error shape. */
function errorHandler(error, request, response, next) {
  if (response.headersSent) return next(error);
  if (error instanceof AppError) {
    return response.status(error.status).json({
      error: { code: error.code, message: error.message, details: error.details },
    });
  }
  if (error.type === "entity.parse.failed") {
    return response.status(400).json({
      error: { code: "invalid_json", message: "The request body isn't valid JSON.", details: [] },
    });
  }
  console.error(error);
  return response.status(500).json({
    error: { code: "internal_error", message: "Something went wrong. Try again.", details: [] },
  });
}

/** Builds every service from the repositories and the clock. */
export function createServices({ repositories, clock }) {
  const regularService = createRegularService({ repositories, clock });
  const staffService = createStaffService(repositories);
  return {
    regularService,
    staffService,
    cardService: createCardService({ repositories, clock, regularService, staffService }),
    settingsService: createSettingsService(repositories),
    dashboardService: createDashboardService({ repositories, clock }),
  };
}

/**
 * @param {{ repositories: ReturnType<typeof import("./repositories/index.js").createMemoryRepositories>,
 *           clock: ReturnType<typeof import("./clock.js").createClock> }} dependencies
 */
export function createApp({ repositories, clock }) {
  const app = express();
  const services = createServices({ repositories, clock });

  app.disable("x-powered-by");
  app.use(express.json({ limit: "10kb" }));

  app.get("/api/health", (request, response) => response.json({ status: "ok" }));
  app.use("/api/regulars", createRegularsRouter(services));
  app.use("/api", createCafeRouter(services));
  app.use("/api", (request, response) => {
    response
      .status(404)
      .json({ error: { code: "route_not_found", message: "No such API route.", details: [] } });
  });

  app.use(express.static(PUBLIC_DIR));
  app.use(errorHandler);
  return app;
}

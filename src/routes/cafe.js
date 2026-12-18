// HTTP routes for the café as a whole: staff, settings and the Today dashboard.

import { Router } from "express";
import { parseSettings } from "../validation.js";
import { handle } from "./handle.js";

/**
 * @param {{ staffService: ReturnType<typeof import("../services/staff-service.js").createStaffService>,
 *           settingsService: ReturnType<typeof import("../services/settings-service.js").createSettingsService>,
 *           dashboardService: ReturnType<typeof import("../services/dashboard-service.js").createDashboardService> }} services
 */
export function createCafeRouter({ staffService, settingsService, dashboardService }) {
  const router = Router();

  router.get(
    "/staff",
    handle(async (request, response) => {
      response.json({ staff: await staffService.listActiveStaff() });
    }),
  );

  router.get(
    "/settings",
    handle(async (request, response) => {
      response.json({ settings: await settingsService.getSettings() });
    }),
  );

  router.put(
    "/settings",
    handle(async (request, response) => {
      response.json({ settings: await settingsService.updateSettings(parseSettings(request.body)) });
    }),
  );

  router.get(
    "/dashboard/today",
    handle(async (request, response) => {
      response.json({ today: await dashboardService.today() });
    }),
  );

  return router;
}

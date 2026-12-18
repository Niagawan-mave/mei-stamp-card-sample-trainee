// HTTP routes for regulars and their cards: read the request, validate it, call one service function, send JSON.
// No business rules here.

import { Router } from "express";
import {
  parseNewRegular,
  parsePhoneQuery,
  parseRegularChanges,
  parseRegularId,
  parseRegularListQuery,
  parseStaffAction,
  parseStampRequest,
  parseUndoRequest,
} from "../validation.js";
import { handle } from "./handle.js";

/**
 * @param {{ regularService: ReturnType<typeof import("../services/regular-service.js").createRegularService>,
 *           cardService: ReturnType<typeof import("../services/card-service.js").createCardService> }} services
 */
export function createRegularsRouter({ regularService, cardService }) {
  const router = Router();
  const id = (request) => parseRegularId(request.params);

  router.get(
    "/",
    handle(async (request, response) => {
      response.json(await regularService.listRegulars(parseRegularListQuery(request.query)));
    }),
  );

  router.get(
    "/lookup",
    handle(async (request, response) => {
      response.json({ regular: await regularService.lookupByPhone(parsePhoneQuery(request.query)) });
    }),
  );

  router.post(
    "/",
    handle(async (request, response) => {
      response.status(201).json({ regular: await regularService.addRegular(parseNewRegular(request.body)) });
    }),
  );

  router.get(
    "/:id",
    handle(async (request, response) => {
      response.json({ regular: await regularService.getById(id(request)) });
    }),
  );

  router.patch(
    "/:id",
    handle(async (request, response) => {
      const changes = parseRegularChanges(request.body);
      response.json({ regular: await regularService.updateRegular(id(request), changes) });
    }),
  );

  router.post(
    "/:id/deactivate",
    handle(async (request, response) => {
      response.json({ regular: await regularService.deactivate(id(request)) });
    }),
  );

  router.post(
    "/:id/reactivate",
    handle(async (request, response) => {
      response.json({ regular: await regularService.reactivate(id(request)) });
    }),
  );

  router.post(
    "/:id/stamps",
    handle(async (request, response) => {
      const stamp = parseStampRequest(request.body);
      response.json({ regular: await cardService.addStamp(id(request), stamp) });
    }),
  );

  router.post(
    "/:id/stamps/undo",
    handle(async (request, response) => {
      const undo = parseUndoRequest(request.body);
      response.json({ regular: await cardService.undoLastStamp(id(request), undo) });
    }),
  );

  router.post(
    "/:id/free-drink",
    handle(async (request, response) => {
      const action = parseStaffAction(request.body);
      response.json({ regular: await cardService.giveFreeDrink(id(request), action) });
    }),
  );

  return router;
}

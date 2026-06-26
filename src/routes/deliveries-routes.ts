import { DeliveriesStatusController } from "@/controllers/deliveries-status.controller";
import { DeliveriesController } from "@/controllers/deliveries.controller";
import { ensureAuthenticated } from "@/middlewares/ensure-authenticated";
import { verifyUserAuthorization } from "@/middlewares/verifyUserAuthorization";
import { Router } from "express";

const deliveriesRoutes = Router();
const deliveryController = new DeliveriesController();
const deliveriesStatusController = new DeliveriesStatusController();

deliveriesRoutes.use(ensureAuthenticated, verifyUserAuthorization(["sale"]));
deliveriesRoutes.post("/", deliveryController.create);
deliveriesRoutes.get("/", deliveryController.index);
deliveriesRoutes.patch("/:id/status", deliveriesStatusController.update)

export { deliveriesRoutes };

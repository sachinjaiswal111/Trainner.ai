import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import { listDeliveryModes } from "../services/delivery-modes.service";

export const deliveryModesController = asyncHandler(async (_req, res) => {
  new ApiSuccessResponse("Delivery modes", await listDeliveryModes()).send(res);
});

import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { SaveTeachingStreamsDto } from "@trainerr/types";
import { saveTeachingStreams } from "../services/teaching-streams.save.service";

export const teachingStreamsSaveController = asyncHandler(async (req, res) => {
  const data = await saveTeachingStreams(req.userSession!.userId, req.body as SaveTeachingStreamsDto);
  new ApiSuccessResponse("Streams saved", data).send(res);
});

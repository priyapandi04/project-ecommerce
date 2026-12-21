import { isDatabaseConnected } from "../config/database.js";
import ApiError from "../utils/ApiError.js";

export default function requireDatabase(req, res, next) {
  if (!isDatabaseConnected()) {
    return next(
      new ApiError(503, "The database is not connected. Configure MONGODB_URI and try again."),
    );
  }

  next();
}

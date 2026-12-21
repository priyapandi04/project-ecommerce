import mongoose from "mongoose";
import ApiError from "../utils/ApiError.js";

export default function validateObjectId(parameterName) {
  return (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params[parameterName])) {
      return next(new ApiError(400, `A valid ${parameterName} is required.`));
    }

    next();
  };
}

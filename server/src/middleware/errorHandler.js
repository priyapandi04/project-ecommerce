import mongoose from "mongoose";
import ApiError from "../utils/ApiError.js";

export function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(error, req, res, next) {
  let statusCode = error.statusCode || error.status || 500;
  let message = error.message || "An unexpected error occurred.";
  let details = error.details;

  if (error.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Request body contains invalid JSON.";
  } else if (error instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = "The submitted data is invalid.";
    details = Object.fromEntries(
      Object.entries(error.errors).map(([field, issue]) => [field, issue.message]),
    );
  } else if (error instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid value for ${error.path}.`;
  } else if (error.code === 11000) {
    statusCode = 409;
    message = "A record with that value already exists.";
    details = error.keyValue;
  }

  if (statusCode >= 500) {
    console.error("API error:", error);
    if (process.env.NODE_ENV === "production") {
      message = "An unexpected server error occurred.";
      details = undefined;
    }
  }

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      ...(details ? { details } : {}),
    },
  });
}

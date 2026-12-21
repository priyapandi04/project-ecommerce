import ApiError from "./ApiError.js";

export function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      return next(
        new ApiError(400, "Invalid query parameters.", result.error.flatten()),
      );
    }

    req.validatedQuery = result.data;
    next();
  };
}

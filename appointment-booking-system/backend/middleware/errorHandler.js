const { HttpError } = require("../database/db");

function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
    code: "NOT_FOUND"
  });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Malformed JSON payload from express.json()
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({
      error: "Malformed JSON in request body.",
      code: "INVALID_JSON"
    });
  }

  if (err instanceof HttpError) {
    const payload = {
      error: err.message,
      code: err.code
    };
    if (err.details) {
      payload.fields = err.details;
    }
    return res.status(err.statusCode).json(payload);
  }

  console.error("[Server Error]", err);
  return res.status(500).json({
    error: "An unexpected server error occurred. Please try again.",
    code: "INTERNAL_ERROR"
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};

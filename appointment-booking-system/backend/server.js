const path = require("node:path");
const express = require("express");
const cors = require("cors");
const { createDatabase, HttpError } = require("./database/db");
const { createApiRouter } = require("./routes/bookings");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

function createApp(options = {}) {
  const dbPath =
    options.dbPath ||
    process.env.DB_PATH ||
    path.join(__dirname, "database", "bookings.db");

  const db = createDatabase(dbPath);
  const app = express();

  const allowedOriginsEnv = process.env.ALLOWED_ORIGINS || "";
  const allowedOrigins = allowedOriginsEnv
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors(
      allowedOrigins.length > 0
        ? {
            origin(origin, callback) {
              if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
                callback(null, true);
              } else {
                callback(new HttpError(403, "Origin not allowed by CORS.", "CORS_FORBIDDEN"));
              }
            }
          }
        : undefined
    )
  );

  app.use(express.json({ limit: "64kb" }));

  // Basic security headers
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  // REST API routes
  app.use("/api", createApiRouter(db));

  // Unknown API routes return clean JSON 404
  app.use("/api", notFoundHandler);

  // Serve frontend static files
  const frontendDir = path.join(__dirname, "..", "frontend");
  app.use(express.static(frontendDir));

  // Serve index.html for root navigation
  app.get("/", (req, res) => {
    res.sendFile(path.join(frontendDir, "index.html"));
  });

  app.get("/favicon.ico", (req, res) => {
    res.status(204).end();
  });

  // Global error handler
  app.use(errorHandler);

  return { app, db };
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  const { app, db } = createApp();

  const server = app.listen(port, () => {
    console.log(`Appointment Booking System running at http://localhost:${port}`);
    console.log(`SQLite database: ${db.path}`);
  });

  function shutdown() {
    console.log("\nShutting down server...");
    server.close(() => {
      db.close();
      process.exit(0);
    });
  }

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

module.exports = { createApp };

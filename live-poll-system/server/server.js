const path = require("node:path");
const express = require("express");
const { createPollStore } = require("./services/pollStore");
const { createSseBroker } = require("./services/sseBroker");
const { createPollRouter } = require("./routes/pollRoutes");

function createApp(options = {}) {
  const pollStore = createPollStore(options.pollDefinition);
  const sseBroker = createSseBroker({
    heartbeatMs: options.heartbeatMs || Number(process.env.HEARTBEAT_MS) || 25000
  });

  const app = express();
  app.use(express.json({ limit: "32kb" }));

  // Basic security headers
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  // Mount API + SSE routes
  app.use(createPollRouter(pollStore, sseBroker));

  // Unknown /api routes return clean JSON 404
  app.use("/api", (req, res) => {
    res.status(404).json({
      error: `Route not found: ${req.method} ${req.originalUrl}`,
      code: "NOT_FOUND"
    });
  });

  // Serve static frontend
  const publicDir = path.join(__dirname, "..", "public");
  app.use(express.static(publicDir));

  app.get("/", (req, res) => {
    res.sendFile(path.join(publicDir, "index.html"));
  });

  app.get("/favicon.ico", (req, res) => {
    res.status(204).end();
  });

  // Centralized error handler
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err && err.type === "entity.parse.failed") {
      return res.status(400).json({
        error: "Malformed JSON in request body.",
        code: "INVALID_JSON"
      });
    }
    console.error("[Live Poll Server Error]", err);
    return res.status(500).json({
      error: "Unexpected server error. Please try again.",
      code: "INTERNAL_ERROR"
    });
  });

  return { app, pollStore, sseBroker };
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3001;
  const { app, sseBroker } = createApp();

  const server = app.listen(port, () => {
    console.log(`Live Poll System running at http://localhost:${port}`);
    console.log(`SSE stream available at http://localhost:${port}/events`);
    console.log("Note: Poll results are stored in memory and reset on restart.");
  });

  function shutdown() {
    console.log("\nShutting down Live Poll server...");
    sseBroker.closeAll();
    server.close(() => process.exit(0));
  }

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

module.exports = { createApp };

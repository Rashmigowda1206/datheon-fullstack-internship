const express = require("express");
const { PollError } = require("../services/pollStore");

const VOTER_COOKIE_NAME = "poll_voter_id";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

function parseCookies(cookieHeader) {
  const result = {};
  if (!cookieHeader || typeof cookieHeader !== "string") return result;

  for (const part of cookieHeader.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex === -1) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function setVoterCookie(req, res, voterId) {
  const isSecureEnv = process.env.COOKIE_SECURE === "true";
  const isHttpsReq = req.secure || req.headers["x-forwarded-proto"] === "https";
  const parts = [
    `${VOTER_COOKIE_NAME}=${encodeURIComponent(voterId)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${COOKIE_MAX_AGE_SECONDS}`
  ];
  if (isSecureEnv || isHttpsReq) {
    parts.push("Secure");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}

function resolveVoterId(req, res, pollStore) {
  const cookies = parseCookies(req.headers.cookie);
  const existing = cookies[VOTER_COOKIE_NAME];
  if (pollStore.isValidVoterId(existing)) {
    return { voterId: existing, isNew: false };
  }
  const freshId = pollStore.generateVoterId();
  setVoterCookie(req, res, freshId);
  return { voterId: freshId, isNew: true };
}

function createPollRouter(pollStore, sseBroker) {
  const router = express.Router();

  // Health & live SSE connection count
  router.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      storage: "in-memory",
      connectedClients: sseBroker.getClientCount(),
      timestamp: new Date().toISOString()
    });
  });

  // GET /api/poll — fetch latest poll state and ensure voter cookie exists
  router.get("/api/poll", (req, res) => {
    const { voterId } = resolveVoterId(req, res, pollStore);
    const { hasVoted, votedOptionId } = pollStore.getVoterStatus(voterId);
    res.json({
      poll: pollStore.getSnapshot(),
      hasVoted,
      votedOptionId,
      connectedClients: sseBroker.getClientCount()
    });
  });

  // POST /api/vote — validate option & server-side browser cookie, then broadcast via SSE
  router.post("/api/vote", (req, res, next) => {
    try {
      const { voterId } = resolveVoterId(req, res, pollStore);
      const optionId =
        req.body && typeof req.body.optionId === "string"
          ? req.body.optionId.trim()
          : "";

      if (!optionId) {
        throw new PollError(
          400,
          "Please select an option before submitting your vote.",
          "MISSING_OPTION"
        );
      }

      const result = pollStore.recordVote(voterId, optionId);

      // Broadcast real-time update to every connected SSE client immediately.
      sseBroker.broadcastPollUpdate(result.snapshot, {
        eventType: "vote",
        optionId: result.votedOptionId
      });

      res.status(201).json({
        message: "Your vote has been recorded!",
        poll: result.snapshot,
        hasVoted: result.hasVoted,
        votedOptionId: result.votedOptionId,
        connectedClients: sseBroker.getClientCount()
      });
    } catch (err) {
      if (err instanceof PollError) {
        return res.status(err.statusCode).json({
          error: err.message,
          code: err.code,
          poll: pollStore.getSnapshot(),
          ...pollStore.getVoterStatus(
            parseCookies(req.headers.cookie)[VOTER_COOKIE_NAME]
          )
        });
      }
      return next(err);
    }
  });

  // GET /events — Server-Sent Events stream
  router.get("/events", (req, res) => {
    sseBroker.attachClient(req, res, pollStore.getSnapshot());
  });

  return router;
}

module.exports = {
  VOTER_COOKIE_NAME,
  parseCookies,
  createPollRouter
};

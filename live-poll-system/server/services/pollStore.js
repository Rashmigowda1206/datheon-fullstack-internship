/**
 * In-memory poll store per the DATHEON Week 3 internship specification.
 * IMPORTANT: Poll tallies and voter-cookie records live in process memory
 * and reset whenever the server restarts.
 */

const crypto = require("node:crypto");

const INITIAL_POLL = {
  id: "emerging-tech-2026",
  question: "Which emerging technology will drive the biggest impact over the next 3 years?",
  subtitle: "Cast one anonymous vote from your browser and watch every connected screen update instantaneously via Server-Sent Events (SSE).",
  options: [
    {
      id: "agentic-ai",
      label: "Agentic AI & Autonomous Workflows",
      description: "Multi-step reasoning agents that plan, call tools, and automate real software tasks."
    },
    {
      id: "fullstack-edge",
      label: "Full-Stack Cloud & Edge Platforms",
      description: "Low-latency serverless architectures unifying APIs, storage, and UI delivery."
    },
    {
      id: "spatial-arvr",
      label: "Spatial Computing (AR/VR / XR)",
      description: "Immersive 3D workspaces, industrial simulation, and mixed-reality interfaces."
    },
    {
      id: "realtime-data",
      label: "Real-Time Data & Streaming Analytics",
      description: "Event-driven pipelines delivering live telemetry, forecasting, and anomaly alerts."
    }
  ]
};

class PollError extends Error {
  constructor(statusCode, message, code = "ERROR") {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

function createPollStore(definition = INITIAL_POLL) {
  const createdAt = new Date().toISOString();
  const options = definition.options.map((opt) => ({ ...opt }));
  const optionIds = new Set(options.map((opt) => opt.id));
  const counts = new Map(options.map((opt) => [opt.id, 0]));
  // Maps server-issued random browser voter ID -> chosen optionId
  const voters = new Map();
  let version = 1;
  let lastUpdatedAt = createdAt;

  function generateVoterId() {
    return crypto.randomUUID();
  }

  function isValidVoterId(voterId) {
    return (
      typeof voterId === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        voterId
      )
    );
  }

  function getSnapshot() {
    let totalVotes = 0;
    let maxVotes = 0;

    for (const count of counts.values()) {
      totalVotes += count;
      if (count > maxVotes) maxVotes = count;
    }

    const enrichedOptions = options.map((opt) => {
      const votes = counts.get(opt.id) || 0;
      const percentage =
        totalVotes > 0 ? Math.round((votes / totalVotes) * 1000) / 10 : 0;
      const isLeading = maxVotes > 0 && votes === maxVotes;
      return {
        id: opt.id,
        label: opt.label,
        description: opt.description,
        votes,
        percentage,
        isLeading
      };
    });

    const leadingCount = enrichedOptions.filter((o) => o.isLeading).length;

    return {
      id: definition.id,
      question: definition.question,
      subtitle: definition.subtitle,
      options: enrichedOptions,
      totalVotes,
      hasTie: maxVotes > 0 && leadingCount > 1,
      leadingOptionIds: enrichedOptions
        .filter((o) => o.isLeading)
        .map((o) => o.id),
      version,
      storage: "in-memory",
      startedAt: createdAt,
      updatedAt: lastUpdatedAt
    };
  }

  function getVoterStatus(voterId) {
    if (!voterId || !voters.has(voterId)) {
      return { hasVoted: false, votedOptionId: null };
    }
    return { hasVoted: true, votedOptionId: voters.get(voterId) };
  }

  /**
   * Records a vote synchronously (atomic in Node's single-threaded event loop).
   * Prevents duplicate votes from the same browser identifier and rejects invalid options.
   */
  function recordVote(voterId, optionId) {
    if (typeof optionId !== "string" || !optionIds.has(optionId)) {
      throw new PollError(
        400,
        "Please select a valid poll option before submitting your vote.",
        "INVALID_OPTION"
      );
    }

    if (voters.has(voterId)) {
      const previous = voters.get(voterId);
      const prevLabel =
        options.find((o) => o.id === previous)?.label || previous;
      throw new PollError(
        409,
        `This browser has already voted for "${prevLabel}". Only one vote per browser is allowed.`,
        "ALREADY_VOTED"
      );
    }

    voters.set(voterId, optionId);
    counts.set(optionId, (counts.get(optionId) || 0) + 1);
    version += 1;
    lastUpdatedAt = new Date().toISOString();

    return {
      snapshot: getSnapshot(),
      votedOptionId: optionId,
      hasVoted: true
    };
  }

  return {
    generateVoterId,
    isValidVoterId,
    getSnapshot,
    getVoterStatus,
    recordVote
  };
}

module.exports = {
  INITIAL_POLL,
  PollError,
  createPollStore
};

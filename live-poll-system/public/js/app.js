/**
 * PulsePoll — Real-Time SSE Polling Client
 * Connects to:
 * - GET  /api/poll
 * - POST /api/vote
 * - GET  /events (Server-Sent Events via EventSource)
 */

const state = {
  poll: null,
  hasVoted: false,
  votedOptionId: null,
  selectedOptionId: null,
  eventSource: null,
  reconnectAttempts: 0,
  wasDisconnected: false
};

function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function nowTimeLabel() {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

function addActivity(message) {
  const log = document.getElementById("activity-log");
  if (!log) return;
  const empty = log.querySelector(".activity-empty");
  if (empty) empty.remove();

  const item = document.createElement("li");
  item.innerHTML = `<span>${escapeHTML(message)}</span><span>${nowTimeLabel()}</span>`;
  log.prepend(item);

  while (log.children.length > 6) {
    log.lastElementChild.remove();
  }
}

/* ---------- Connection Status Badge ---------- */
function setConnectionStatus(status) {
  const badge = document.getElementById("conn-badge");
  const text = document.getElementById("conn-text");
  if (!badge || !text) return;

  badge.classList.remove("connected", "connecting", "lost");
  if (status === "connected") {
    badge.classList.add("connected");
    text.textContent = "Connected";
  } else if (status === "reconnecting") {
    badge.classList.add("connecting");
    text.textContent = "Reconnecting...";
  } else {
    badge.classList.add("lost");
    text.textContent = "Connection lost";
  }
}

function updateViewerCount(count) {
  const el = document.getElementById("viewer-count");
  if (el && Number.isFinite(count)) {
    el.textContent = String(count);
  }
}

/* ---------- Render Poll Question, Voting Options & Results ---------- */
function renderPollHeader(poll) {
  document.getElementById("poll-question").textContent = poll.question;
  document.getElementById("poll-subtitle").textContent = poll.subtitle;
  document.getElementById("total-votes").textContent = String(poll.totalVotes);
  document.getElementById("stream-version").textContent = `v${poll.version}`;
  document.getElementById("last-sync-time").textContent = `Synced ${nowTimeLabel()}`;
}

function renderVoteOptions(poll) {
  const container = document.getElementById("vote-options");
  const submitBtn = document.getElementById("submit-vote-btn");
  const votedBanner = document.getElementById("voted-banner");
  const votedBannerText = document.getElementById("voted-banner-text");
  const statusVal = document.getElementById("vote-status-label");

  container.innerHTML = poll.options
    .map((opt) => {
      const isChosen = state.hasVoted && state.votedOptionId === opt.id;
      const isSelected = !state.hasVoted && state.selectedOptionId === opt.id;
      const classes = ["option-label"];
      if (isSelected) classes.push("selected");
      if (state.hasVoted) classes.push("disabled");
      if (isChosen) classes.push("chosen");

      return `
        <label class="${classes.join(" ")}" data-opt-id="${escapeHTML(opt.id)}">
          <input
            type="radio"
            name="pollOption"
            value="${escapeHTML(opt.id)}"
            ${isChosen || isSelected ? "checked" : ""}
            ${state.hasVoted ? "disabled" : ""}
          />
          <span class="option-copy">
            <strong>${escapeHTML(opt.label)}</strong>
            <p>${escapeHTML(opt.description)}</p>
          </span>
        </label>
      `;
    })
    .join("");

  if (!state.hasVoted) {
    container.querySelectorAll('input[type="radio"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        state.selectedOptionId = radio.value;
        hideFeedback();
        container.querySelectorAll(".option-label").forEach((lbl) => {
          lbl.classList.toggle(
            "selected",
            lbl.getAttribute("data-opt-id") === state.selectedOptionId
          );
        });
        submitBtn.disabled = false;
      });
    });
    submitBtn.hidden = false;
    submitBtn.disabled = !state.selectedOptionId;
    votedBanner.hidden = true;
    statusVal.textContent = "Ready";
  } else {
    const chosenOpt = poll.options.find((o) => o.id === state.votedOptionId);
    submitBtn.hidden = true;
    votedBanner.hidden = false;
    votedBannerText.textContent = chosenOpt
      ? `Your vote for "${chosenOpt.label}" is recorded and synced live across connected browsers.`
      : "Your vote has been recorded. One vote per browser is enforced on the server.";
    statusVal.textContent = "Voted";
  }
}

function renderResults(poll, flashOptionId = null) {
  const list = document.getElementById("results-list");
  const leadSummary = document.getElementById("lead-summary");

  // Update lead indicator header
  if (poll.totalVotes === 0) {
    leadSummary.textContent = "Waiting for first vote";
    leadSummary.classList.remove("active");
  } else if (poll.hasTie) {
    leadSummary.textContent = "Tie for the lead";
    leadSummary.classList.add("active");
  } else {
    const winner = poll.options.find((o) => o.isLeading);
    leadSummary.textContent = winner ? `Leading: ${winner.percentage}%` : "Live results";
    leadSummary.classList.add("active");
  }

  // First render builds DOM nodes; subsequent renders smoothly animate bar widths.
  const existingRows = list.querySelectorAll(".result-row");
  if (existingRows.length !== poll.options.length) {
    list.innerHTML = poll.options
      .map(
        (opt) => `
        <article class="result-row" data-result-id="${escapeHTML(opt.id)}">
          <div class="result-top">
            <div class="result-name">
              <span class="result-label-text">${escapeHTML(opt.label)}</span>
              <span class="lead-badge" hidden></span>
            </div>
            <div class="result-nums">
              <strong class="result-pct">0%</strong>
              <span class="result-count">(0 votes)</span>
            </div>
          </div>
          <div class="bar-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="${escapeHTML(opt.label)} percentage">
            <div class="bar-fill"></div>
          </div>
        </article>
      `
      )
      .join("");
  }

  poll.options.forEach((opt) => {
    const row = list.querySelector(`[data-result-id="${opt.id}"]`);
    if (!row) return;

    const pctEl = row.querySelector(".result-pct");
    const countEl = row.querySelector(".result-count");
    const badgeEl = row.querySelector(".lead-badge");
    const fillEl = row.querySelector(".bar-fill");
    const trackEl = row.querySelector(".bar-track");

    pctEl.textContent = `${opt.percentage.toFixed(1)}%`;
    countEl.textContent = `(${opt.votes} ${opt.votes === 1 ? "vote" : "votes"})`;

    row.classList.toggle("leading", opt.isLeading);
    if (opt.isLeading) {
      badgeEl.hidden = false;
      badgeEl.textContent = poll.hasTie ? "Tied" : "Leading";
    } else {
      badgeEl.hidden = true;
    }

    trackEl.setAttribute("aria-valuenow", String(opt.percentage));
    requestAnimationFrame(() => {
      fillEl.style.width = `${opt.percentage}%`;
    });

    if (flashOptionId && opt.id === flashOptionId) {
      row.classList.remove("flash");
      void row.offsetWidth;
      row.classList.add("flash");
    }
  });
}

function applyPollSnapshot(poll, { flashOptionId = null, updateVoteUI = true } = {}) {
  if (!poll) return;
  // Ignore stale snapshots older than what we already rendered.
  if (state.poll && poll.version < state.poll.version) {
    return;
  }
  state.poll = poll;
  renderPollHeader(poll);
  if (updateVoteUI) {
    renderVoteOptions(poll);
  }
  renderResults(poll, flashOptionId);
}

/* ---------- Feedback Helpers ---------- */
function showFeedback(message) {
  const el = document.getElementById("vote-feedback");
  el.textContent = message;
  el.hidden = false;
}

function hideFeedback() {
  const el = document.getElementById("vote-feedback");
  el.hidden = true;
  el.textContent = "";
}

/* ---------- API Sync & Voting ---------- */
async function syncPollState() {
  const res = await fetch("/api/poll", { credentials: "same-origin" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();

  state.hasVoted = Boolean(data.hasVoted);
  state.votedOptionId = data.votedOptionId || null;
  if (typeof data.connectedClients === "number") {
    updateViewerCount(data.connectedClients);
  }
  applyPollSnapshot(data.poll, { updateVoteUI: true });
}

async function handleVoteSubmit(event) {
  event.preventDefault();
  if (state.hasVoted) return;

  if (!state.selectedOptionId) {
    showFeedback("Please select one option before submitting your vote.");
    return;
  }

  const submitBtn = document.getElementById("submit-vote-btn");
  const submitText = document.getElementById("submit-vote-text");
  submitBtn.disabled = true;
  submitText.textContent = "Submitting…";
  hideFeedback();

  try {
    const res = await fetch("/api/vote", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ optionId: state.selectedOptionId })
    });
    const data = await res.json();

    if (res.ok && res.status === 201) {
      state.hasVoted = true;
      state.votedOptionId = data.votedOptionId;
      applyPollSnapshot(data.poll, {
        flashOptionId: data.votedOptionId,
        updateVoteUI: true
      });
      if (typeof data.connectedClients === "number") {
        updateViewerCount(data.connectedClients);
      }
      addActivity("You submitted a vote (broadcast live)");
    } else if (res.status === 409) {
      state.hasVoted = true;
      state.votedOptionId = data.votedOptionId || state.votedOptionId;
      applyPollSnapshot(data.poll, { updateVoteUI: true });
      showFeedback(data.error || "This browser has already voted.");
    } else {
      showFeedback(data.error || "Unable to record your vote.");
      submitBtn.disabled = false;
    }
  } catch {
    showFeedback("Network error while submitting vote. Please try again.");
    submitBtn.disabled = false;
  } finally {
    submitText.textContent = "Submit Vote";
  }
}

/* ---------- Server-Sent Events (EventSource) ---------- */
function connectSSE() {
  if (!("EventSource" in window)) {
    setConnectionStatus("lost");
    addActivity("Browser does not support Server-Sent Events.");
    return;
  }

  if (state.eventSource) {
    state.eventSource.close();
  }

  setConnectionStatus("reconnecting");
  const es = new EventSource("/events");
  state.eventSource = es;

  es.addEventListener("open", async () => {
    const recovering = state.wasDisconnected;
    state.reconnectAttempts = 0;
    state.wasDisconnected = false;
    setConnectionStatus("connected");

    if (recovering) {
      addActivity("Reconnected — syncing latest poll results");
      try {
        await syncPollState();
      } catch {}
    } else {
      addActivity("Connected to live SSE stream");
    }
  });

  es.addEventListener("snapshot", (event) => {
    try {
      const payload = JSON.parse(event.data);
      if (typeof payload.connectedClients === "number") {
        updateViewerCount(payload.connectedClients);
      }
      applyPollSnapshot(payload.poll, { updateVoteUI: !state.poll });
    } catch {}
  });

  es.addEventListener("poll-update", (event) => {
    try {
      const payload = JSON.parse(event.data);
      if (typeof payload.connectedClients === "number") {
        updateViewerCount(payload.connectedClients);
      }
      const optLabel = payload.poll?.options?.find(
        (o) => o.id === payload.optionId
      )?.label;
      applyPollSnapshot(payload.poll, {
        flashOptionId: payload.optionId || null,
        updateVoteUI: false
      });
      if (optLabel) {
        addActivity(`New vote: ${optLabel} (v${payload.poll.version})`);
      }
    } catch {}
  });

  es.addEventListener("viewers", (event) => {
    try {
      const payload = JSON.parse(event.data);
      if (typeof payload.connectedClients === "number") {
        updateViewerCount(payload.connectedClients);
      }
    } catch {}
  });

  es.addEventListener("error", () => {
    state.wasDisconnected = true;
    state.reconnectAttempts += 1;

    if (!navigator.onLine || es.readyState === EventSource.CLOSED || state.reconnectAttempts >= 3) {
      setConnectionStatus("lost");
    } else {
      setConnectionStatus("reconnecting");
    }
  });
}

/* ---------- Init ---------- */
async function init() {
  document.getElementById("vote-form").addEventListener("submit", handleVoteSubmit);

  window.addEventListener("offline", () => {
    state.wasDisconnected = true;
    setConnectionStatus("lost");
    addActivity("Network offline");
  });

  window.addEventListener("online", () => {
    setConnectionStatus("reconnecting");
    addActivity("Network restored — reconnecting");
    connectSSE();
  });

  try {
    await syncPollState();
  } catch {
    setConnectionStatus("lost");
    showFeedback("Unable to load initial poll state. Make sure the server is running.");
  }

  connectSSE();
}

document.addEventListener("DOMContentLoaded", init);

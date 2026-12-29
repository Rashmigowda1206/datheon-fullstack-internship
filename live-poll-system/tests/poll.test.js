/**
 * Automated SSE, Voting, Cookie Protection & Concurrency Tests
 * Uses Node.js built-in test runner (`node --test tests/poll.test.js`).
 */

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../server/server");

function extractCookie(setCookieHeader) {
  if (!setCookieHeader) return "";
  return setCookieHeader.split(";")[0];
}

function createSseReader(url) {
  const controller = new AbortController();
  const events = [];
  let buffer = "";

  const ready = (async () => {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "text/event-stream" }
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type") || "", /text\/event-stream/);

    const reader = res.body.getReader();
    const decoder = new TextDecoder();

    (async () => {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split("\n\n");
          buffer = blocks.pop() || "";

          for (const block of blocks) {
            if (!block.trim() || block.startsWith(":")) continue;
            const lines = block.split("\n");
            let eventName = "message";
            let dataLine = "";
            for (const line of lines) {
              if (line.startsWith("event:")) eventName = line.slice(6).trim();
              if (line.startsWith("data:")) dataLine += line.slice(5).trim();
            }
            if (dataLine) {
              events.push({ event: eventName, data: JSON.parse(dataLine) });
            }
          }
        }
      } catch {}
    })();
  })();

  return {
    ready,
    events,
    close: () => controller.abort()
  };
}

async function waitForEvent(reader, predicate, timeoutMs = 4000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const match = reader.events.find(predicate);
    if (match) return match;
    await new Promise((r) => setTimeout(r, 30));
  }
  throw new Error(`Timed out waiting for SSE event. Seen: ${JSON.stringify(reader.events)}`);
}

describe("Live Poll SSE System", () => {
  let server;
  let sseBroker;
  let baseUrl;

  before(async () => {
    const created = createApp({ heartbeatMs: 60000 });
    sseBroker = created.sseBroker;
    await new Promise((resolve) => {
      server = created.app.listen(0, "127.0.0.1", () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    sseBroker.closeAll();
    await new Promise((resolve) => server.close(resolve));
  });

  it("GET /api/poll initializes poll state and sets HttpOnly voter cookie", async () => {
    const res = await fetch(`${baseUrl}/api/poll`);
    assert.equal(res.status, 200);
    const setCookie = res.headers.get("set-cookie") || "";
    assert.match(setCookie, /poll_voter_id=/);
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Lax/i);

    const body = await res.json();
    assert.equal(body.hasVoted, false);
    assert.equal(body.poll.totalVotes, 0);
    assert.equal(body.poll.options.length, 4);
  });

  it("rejects empty and invalid vote options with 400", async () => {
    const emptyRes = await fetch(`${baseUrl}/api/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    });
    assert.equal(emptyRes.status, 400);

    const invalidRes = await fetch(`${baseUrl}/api/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ optionId: "non-existent-option" })
    });
    assert.equal(invalidRes.status, 400);
  });

  it("broadcasts instant updates across 3 simultaneous SSE clients and prevents duplicate browser vote", async () => {
    const client1 = createSseReader(`${baseUrl}/events`);
    const client2 = createSseReader(`${baseUrl}/events`);
    const client3 = createSseReader(`${baseUrl}/events`);

    await Promise.all([client1.ready, client2.ready, client3.ready]);
    await waitForEvent(client1, (e) => e.event === "snapshot");
    await waitForEvent(client2, (e) => e.event === "snapshot");
    await waitForEvent(client3, (e) => e.event === "snapshot");

    // Get voter cookie for browser 1
    const pollRes1 = await fetch(`${baseUrl}/api/poll`);
    const cookie1 = extractCookie(pollRes1.headers.get("set-cookie"));

    // Vote from browser 1
    const vote1 = await fetch(`${baseUrl}/api/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie1 },
      body: JSON.stringify({ optionId: "agentic-ai" })
    });
    assert.equal(vote1.status, 201);

    // Every connected SSE client receives poll-update immediately
    await Promise.all([
      waitForEvent(client1, (e) => e.event === "poll-update" && e.data.poll.totalVotes === 1),
      waitForEvent(client2, (e) => e.event === "poll-update" && e.data.poll.totalVotes === 1),
      waitForEvent(client3, (e) => e.event === "poll-update" && e.data.poll.totalVotes === 1)
    ]);

    // Duplicate vote from same browser cookie is rejected with 409
    const dupVote = await fetch(`${baseUrl}/api/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie1 },
      body: JSON.stringify({ optionId: "spatial-arvr" })
    });
    assert.equal(dupVote.status, 409);

    // Disconnect client 3 and verify broker cleans up viewer count
    client3.close();
    await waitForEvent(client1, (e) => e.event === "viewers" && e.data.connectedClients === 2);

    // Simultaneous voting from 5 distinct browsers
    const cookies = await Promise.all(
      Array.from({ length: 5 }, async () => {
        const r = await fetch(`${baseUrl}/api/poll`);
        return extractCookie(r.headers.get("set-cookie"));
      })
    );
    const chosen = ["spatial-arvr", "fullstack-edge", "realtime-data", "agentic-ai", "spatial-arvr"];
    const results = await Promise.all(
      cookies.map((cookie, idx) =>
        fetch(`${baseUrl}/api/vote`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: cookie },
          body: JSON.stringify({ optionId: chosen[idx] })
        })
      )
    );
    assert.ok(results.every((r) => r.status === 201));

    await waitForEvent(client2, (e) => e.event === "poll-update" && e.data.poll.totalVotes === 6);

    // Reconnecting client receives synchronized latest snapshot (no lost updates)
    const reconnected = createSseReader(`${baseUrl}/events`);
    await reconnected.ready;
    const syncSnap = await waitForEvent(reconnected, (e) => e.event === "snapshot");
    assert.equal(syncSnap.data.poll.totalVotes, 6);

    client1.close();
    client2.close();
    reconnected.close();
  });
});

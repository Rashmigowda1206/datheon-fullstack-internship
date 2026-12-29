/**
 * Server-Sent Events (SSE) connection broker.
 * Tracks open client streams, broadcasts poll updates immediately,
 * sends periodic keep-alive heartbeats, and cleans up closed connections.
 */

function createSseBroker(options = {}) {
  const heartbeatMs = Number(options.heartbeatMs) || 25000;
  const retryMs = Number(options.retryMs) || 3000;
  const clients = new Set();
  let heartbeatTimer = null;

  function formatEvent(eventName, payload) {
    return `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  }

  function safeWrite(res, chunk) {
    try {
      if (res.writableEnded || res.destroyed) return false;
      res.write(chunk);
      return true;
    } catch {
      return false;
    }
  }

  function removeClient(client) {
    if (clients.delete(client)) {
      broadcastViewerCount();
    }
  }

  function broadcast(eventName, payload) {
    const chunk = formatEvent(eventName, payload);
    for (const client of Array.from(clients)) {
      const ok = safeWrite(client.res, chunk);
      if (!ok) {
        clients.delete(client);
      }
    }
  }

  function broadcastViewerCount() {
    broadcast("viewers", { connectedClients: clients.size });
  }

  function startHeartbeat() {
    if (heartbeatTimer) return;
    heartbeatTimer = setInterval(() => {
      for (const client of Array.from(clients)) {
        const ok = safeWrite(client.res, `: heartbeat ${Date.now()}\n\n`);
        if (!ok) {
          clients.delete(client);
        }
      }
    }, heartbeatMs);
    if (typeof heartbeatTimer.unref === "function") {
      heartbeatTimer.unref();
    }
  }

  function stopHeartbeat() {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
  }

  function attachClient(req, res, initialSnapshot) {
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    if (typeof res.flushHeaders === "function") {
      res.flushHeaders();
    }

    const client = { req, res, connectedAt: Date.now() };
    clients.add(client);
    startHeartbeat();

    // Instruct EventSource how quickly to reconnect if interrupted.
    safeWrite(res, `retry: ${retryMs}\n\n`);

    // Immediately sync the client with the latest snapshot so no updates are lost.
    safeWrite(
      res,
      formatEvent("snapshot", {
        poll: initialSnapshot,
        connectedClients: clients.size
      })
    );

    // Notify all other screens about the updated active viewer count.
    broadcastViewerCount();

    const cleanup = () => removeClient(client);
    req.on("close", cleanup);
    res.on("close", cleanup);
    res.on("error", cleanup);
  }

  function broadcastPollUpdate(snapshot, meta = {}) {
    broadcast("poll-update", {
      poll: snapshot,
      connectedClients: clients.size,
      ...meta
    });
  }

  function closeAll() {
    stopHeartbeat();
    for (const client of Array.from(clients)) {
      try {
        client.res.end();
      } catch {}
    }
    clients.clear();
  }

  return {
    attachClient,
    broadcastPollUpdate,
    broadcastViewerCount,
    getClientCount: () => clients.size,
    closeAll
  };
}

module.exports = { createSseBroker };

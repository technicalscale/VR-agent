const express = require("express");
const path = require("path");
const { AgentSession } = require("./agent");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// In-memory session store (keyed by session ID)
const sessions = new Map();

// Clean up sessions older than 1 hour
setInterval(() => {
  const cutoff = Date.now() - 60 * 60 * 1000;
  for (const [id, session] of sessions) {
    if (session.lastActive < cutoff) {
      sessions.delete(id);
    }
  }
}, 10 * 60 * 1000);

app.post("/api/chat", (req, res) => {
  const { sessionId, message } = req.body;

  if (!sessionId || typeof message !== "string") {
    return res.status(400).json({ error: "sessionId and message are required" });
  }

  let session = sessions.get(sessionId);
  if (!session) {
    session = new AgentSession();
    sessions.set(sessionId, session);
  }

  session.lastActive = Date.now();
  const response = session.handleMessage(message.trim());
  res.json(response);
});

app.post("/api/reset", (req, res) => {
  const { sessionId } = req.body;
  if (sessionId) {
    sessions.delete(sessionId);
  }
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Training Plan Agent running at http://localhost:${PORT}`);
});

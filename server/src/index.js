// index.js — InvoiceIQ backend entry point.
import "dotenv/config";
import express from "express";
import cors from "cors";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import api from "./routes/api.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Health check — useful for uptime checks and deployment platforms.
app.get("/api/health", (req, res) => res.json({ ok: true, ai_mode: process.env.AI_MODE || "mock" }));

// All API routes live under /api.
app.use("/api", api);

// In production, serve the built React frontend from client/dist.
const clientDist = join(__dirname, "../../client/dist");
app.use(express.static(clientDist));
app.get("*", (req, res) => {
  if (req.path.startsWith("/api")) return res.status(404).json({ error: "Not found." });
  res.sendFile(join(clientDist, "index.html"));
});

// Global error handler — returns a clean JSON error instead of leaking a stack
// trace (which would expose server file paths and internals). Catches malformed
// JSON bodies and any error thrown by a route.
app.use((err, req, res, next) => {
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid request format." });
  }
  console.error("Unhandled error:", err && err.message);
  res.status(500).json({ error: "Something went wrong. Please try again." });
});

app.listen(PORT, () => {
  console.log(`InvoiceIQ server running on http://localhost:${PORT}  (AI mode: ${process.env.AI_MODE || "mock"})`);
});
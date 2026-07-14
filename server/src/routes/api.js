// routes/api.js
// All API endpoints. Every route validates input and wraps work in try/catch so
// a failure returns a clean JSON error instead of crashing the server.

import { Router } from "express";
import db from "../db/database.js";
import { generateInvoice, draftFollowUp } from "../ai/assistant.js";
import { stageFor, overdueDays } from "../lib/schedule.js";

const router = Router();
const ACCOUNT_ID = 1; // single demo account for the prototype

// ---- helpers ----
function todayISO() { return new Date().toISOString().slice(0, 10); }
function addDays(dateStr, n) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
function nextInvoiceNumber() {
  const row = db.prepare("SELECT COUNT(*) AS c FROM invoices WHERE account_id = ?").get(ACCOUNT_ID);
  return "INV-" + String(1001 + row.c);
}

// ---- CLIENTS ----
router.get("/clients", (req, res) => {
  try {
    const rows = db.prepare("SELECT * FROM clients WHERE account_id = ? ORDER BY name").all(ACCOUNT_ID);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: "Could not load clients." }); }
});

router.post("/clients", (req, res) => {
  try {
    const name = (req.body.name || "").trim();
    const email = (req.body.email || "").trim();
    if (!name) return res.status(400).json({ error: "Client name is required." });
    if (name.length > 120) return res.status(400).json({ error: "Client name is too long." });
    if (email.length > 200) return res.status(400).json({ error: "That email is too long." });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: "A valid client email is required." });
    const info = db.prepare("INSERT INTO clients (account_id, name, email) VALUES (?, ?, ?)").run(ACCOUNT_ID, name, email);
    res.status(201).json(db.prepare("SELECT * FROM clients WHERE id = ?").get(info.lastInsertRowid));
  } catch (e) { res.status(500).json({ error: "Could not create client." }); }
});

// ---- AI: generate invoice line items from a description (preview, not saved) ----
router.post("/invoices/generate", async (req, res) => {
  try {
    const description = (req.body.description || "").trim();
    if (description.length < 3) return res.status(400).json({ error: "Describe the work in a few words first." });
    if (description.length > 500) return res.status(400).json({ error: "That description is too long. Please shorten it." });
    const result = await generateInvoice(description);
    res.json(result); // { lineItems, total }
  } catch (e) { res.status(500).json({ error: "The assistant could not generate an invoice. Please try again." }); }
});

// ---- INVOICES ----
router.get("/invoices", (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT i.*, c.name AS client_name, c.email AS client_email
      FROM invoices i JOIN clients c ON c.id = i.client_id
      WHERE i.account_id = ? ORDER BY i.created_at DESC
    `).all(ACCOUNT_ID);
    const today = new Date();
    const enriched = rows.map((r) => ({
      ...r,
      line_items: JSON.parse(r.line_items),
      overdue_days: r.status === "outstanding" ? overdueDays(r.due_date, today) : 0,
      suggested_stage: r.status === "outstanding" ? stageFor(r.due_date, today) : null,
    }));
    res.json(enriched);
  } catch (e) { res.status(500).json({ error: "Could not load invoices." }); }
});

router.post("/invoices", (req, res) => {
  try {
    const { client_id, description, line_items, total, terms_days } = req.body;
    if (!client_id) return res.status(400).json({ error: "Choose a client." });
    if (!Array.isArray(line_items) || line_items.length === 0) return res.status(400).json({ error: "Add at least one line item." });
    const client = db.prepare("SELECT * FROM clients WHERE id = ? AND account_id = ?").get(client_id, ACCOUNT_ID);
    if (!client) return res.status(400).json({ error: "That client was not found." });

    const issue = todayISO();
    const due = addDays(issue, Number(terms_days) || 30);
    const number = nextInvoiceNumber();
    const info = db.prepare(`
      INSERT INTO invoices (account_id, client_id, number, description, line_items, total, issue_date, due_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(ACCOUNT_ID, client_id, number, (description || "").trim(), JSON.stringify(line_items), Number(total), issue, due);

    res.status(201).json(db.prepare("SELECT * FROM invoices WHERE id = ?").get(info.lastInsertRowid));
  } catch (e) { res.status(500).json({ error: "Could not save the invoice." }); }
});

router.patch("/invoices/:id/status", (req, res) => {
  try {
    const status = req.body.status;
    if (!["outstanding", "paid"].includes(status)) return res.status(400).json({ error: "Invalid status." });
    const info = db.prepare("UPDATE invoices SET status = ? WHERE id = ? AND account_id = ?").run(status, req.params.id, ACCOUNT_ID);
    if (info.changes === 0) return res.status(404).json({ error: "Invoice not found." });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: "Could not update the invoice." }); }
});

// ---- AI: draft a follow-up for an invoice (saved as a draft, never auto-sent) ----
router.post("/invoices/:id/followup", async (req, res) => {
  try {
    const inv = db.prepare(`
      SELECT i.*, c.name AS client_name FROM invoices i JOIN clients c ON c.id = i.client_id
      WHERE i.id = ? AND i.account_id = ?
    `).get(req.params.id, ACCOUNT_ID);
    if (!inv) return res.status(404).json({ error: "Invoice not found." });
    if (inv.status === "paid") return res.status(400).json({ error: "That invoice is already paid." });

    const stage = req.body.stage || stageFor(inv.due_date) || "friendly";
    const draft = await draftFollowUp({
      clientName: inv.client_name, number: inv.number, total: inv.total, dueDate: inv.due_date, stage,
    });
    const info = db.prepare(`
      INSERT INTO messages (account_id, invoice_id, stage, body, status) VALUES (?, ?, ?, ?, 'draft')
    `).run(ACCOUNT_ID, inv.id, draft.stage, draft.body);
    res.status(201).json(db.prepare("SELECT * FROM messages WHERE id = ?").get(info.lastInsertRowid));
  } catch (e) { res.status(500).json({ error: "The assistant could not draft a message. Please try again." }); }
});

// ---- MESSAGES (the review queue — human approves before 'sending') ----
router.get("/messages", (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT m.*, i.number AS invoice_number, c.name AS client_name
      FROM messages m JOIN invoices i ON i.id = m.invoice_id JOIN clients c ON c.id = i.client_id
      WHERE m.account_id = ? ORDER BY m.created_at DESC
    `).all(ACCOUNT_ID);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: "Could not load messages." }); }
});

// Human-in-the-loop: a draft only becomes 'approved' or 'sent' by explicit action.
router.patch("/messages/:id", (req, res) => {
  try {
    const { status, body } = req.body;
    const msg = db.prepare("SELECT * FROM messages WHERE id = ? AND account_id = ?").get(req.params.id, ACCOUNT_ID);
    if (!msg) return res.status(404).json({ error: "Message not found." });
    const newBody = typeof body === "string" && body.trim() ? body.trim() : msg.body;
    const newStatus = ["draft", "approved", "sent"].includes(status) ? status : msg.status;
    db.prepare("UPDATE messages SET body = ?, status = ? WHERE id = ?").run(newBody, newStatus, msg.id);
    res.json(db.prepare("SELECT * FROM messages WHERE id = ?").get(msg.id));
  } catch (e) { res.status(500).json({ error: "Could not update the message." }); }
});

export default router;

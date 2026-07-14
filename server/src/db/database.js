// db/database.js
// Uses Node's BUILT-IN SQLite (node:sqlite, available in Node 22+). This needs
// no external database server and no native compilation — the whole database is
// a single local file. In production this would be swapped for PostgreSQL, but
// the data models are identical.
//
// Note: node:sqlite is marked experimental, so Node prints one harmless warning
// on startup. That is expected and does not affect the app.

import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = join(__dirname, "invoiceiq.db");

const db = new DatabaseSync(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id INTEGER NOT NULL DEFAULT 1,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id INTEGER NOT NULL DEFAULT 1,
    client_id INTEGER NOT NULL,
    number TEXT NOT NULL,
    description TEXT NOT NULL,
    line_items TEXT NOT NULL,
    total REAL NOT NULL,
    issue_date TEXT NOT NULL,
    due_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'outstanding',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id INTEGER NOT NULL DEFAULT 1,
    invoice_id INTEGER NOT NULL,
    stage TEXT NOT NULL,
    body TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

export default db;

// Auto-seed demo data if the database is empty. This makes the app work out of
// the box on hosts with an ephemeral filesystem (like Render's free tier), where
// the database file does not persist across restarts.
try {
  const row = db.prepare("SELECT COUNT(*) AS c FROM clients").get();
  if (row.c === 0) {
    const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
    const ic = db.prepare("INSERT INTO clients (account_id, name, email) VALUES (1, ?, ?)");
    const c1 = ic.run("Harborview Dental", "billing@harborviewdental.com").lastInsertRowid;
    const c2 = ic.run("Green Peak Landscaping", "owner@greenpeak.co").lastInsertRowid;
    const c3 = ic.run("Meridian Boutique", "hello@meridianboutique.com").lastInsertRowid;
    const ii = db.prepare(`INSERT INTO invoices (account_id, client_id, number, description, line_items, total, issue_date, due_date, status) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)`);
    ii.run(c1, "INV-1001", "Brand identity design and logo package", JSON.stringify([{label:"Brand identity design",amount:1800},{label:"Logo package",amount:650}]), 2450, addDays(-5), addDays(25), "outstanding");
    ii.run(c2, "INV-1002", "Spring website refresh and copywriting", JSON.stringify([{label:"Website refresh",amount:1200},{label:"Copywriting",amount:400}]), 1600, addDays(-38), addDays(-8), "outstanding");
    ii.run(c3, "INV-1003", "Product photography and retouching", JSON.stringify([{label:"Product photography",amount:900},{label:"Retouching",amount:300}]), 1200, addDays(-50), addDays(-20), "outstanding");
    ii.run(c2, "INV-1004", "Consulting retainer, monthly", JSON.stringify([{label:"Consulting retainer",amount:2000}]), 2000, addDays(-70), addDays(-40), "outstanding");
    ii.run(c1, "INV-1005", "Social media templates", JSON.stringify([{label:"Social media templates",amount:500}]), 500, addDays(-60), addDays(-30), "paid");
    console.log("Auto-seeded demo data on first run.");
  }
} catch (e) {
  console.error("Auto-seed check failed:", e && e.message);
}

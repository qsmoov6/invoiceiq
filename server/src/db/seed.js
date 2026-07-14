// db/seed.js — populates realistic demo data so the app is not empty on first run.
// Run with: npm run seed
import db from "./database.js";

function addDays(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

console.log("Seeding InvoiceIQ demo data...");

db.exec("DELETE FROM messages; DELETE FROM invoices; DELETE FROM clients;");

const insertClient = db.prepare("INSERT INTO clients (account_id, name, email) VALUES (1, ?, ?)");
const c1 = insertClient.run("Harborview Dental", "billing@harborviewdental.com").lastInsertRowid;
const c2 = insertClient.run("Green Peak Landscaping", "owner@greenpeak.co").lastInsertRowid;
const c3 = insertClient.run("Meridian Boutique", "hello@meridianboutique.com").lastInsertRowid;

const insertInvoice = db.prepare(`
  INSERT INTO invoices (account_id, client_id, number, description, line_items, total, issue_date, due_date, status)
  VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
`);

// A current invoice (not yet due) — no follow-up needed.
insertInvoice.run(c1, "INV-1001", "Brand identity design and logo package",
  JSON.stringify([{ label: "Brand identity design", amount: 1800 }, { label: "Logo package", amount: 650 }]),
  2450, addDays(-5), addDays(25), "outstanding");

// Friendly stage (~8 days overdue).
insertInvoice.run(c2, "INV-1002", "Spring website refresh and copywriting",
  JSON.stringify([{ label: "Website refresh", amount: 1200 }, { label: "Copywriting", amount: 400 }]),
  1600, addDays(-38), addDays(-8), "outstanding");

// Firm stage (~20 days overdue).
insertInvoice.run(c3, "INV-1003", "Product photography and retouching",
  JSON.stringify([{ label: "Product photography", amount: 900 }, { label: "Retouching", amount: 300 }]),
  1200, addDays(-50), addDays(-20), "outstanding");

// Overdue stage (~40 days overdue).
insertInvoice.run(c2, "INV-1004", "Consulting retainer, monthly",
  JSON.stringify([{ label: "Consulting retainer", amount: 2000 }]),
  2000, addDays(-70), addDays(-40), "outstanding");

// A paid invoice for contrast.
insertInvoice.run(c1, "INV-1005", "Social media templates",
  JSON.stringify([{ label: "Social media templates", amount: 500 }]),
  500, addDays(-60), addDays(-30), "paid");

console.log("Done. Seeded 3 clients and 5 invoices across all follow-up stages.");

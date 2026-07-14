// ai/assistant.js
// -----------------------------------------------------------------------------
// The AI layer for InvoiceIQ. Two jobs:
//   1. Turn a short work description into a structured, itemized invoice.
//   2. Draft a tone-appropriate follow-up message for an overdue invoice.
//
// HOW THE MOCK / REAL SWITCH WORKS
// --------------------------------
// By default this runs in MOCK mode: it returns realistic, well-structured
// output from local logic, so the whole app works with no API key, no cost, and
// nothing to break during a demo.
//
// To go LIVE with a real LLM, set two things in server/.env:
//     AI_MODE=live
//     ANTHROPIC_API_KEY=your-key-here
// and install the SDK (npm install @anthropic-ai/sdk). The real call is already
// written below in callClaude(). Your key stays on your machine in .env, which
// is gitignored and never committed. Nothing about the rest of the app changes.
// -----------------------------------------------------------------------------

const AI_MODE = process.env.AI_MODE || "mock";

// ---------- PUBLIC API ----------

// Generate an itemized invoice from a plain-language description.
export async function generateInvoice(description) {
  if (AI_MODE === "live") {
    return callClaudeForInvoice(description);
  }
  return mockInvoice(description);
}

// Draft a follow-up message. `stage` is friendly | firm | overdue,
// decided by the scheduling logic based on how overdue the invoice is.
export async function draftFollowUp({ clientName, number, total, dueDate, stage }) {
  if (AI_MODE === "live") {
    return callClaudeForFollowUp({ clientName, number, total, dueDate, stage });
  }
  return mockFollowUp({ clientName, number, total, dueDate, stage });
}

// ---------- MOCK IMPLEMENTATION (default) ----------
// Deterministic, realistic output. Good enough to demo the full workflow.

function mockInvoice(description) {
  // Simple heuristic line-item extraction: split the description into clauses
  // and assign plausible amounts. Produces a clean itemized invoice.
  const clauses = description
    .split(/[,;\.]|\band\b/i)
    .map((c) => c.trim())
    .filter((c) => c.length > 2)
    .slice(0, 5);

  const items = clauses.length
    ? clauses.map((label, i) => ({
        label: capitalize(label),
        amount: roundAmount(120 + i * 60 + label.length * 4),
      }))
    : [{ label: capitalize(description) || "Professional services", amount: 250 }];

  const total = items.reduce((s, it) => s + it.amount, 0);
  return { lineItems: items, total: roundAmount(total) };
}

function mockFollowUp({ clientName, number, total, dueDate, stage }) {
  const money = `$${Number(total).toFixed(2)}`;
  const first = clientName.split(" ")[0] || clientName;
  const templates = {
    friendly:
      `Hi ${first},\n\nI hope you're doing well. This is a friendly reminder that ` +
      `invoice ${number} for ${money} was due on ${dueDate}. If it's already on ` +
      `its way, thank you and please disregard. If not, whenever you get a chance ` +
      `would be much appreciated.\n\nThanks so much,\n[Your name]`,
    firm:
      `Hi ${first},\n\nI wanted to follow up on invoice ${number} for ${money}, ` +
      `which was due on ${dueDate} and is now past due. Could you let me know the ` +
      `expected payment date so I can update my records? Happy to resend the ` +
      `invoice if that helps.\n\nThank you,\n[Your name]`,
    overdue:
      `Hi ${first},\n\nInvoice ${number} for ${money}, due on ${dueDate}, is now ` +
      `significantly overdue. Please arrange payment at your earliest convenience, ` +
      `or reply so we can work out a plan. I'd like to resolve this promptly and ` +
      `keep our working relationship on good footing.\n\nRegards,\n[Your name]`,
  };
  return { stage, body: templates[stage] || templates.friendly };
}

// ---------- REAL LLM IMPLEMENTATION (used when AI_MODE=live) ----------
// These are written and ready. They only run when you provide a key.

async function getClient() {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

async function callClaudeForInvoice(description) {
  const client = await getClient();
  const prompt =
    `Turn this work description into an itemized invoice. Return ONLY JSON in the ` +
    `form {"lineItems":[{"label":"...","amount":number}],"total":number}. ` +
    `No prose, no markdown.\n\nWork: ${description}`;
  const res = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 500,
    messages: [{ role: "user", content: prompt }],
  });
  const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());
  return parsed;
}

async function callClaudeForFollowUp({ clientName, number, total, dueDate, stage }) {
  const client = await getClient();
  const toneMap = {
    friendly: "warm and gentle, assume good intent",
    firm: "polite but clearly firmer, ask for a payment date",
    overdue: "direct and professional, request prompt payment while preserving the relationship",
  };
  const prompt =
    `Write a follow-up email for an unpaid invoice. Tone: ${toneMap[stage]}. ` +
    `Client: ${clientName}. Invoice ${number} for $${Number(total).toFixed(2)}, ` +
    `due ${dueDate}. Keep it under 120 words. Sign as "[Your name]". Return only the message.`;
  const res = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 400,
    messages: [{ role: "user", content: prompt }],
  });
  const body = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
  return { stage, body };
}

// ---------- helpers ----------
function capitalize(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
function roundAmount(n) { return Math.round(n * 100) / 100; }

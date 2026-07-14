// lib/schedule.js
// The rules engine that decides WHICH follow-up is appropriate, based on how
// overdue an invoice is. The AI writes the wording; this decides the stage and
// timing. Keeping timing in deterministic code (not the model) is deliberate:
// scheduling should be predictable, not generated.

export function daysBetween(a, b) {
  const ms = new Date(b).setHours(0, 0, 0, 0) - new Date(a).setHours(0, 0, 0, 0);
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

// Given an invoice due date and today, return which follow-up stage applies,
// or null if it's not yet time to follow up.
export function stageFor(dueDate, today = new Date()) {
  const overdueDays = daysBetween(dueDate, today);
  if (overdueDays < 3) return null;      // not yet — give a few days' grace
  if (overdueDays < 15) return "friendly";
  if (overdueDays < 30) return "firm";
  return "overdue";
}

export function overdueDays(dueDate, today = new Date()) {
  return Math.max(0, daysBetween(dueDate, today));
}

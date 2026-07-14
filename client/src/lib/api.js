// lib/api.js — thin wrapper around fetch with consistent error handling.
// Every call returns parsed JSON or throws an Error with a friendly message.

async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    throw new Error((data && data.error) || "Something went wrong. Please try again.");
  }
  return data;
}

export const api = {
  health: () => request("/api/health"),
  getClients: () => request("/api/clients"),
  addClient: (name, email) => request("/api/clients", { method: "POST", body: JSON.stringify({ name, email }) }),
  getInvoices: () => request("/api/invoices"),
  generateInvoice: (description) => request("/api/invoices/generate", { method: "POST", body: JSON.stringify({ description }) }),
  createInvoice: (payload) => request("/api/invoices", { method: "POST", body: JSON.stringify(payload) }),
  setInvoiceStatus: (id, status) => request(`/api/invoices/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
  draftFollowUp: (id, stage) => request(`/api/invoices/${id}/followup`, { method: "POST", body: JSON.stringify({ stage }) }),
  getMessages: () => request("/api/messages"),
  updateMessage: (id, patch) => request(`/api/messages/${id}`, { method: "PATCH", body: JSON.stringify(patch) }),
};

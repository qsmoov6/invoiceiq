import { useState } from "react";
import { C, FONTS } from "../lib/theme.js";
import { api } from "../lib/api.js";
import { SectionTitle, Empty } from "./Dashboard.jsx";

export default function CreateInvoice({ clients, onCreated }) {
  const [clientId, setClientId] = useState(clients[0]?.id || "");
  const [description, setDescription] = useState("");
  const [lineItems, setLineItems] = useState([]);
  const [terms, setTerms] = useState(30);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const total = lineItems.reduce((s, it) => s + Number(it.amount || 0), 0);

  if (clients.length === 0) {
    return <Empty title="Add a client first" body="You need at least one client before creating an invoice. Head to the Clients tab to add one." />;
  }

  async function generate() {
    setError("");
    if (description.trim().length < 3) { setError("Describe the work in a few words first."); return; }
    setGenerating(true);
    try {
      const res = await api.generateInvoice(description.trim());
      setLineItems(res.lineItems.map((it) => ({ ...it })));
    } catch (e) { setError(e.message); } finally { setGenerating(false); }
  }

  function updateItem(i, field, value) {
    setLineItems((items) => items.map((it, idx) => idx === i ? { ...it, [field]: field === "amount" ? value.replace(/[^0-9.]/g, "") : value } : it));
  }
  function removeItem(i) { setLineItems((items) => items.filter((_, idx) => idx !== i)); }
  function addItem() { setLineItems((items) => [...items, { label: "", amount: "" }]); }

  async function save() {
    setError("");
    if (!clientId) { setError("Choose a client."); return; }
    if (lineItems.length === 0) { setError("Generate or add at least one line item."); return; }
    if (lineItems.some((it) => !it.label.trim() || !(Number(it.amount) > 0))) { setError("Each line item needs a label and an amount above zero."); return; }
    setSaving(true);
    try {
      await api.createInvoice({
        client_id: Number(clientId),
        description: description.trim(),
        line_items: lineItems.map((it) => ({ label: it.label.trim(), amount: Number(it.amount) })),
        total,
        terms_days: Number(terms),
      });
      onCreated();
    } catch (e) { setError(e.message); setSaving(false); }
  }

  return (
    <div>
      <SectionTitle title="New invoice" subtitle="Describe the work in plain language and let the assistant itemize it. You can edit anything before saving." />
      {error && <div role="alert" style={{ background: C.amberSoft, border: `1px solid ${C.amber}`, color: "#7A4410", borderRadius: 10, padding: "10px 14px", marginBottom: 16, fontSize: 14 }}>{error}</div>}

      <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 14, padding: 20, marginBottom: 18 }}>
        <Label>Client</Label>
        <select value={clientId} onChange={(e) => setClientId(e.target.value)} style={inputStyle}>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>

        <Label style={{ marginTop: 14 }}>Describe the work</Label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={500}
          placeholder="e.g. Logo design, two rounds of revisions, and a brand style guide"
          style={{ ...inputStyle, resize: "vertical" }} />
        <button onClick={generate} disabled={generating}
          style={{ background: C.ink, color: "#fff", border: "none", borderRadius: 8, padding: "10px 18px", fontSize: 14, fontWeight: 600, marginTop: 12, opacity: generating ? 0.6 : 1 }}>
          {generating ? "Generating…" : "Generate invoice with AI"}
        </button>
      </div>

      {lineItems.length > 0 && (
        <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 14, padding: 20 }}>
          <Label>Line items</Label>
          {lineItems.map((it, i) => (
            <div key={i} className="iq-lineitem" style={{ display: "flex", gap: 8, marginBottom: 8 }}>
              <input value={it.label} onChange={(e) => updateItem(i, "label", e.target.value)} placeholder="Description" style={{ ...inputStyle, flex: 1, margin: 0, minWidth: 140 }} />
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 10, top: 11, color: C.mute }}>$</span>
                <input className="iq-amount" value={it.amount} onChange={(e) => updateItem(i, "amount", e.target.value)} placeholder="0" inputMode="decimal" style={{ ...inputStyle, width: 120, margin: 0, paddingLeft: 22 }} />
              </div>
              <button onClick={() => removeItem(i)} aria-label="Remove line item" style={{ background: "transparent", border: `1px solid ${C.line}`, borderRadius: 8, color: C.mute, width: 40 }}>×</button>
            </div>
          ))}
          <button onClick={addItem} style={{ background: "transparent", border: `1px dashed ${C.line}`, borderRadius: 8, padding: "7px 12px", fontSize: 13, color: C.ink, marginTop: 2 }}>+ Add line item</button>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 18, paddingTop: 16, borderTop: `1px solid ${C.line}`, flexWrap: "wrap", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Label style={{ margin: 0 }}>Payment terms</Label>
              <select value={terms} onChange={(e) => setTerms(e.target.value)} style={{ ...inputStyle, width: 130, margin: 0 }}>
                <option value={7}>Net 7</option>
                <option value={14}>Net 14</option>
                <option value={30}>Net 30</option>
                <option value={45}>Net 45</option>
              </select>
            </div>
            <div style={{ fontFamily: FONTS.display, fontSize: 22, fontWeight: 700, color: C.ink }}>Total: ${total.toLocaleString()}</div>
          </div>

          <button onClick={save} disabled={saving}
            style={{ background: C.moss, color: "#fff", border: "none", borderRadius: 8, padding: "11px 20px", fontSize: 14.5, fontWeight: 600, marginTop: 16, width: "100%", opacity: saving ? 0.6 : 1 }}>
            {saving ? "Saving…" : "Save invoice"}
          </button>
        </div>
      )}
    </div>
  );
}

const inputStyle = {
  width: "100%", boxSizing: "border-box", padding: "10px 12px", borderRadius: 8,
  border: `1px solid ${C.line}`, fontSize: 14, marginTop: 6, background: "#fff", color: C.inkText,
};
function Label({ children, style }) {
  return <div style={{ fontSize: 12.5, fontWeight: 700, color: C.ink, textTransform: "uppercase", letterSpacing: ".05em", ...style }}>{children}</div>;
}

import { useState } from "react";
import { C, FONTS } from "../lib/theme.js";
import { api } from "../lib/api.js";

function StageBadge({ invoice }) {
  if (invoice.status === "paid") {
    return <Badge color={C.moss} bg="#E6F2EC" label="Paid" />;
  }
  const stage = invoice.suggested_stage;
  if (!stage) return <Badge color={C.mute} bg="#EFEDE3" label={`Due in ${-invoice.overdue_days * -1 || 0}`.includes("-") ? "Current" : "Current"} />;
  const map = {
    friendly: ["Follow up: friendly", C.amber, C.amberSoft],
    firm: ["Follow up: firm", C.amber, C.amberSoft],
    overdue: ["Overdue", "#B23B3B", "#F7E4E1"],
  };
  const [label, color, bg] = map[stage] || map.friendly;
  return <Badge color={color} bg={bg} label={label} />;
}
function Badge({ color, bg, label }) {
  return <span style={{ color, background: bg, border: `1px solid ${color}33`, borderRadius: 999, padding: "3px 10px", fontSize: 12, fontWeight: 600, whiteSpace: "nowrap" }}>{label}</span>;
}

export default function Dashboard({ invoices, onDraft, onStatus, setTab }) {
  const [busyId, setBusyId] = useState(null);
  const [note, setNote] = useState("");

  async function draft(inv) {
    setBusyId(inv.id); setNote("");
    try {
      await api.draftFollowUp(inv.id, inv.suggested_stage || "friendly");
      setNote(`Draft created for ${inv.number}. Review it in the Review Queue before sending.`);
      onDraft();
    } catch (e) { setNote(e.message); } finally { setBusyId(null); }
  }
  async function markPaid(inv) {
    setBusyId(inv.id);
    try { await api.setInvoiceStatus(inv.id, "paid"); onStatus(); }
    catch (e) { setNote(e.message); } finally { setBusyId(null); }
  }

  if (invoices.length === 0) {
    return (
      <Empty title="No invoices yet" body="Create your first invoice and InvoiceIQ will track it and draft follow-ups when it comes due." action={() => setTab("create")} actionLabel="Create an invoice" />
    );
  }

  return (
    <div>
      <SectionTitle title="Invoices" subtitle="Every invoice, with follow-ups suggested automatically as due dates pass." />
      {note && <div role="status" style={{ background: "#E6F2EC", border: `1px solid ${C.moss}`, color: "#1C4C3B", borderRadius: 10, padding: "10px 14px", marginBottom: 16, fontSize: 14 }}>{note}</div>}
      <div className="iq-grid">
        {invoices.map((inv) => (
          <div key={inv.id} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 14, padding: "16px 18px", boxShadow: "0 1px 3px rgba(0,0,0,.03)" }}>
            <div className="iq-invoice-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14, flexWrap: "wrap" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <span style={{ fontFamily: FONTS.display, fontSize: 18, fontWeight: 600, color: C.ink }}>{inv.number}</span>
                  <StageBadge invoice={inv} />
                  {inv.status === "outstanding" && inv.overdue_days > 0 && (
                    <span style={{ fontSize: 12.5, color: C.amber, fontWeight: 600 }}>{inv.overdue_days} days overdue</span>
                  )}
                </div>
                <div style={{ color: C.mute, fontSize: 13.5, marginTop: 4 }}>{inv.client_name} · due {inv.due_date}</div>
                <div style={{ color: C.inkText, fontSize: 13.5, marginTop: 6 }}>{inv.description}</div>
              </div>
              <div className="iq-invoice-total" style={{ textAlign: "right" }}>
                <div style={{ fontFamily: FONTS.display, fontSize: 22, fontWeight: 700, color: C.ink }}>${inv.total.toLocaleString()}</div>
              </div>
            </div>

            {inv.status === "outstanding" && (
              <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
                {inv.suggested_stage && (
                  <button onClick={() => draft(inv)} disabled={busyId === inv.id}
                    style={{ background: C.amber, color: "#fff", border: "none", borderRadius: 8, padding: "8px 14px", fontSize: 13.5, fontWeight: 600, opacity: busyId === inv.id ? 0.6 : 1 }}>
                    {busyId === inv.id ? "Drafting…" : "Draft follow-up"}
                  </button>
                )}
                <button onClick={() => markPaid(inv)} disabled={busyId === inv.id}
                  style={{ background: "transparent", color: C.moss, border: `1px solid ${C.moss}`, borderRadius: 8, padding: "8px 14px", fontSize: 13.5, fontWeight: 600 }}>
                  Mark as paid
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SectionTitle({ title, subtitle }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <h2 style={{ fontFamily: FONTS.display, fontSize: 24, fontWeight: 600, color: C.ink }}>{title}</h2>
      {subtitle && <p style={{ color: C.mute, fontSize: 14, marginTop: 4 }}>{subtitle}</p>}
    </div>
  );
}

export function Empty({ title, body, action, actionLabel }) {
  return (
    <div style={{ background: C.card, border: `1px dashed ${C.line}`, borderRadius: 14, padding: "48px 24px", textAlign: "center" }}>
      <div style={{ fontFamily: FONTS.display, fontSize: 20, color: C.ink, fontWeight: 600 }}>{title}</div>
      <p style={{ color: C.mute, fontSize: 14, margin: "8px auto 18px", maxWidth: 420 }}>{body}</p>
      {action && <button onClick={action} style={{ background: C.ink, color: "#fff", border: "none", borderRadius: 8, padding: "10px 18px", fontSize: 14, fontWeight: 600 }}>{actionLabel}</button>}
    </div>
  );
}

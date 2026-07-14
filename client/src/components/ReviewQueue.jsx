import { useState } from "react";
import { C, FONTS } from "../lib/theme.js";
import { api } from "../lib/api.js";
import { SectionTitle, Empty } from "./Dashboard.jsx";

const STAGE_LABEL = { friendly: "Friendly reminder", firm: "Firm reminder", overdue: "Overdue notice" };

export default function ReviewQueue({ messages, onChange }) {
  const drafts = messages.filter((m) => m.status === "draft");
  const handled = messages.filter((m) => m.status !== "draft");

  if (messages.length === 0) {
    return <Empty title="Nothing to review" body="When you draft a follow-up from the dashboard, it appears here for you to review and approve. InvoiceIQ never sends a message without your approval." />;
  }

  return (
    <div>
      <SectionTitle title="Review queue" subtitle="Every follow-up is drafted by the assistant and waits here. Nothing is sent until you approve it." />
      {drafts.length === 0 && (
        <div style={{ background: "#E6F2EC", border: `1px solid ${C.moss}`, color: "#1C4C3B", borderRadius: 10, padding: "12px 16px", marginBottom: 18, fontSize: 14 }}>
          All caught up — no drafts waiting for review.
        </div>
      )}
      {drafts.map((m) => <DraftCard key={m.id} message={m} onChange={onChange} />)}

      {handled.length > 0 && (
        <>
          <h3 style={{ fontFamily: FONTS.display, fontSize: 17, color: C.ink, marginTop: 24, marginBottom: 10 }}>Approved &amp; sent</h3>
          {handled.map((m) => (
            <div key={m.id} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, padding: "12px 16px", marginBottom: 10, opacity: 0.85 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5 }}>
                <span style={{ fontWeight: 600, color: C.ink }}>{m.invoice_number} · {m.client_name}</span>
                <span style={{ color: m.status === "sent" ? C.moss : C.mute, fontWeight: 600, textTransform: "capitalize" }}>{m.status}</span>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

function DraftCard({ message, onChange }) {
  const [body, setBody] = useState(message.body);
  const [busy, setBusy] = useState(false);
  const edited = body !== message.body;

  async function save(status) {
    setBusy(true);
    try { await api.updateMessage(message.id, { body, status }); onChange(); }
    catch { setBusy(false); }
  }

  return (
    <div style={{ background: C.card, border: `1px solid ${C.line}`, borderLeft: `4px solid ${C.amber}`, borderRadius: 12, padding: "16px 18px", marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
        <div>
          <span style={{ fontFamily: FONTS.display, fontSize: 16, fontWeight: 600, color: C.ink }}>{message.invoice_number}</span>
          <span style={{ color: C.mute, fontSize: 13.5 }}> · {message.client_name}</span>
        </div>
        <span style={{ background: C.amberSoft, color: C.amber, border: `1px solid ${C.amber}33`, borderRadius: 999, padding: "3px 10px", fontSize: 12, fontWeight: 600 }}>
          {STAGE_LABEL[message.stage] || message.stage}
        </span>
      </div>
      <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={7}
        aria-label="Follow-up message draft"
        style={{ width: "100%", boxSizing: "border-box", padding: "12px 14px", borderRadius: 10, border: `1px solid ${C.line}`, fontSize: 14, lineHeight: 1.5, resize: "vertical", color: C.inkText, background: "#FCFBF7" }} />
      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap", alignItems: "center" }}>
        <button onClick={() => save("sent")} disabled={busy}
          style={{ background: C.ink, color: "#fff", border: "none", borderRadius: 8, padding: "9px 16px", fontSize: 13.5, fontWeight: 600, opacity: busy ? 0.6 : 1 }}>
          Approve &amp; mark sent
        </button>
        <button onClick={() => save("approved")} disabled={busy}
          style={{ background: "transparent", color: C.ink, border: `1px solid ${C.ink}`, borderRadius: 8, padding: "9px 16px", fontSize: 13.5, fontWeight: 600 }}>
          Approve only
        </button>
        {edited && <span style={{ fontSize: 12.5, color: C.mute }}>Edited — your changes will be saved.</span>}
      </div>
      <p style={{ fontSize: 12, color: C.mute, marginTop: 10 }}>
        InvoiceIQ drafts this message. You decide what actually goes to your client.
      </p>
    </div>
  );
}

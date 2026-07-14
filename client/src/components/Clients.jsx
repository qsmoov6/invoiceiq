import { useState } from "react";
import { C, FONTS } from "../lib/theme.js";
import { api } from "../lib/api.js";
import { SectionTitle } from "./Dashboard.jsx";

export default function Clients({ clients, onChange }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function add() {
    setError("");
    if (!name.trim()) { setError("Enter a client name."); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) { setError("Enter a valid client email."); return; }
    setBusy(true);
    try { await api.addClient(name.trim(), email.trim()); setName(""); setEmail(""); onChange(); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }

  return (
    <div>
      <SectionTitle title="Clients" subtitle="The people you invoice. Follow-ups are addressed to them by name." />
      {error && <div role="alert" style={{ background: C.amberSoft, border: `1px solid ${C.amber}`, color: "#7A4410", borderRadius: 10, padding: "10px 14px", marginBottom: 16, fontSize: 14 }}>{error}</div>}

      <div className="iq-grid iq-stack-sm" style={{ gridTemplateColumns: "1.4fr 1fr", alignItems: "start" }}>
        <div className="iq-grid">
          {clients.length === 0 && <div style={{ color: C.mute, fontSize: 14 }}>No clients yet. Add your first one.</div>}
          {clients.map((c) => (
            <div key={c.id} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, padding: "14px 16px" }}>
              <div style={{ fontFamily: FONTS.display, fontSize: 16, fontWeight: 600, color: C.ink }}>{c.name}</div>
              <div style={{ color: C.mute, fontSize: 13.5, marginTop: 2 }}>{c.email}</div>
            </div>
          ))}
        </div>

        <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 14, padding: 18 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: C.ink, textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 10 }}>Add a client</div>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Client name" maxLength={120} style={field} />
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="client@email.com" maxLength={200} style={field} />
          <button onClick={add} disabled={busy}
            style={{ background: C.ink, color: "#fff", border: "none", borderRadius: 8, padding: "10px 16px", fontSize: 14, fontWeight: 600, width: "100%", marginTop: 4, opacity: busy ? 0.6 : 1 }}>
            {busy ? "Adding…" : "Add client"}
          </button>
        </div>
      </div>
    </div>
  );
}

const field = {
  width: "100%", boxSizing: "border-box", padding: "10px 12px", borderRadius: 8,
  border: `1px solid ${C.line}`, fontSize: 14, marginBottom: 10, background: "#fff", color: "#1B2A24",
};

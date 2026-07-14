import { useState, useEffect, useCallback } from "react";
import { C, FONTS } from "./lib/theme.js";
import { api } from "./lib/api.js";
import SignIn from "./components/SignIn.jsx";
import Dashboard from "./components/Dashboard.jsx";
import CreateInvoice from "./components/CreateInvoice.jsx";
import ReviewQueue from "./components/ReviewQueue.jsx";
import Clients from "./components/Clients.jsx";

const TABS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "create", label: "New Invoice" },
  { id: "review", label: "Review Queue" },
  { id: "clients", label: "Clients" },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState("dashboard");
  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setError("");
    try {
      const [inv, cl, msg] = await Promise.all([api.getInvoices(), api.getClients(), api.getMessages()]);
      setInvoices(inv); setClients(cl); setMessages(msg);
    } catch (e) {
      setError(e.message || "Could not load your data. Is the server running?");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (user) refresh(); }, [refresh, user]);

  if (!user) {
    return <SignIn onSignIn={setUser} />;
  }

  const pendingReview = messages.filter((m) => m.status === "draft").length;
  const outstanding = invoices.filter((i) => i.status === "outstanding");
  const outstandingTotal = outstanding.reduce((s, i) => s + i.total, 0);

  return (
    <div style={{ minHeight: "100vh", background: C.paper }}>
      {/* Header */}
      <header style={{ background: C.ink, color: C.paper, padding: "18px 0" }}>
        <div className="iq-header-row" style={{ maxWidth: 1080, margin: "0 auto", padding: "0 22px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
            <span style={{ fontFamily: FONTS.display, fontSize: 26, fontWeight: 700, letterSpacing: "-0.01em" }}>InvoiceIQ</span>
            <span style={{ fontSize: 13, color: "#B9Cabc", opacity: 0.85 }}>Get paid, gracefully</span>
          </div>
          <nav className="iq-nav" style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }} role="tablist" aria-label="Views">
            {TABS.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                style={{
                  background: tab === t.id ? C.paper : "transparent",
                  color: tab === t.id ? C.ink : C.paper,
                  border: "none", padding: "8px 15px", borderRadius: 8, fontSize: 14, fontWeight: 600,
                  display: "flex", alignItems: "center", gap: 8,
                }}>
                {t.label}
                {t.id === "review" && pendingReview > 0 && (
                  <span style={{ background: C.amber, color: "#fff", borderRadius: 999, fontSize: 11, fontWeight: 700, padding: "1px 7px" }}>{pendingReview}</span>
                )}
              </button>
            ))}
            <button onClick={() => setUser(null)} aria-label="Sign out"
              className="iq-hide-sm"
              style={{ background: "transparent", color: "#B9Cabc", border: "none", padding: "8px 10px", fontSize: 13, fontWeight: 600, marginLeft: 4 }}>
              Sign out
            </button>
          </nav>
        </div>
      </header>

      {/* Summary bar */}
      <div style={{ background: C.ink2, color: C.paper }}>
        <div className="iq-summary" style={{ maxWidth: 1080, margin: "0 auto", padding: "10px 22px", display: "flex", gap: 28, flexWrap: "wrap", fontSize: 13.5 }}>
          <span><strong style={{ fontFamily: FONTS.display, fontSize: 16 }}>${outstandingTotal.toLocaleString()}</strong> outstanding</span>
          <span><strong style={{ fontFamily: FONTS.display, fontSize: 16 }}>{outstanding.length}</strong> unpaid {outstanding.length === 1 ? "invoice" : "invoices"}</span>
          <span><strong style={{ fontFamily: FONTS.display, fontSize: 16 }}>{pendingReview}</strong> {pendingReview === 1 ? "draft awaiting" : "drafts awaiting"} review</span>
        </div>
      </div>

      <main style={{ maxWidth: 1080, margin: "0 auto", padding: "26px 22px 70px" }}>
        {error && (
          <div role="alert" style={{ background: C.amberSoft, border: `1px solid ${C.amber}`, color: "#7A4410", borderRadius: 10, padding: "12px 16px", marginBottom: 18, fontSize: 14 }}>
            {error}
          </div>
        )}
        {loading ? (
          <div style={{ textAlign: "center", padding: "60px 0", color: C.mute }}>Loading your workspace…</div>
        ) : (
          <>
            {tab === "dashboard" && <Dashboard invoices={invoices} onDraft={refresh} onStatus={refresh} setTab={setTab} />}
            {tab === "create" && <CreateInvoice clients={clients} onCreated={() => { refresh(); setTab("dashboard"); }} />}
            {tab === "review" && <ReviewQueue messages={messages} onChange={refresh} />}
            {tab === "clients" && <Clients clients={clients} onChange={refresh} />}
          </>
        )}
      </main>
    </div>
  );
}

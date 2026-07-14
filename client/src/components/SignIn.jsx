import { useState } from "react";
import { C, FONTS } from "../lib/theme.js";

// Simulated staff sign-in. Like the first app, this gates the workspace with an
// email-format check only — no real account is created and nothing is sent to a
// server. Real authentication with hashed passwords and per-user data isolation
// (the account_id is already in every table) is the production next step.
export default function SignIn({ onSignIn }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  function submit() {
    const value = email.trim();
    if (!value) { setError("Enter your work email to continue."); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) { setError("Enter a valid email address."); return; }
    setError("");
    onSignIn(value);
  }

  return (
    <div style={{ minHeight: "100vh", background: C.ink, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 420, background: C.card, borderRadius: 18, padding: "40px 34px", boxShadow: "0 24px 60px rgba(0,0,0,.35)" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 6 }}>
          <span style={{ fontFamily: FONTS.display, fontSize: 30, fontWeight: 700, color: C.ink }}>InvoiceIQ</span>
        </div>
        <p style={{ color: C.mute, fontSize: 14, margin: "0 0 24px", lineHeight: 1.5 }}>
          Sign in to your workspace. Describe your work, send invoices, and let the assistant handle polite follow-ups.
        </p>

        <label htmlFor="iq-email" style={{ fontSize: 12, fontWeight: 700, color: C.ink, textTransform: "uppercase", letterSpacing: ".06em" }}>
          Work email
        </label>
        <input
          id="iq-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="you@yourbusiness.com"
          aria-label="Work email"
          aria-invalid={error ? "true" : "false"}
          maxLength={200}
          style={{ width: "100%", boxSizing: "border-box", marginTop: 8, marginBottom: 6, padding: "12px 14px", borderRadius: 10, border: `1px solid ${error ? C.amber : C.line}`, fontSize: 15, outline: "none", background: "#fff", color: C.inkText }}
        />
        {error && <div role="alert" style={{ color: C.amber, fontSize: 13, marginBottom: 8 }}>{error}</div>}

        <button onClick={submit} aria-label="Sign in"
          style={{ width: "100%", marginTop: 14, padding: 13, borderRadius: 10, border: "none", background: C.ink, color: "#fff", fontWeight: 700, fontSize: 15 }}>
          Sign in
        </button>
        <p style={{ color: C.mute, fontSize: 12, marginTop: 18, textAlign: "center" }}>
          Demo only — no real account is created. Sign-in is simulated client-side.
        </p>
      </div>
    </div>
  );
}

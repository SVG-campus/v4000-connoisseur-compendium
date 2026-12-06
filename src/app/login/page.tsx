"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("econ_admin");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) {
        router.push("/");
        router.refresh();
      } else {
        setErr("Invalid username or password.");
      }
    } catch {
      setErr("Network error.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20 }}>
      <form
        onSubmit={onSubmit}
        style={{
          width: "100%",
          maxWidth: 420,
          background: "var(--panel)",
          border: "1px solid var(--border)",
          borderRadius: 12,
          padding: 24,
        }}
      >
        <h1 style={{ margin: "0 0 6px", fontSize: "1.25rem", color: "var(--gold)" }}>
          v4000 Connoisseur Compendium
        </h1>
        <p style={{ margin: "0 0 18px", fontSize: "0.84rem", color: "var(--muted)" }}>
          Private Archive: Prior v*00 Research, 20 Macro &amp; 24 Everyday Luxury Domains, Top 100 Econ &amp; 5-School Schedules
        </p>
        <label style={{ display: "block", fontSize: "0.8rem", color: "var(--muted)", marginBottom: 4 }}>
          Username
        </label>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          style={{
            width: "100%", padding: 10, borderRadius: 8, marginBottom: 12,
            background: "#0c111d", color: "var(--text)", border: "1px solid var(--border)",
          }}
        />
        <label style={{ display: "block", fontSize: "0.8rem", color: "var(--muted)", marginBottom: 4 }}>
          Password
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{
            width: "100%", padding: 10, borderRadius: 8, marginBottom: 14,
            background: "#0c111d", color: "var(--text)", border: "1px solid var(--border)",
          }}
        />
        {err && <div style={{ color: "var(--red)", fontSize: "0.82rem", marginBottom: 10 }}>{err}</div>}
        <button
          type="submit"
          disabled={busy}
          style={{
            width: "100%", padding: 10, borderRadius: 8, border: "none",
            background: "var(--gold)", color: "#111", fontWeight: 700, fontSize: "0.92rem",
          }}
        >
          {busy ? "Signing in..." : "Enter Private Compendium"}
        </button>
      </form>
    </div>
  );
}

"use client";

import React, { useEffect, useMemo, useState } from "react";
import rawData from "@/data/compendium_data.json";

type TabKey = "lifestyle" | "gaps" | "mundane" | "sanctuaries" | "economics" | "schedules";

interface CustomEntry {
  id: string;
  domain: string;
  title: string;
  tier: string;
  notes: string;
  createdAt: string;
}

const STORAGE_KEY = "aw_v4000_compendium_custom_entries_v1";

export default function CompendiumApp() {
  const [tab, setTab] = useState<TabKey>("lifestyle");
  const [search, setSearch] = useState("");
  const [selectedPriorId, setSelectedPriorId] = useState<string>(rawData.prior_archived_domains[0]?.id ?? "PRIOR-01");
  const [selectedSchool, setSelectedSchool] = useState<string>(rawData.school_schedules[0]?.school ?? "Columbia University (GS)");
  const [clusterFilter, setClusterFilter] = useState<string>("all");
  const [customEntries, setCustomEntries] = useState<CustomEntry[]>([]);
  const [newDomain, setNewDomain] = useState("Private Aviation & Jumbo Jets");
  const [newTitle, setNewTitle] = useState("");
  const [newTier, setNewTier] = useState("Apex Tier");
  const [newNotes, setNewNotes] = useState("");
  const [domainNotes, setDomainNotes] = useState<Record<string, string>>({});
  const [saveMsg, setSaveMsg] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        if (res.ok) {
          const d = await res.json();
          setCustomEntries(d.customEntries || []);
          setDomainNotes(d.domainNotes || {});
          return;
        }
      } catch {
        // fallback to local
      }
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) setCustomEntries(JSON.parse(saved));
      } catch {
        // ignore storage errors
      }
    })();
  }, []);

  const persistState = async (nextEntries: CustomEntry[], nextNotes: Record<string, string>) => {
    setCustomEntries(nextEntries);
    setDomainNotes(nextNotes);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextEntries));
    } catch {
      // ignore
    }
    try {
      setSaveMsg("Saving...");
      const res = await fetch("/api/state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customEntries: nextEntries, domainNotes: nextNotes }),
      });
      setSaveMsg(res.ok ? "Saved privately" : "Saved locally");
    } catch {
      setSaveMsg("Saved locally");
    }
  };

  const saveEntries = (next: CustomEntry[]) => {
    void persistState(next, domainNotes);
  };

  const addCustomEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item: CustomEntry = {
      id: `USER-${Date.now()}`,
      domain: newDomain.trim() || "Custom Domain",
      title: newTitle.trim(),
      tier: newTier,
      notes: newNotes.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    saveEntries([item, ...customEntries]);
    setNewTitle("");
    setNewNotes("");
  };

  const removeCustomEntry = (id: string) => {
    saveEntries(customEntries.filter((c) => c.id !== id));
  };

  const exportCompendiumJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      meta: rawData.meta,
      customEntries,
      gapFillDomains: rawData.lifestyle_gap_fill_20,
      mundaneLuxuryDomains: rawData.mundane_luxury_domains ?? [],
      priorDomainsCount: rawData.prior_archived_domains.length,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "axiomweave_v4000_compendium_export.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const activePrior = useMemo(
    () => rawData.prior_archived_domains.find((d) => d.id === selectedPriorId) ?? rawData.prior_archived_domains[0],
    [selectedPriorId]
  );

  const filteredPriorItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const items = activePrior?.items ?? [];
    if (!q) return items;
    return items.filter((item: unknown) => JSON.stringify(item).toLowerCase().includes(q));
  }, [activePrior, search]);

  const filteredGaps = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rawData.lifestyle_gap_fill_20;
    return rawData.lifestyle_gap_fill_20.filter((g) => JSON.stringify(g).toLowerCase().includes(q));
  }, [search]);

  const filteredMundane = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = rawData.mundane_luxury_domains ?? [];
    if (!q) return list;
    return list.filter((m) => JSON.stringify(m).toLowerCase().includes(q));
  }, [search]);

  const filteredTopics = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rawData.top_100_frontier_topics.filter((t) => {
      if (clusterFilter !== "all" && String(t.cluster) !== clusterFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.thought_leaders.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q)
      );
    });
  }, [search, clusterFilter]);

  const activeSchool = useMemo(
    () => rawData.school_schedules.find((s) => s.school === selectedSchool) ?? rawData.school_schedules[0],
    [selectedSchool]
  );

  const rec = rawData.meta.runpod_gpu_receipt;
  const metrics = rawData.meta.training_metrics;

  return (
    <div style={{ maxWidth: 1320, margin: "0 auto", padding: "24px 20px 64px" }}>
      {/* Header */}
      <header
        style={{
          background: "linear-gradient(135deg, #111b2e 0%, #192642 100%)",
          border: "1px solid var(--border)",
          borderRadius: 14,
          padding: "22px 24px",
          marginBottom: 20,
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 16, alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 12, letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 700, textTransform: "uppercase" }}>
              AxiomWeave {rawData.meta.system_tag}
            </div>
            <h1 style={{ margin: "6px 0 4px", fontSize: 26, fontWeight: 800 }}>
              v4000 Connoisseur Compendium, Top 100 Economics & 5-School Optimizer
            </h1>
            <p style={{ margin: 0, color: "var(--muted)", fontSize: 14 }}>
              Trained on RunPod {rec.gpu_hardware} (Pod {rec.pod_id}) • DEQ Contraction Residual:{" "}
              <strong style={{ color: "var(--green)" }}>{metrics.deq_contraction_residual}</strong> • Loss:{" "}
              <strong>{metrics.final_loss}</strong> • Ruin:{" "}
              <strong style={{ color: "var(--green)" }}>{metrics.hjb_ruin_probability}%</strong> • Active Pods:{" "}
              <strong>{rec.telemetry_after.active_pods}</strong>
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            {saveMsg && <span style={{ fontSize: 12, color: "var(--green)" }}>{saveMsg}</span>}
            <button
              onClick={exportCompendiumJson}
              style={{
                background: "var(--panel2)",
                color: "var(--text)",
                border: "1px solid var(--border)",
                padding: "9px 14px",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              Export Updated JSON
            </button>
            <button
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                window.location.href = "/login";
              }}
              style={{
                background: "#1c2438",
                color: "var(--text)",
                border: "1px solid var(--border)",
                padding: "9px 14px",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Navigation Tabs + Search */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 18, alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {(
              [
                ["lifestyle", `Prior v*00 Archive (${rawData.prior_archived_domains.length} Canons)`],
                ["gaps", "20 Macro Luxury Gaps (Jets, Dining, Spas, Museums)"],
                ["mundane", `24 Everyday Luxury Rituals (Toothpaste, Wipes, PJs...)`],
                ["sanctuaries", `Sanctuaries, 20 Churches, 20 Clubs & 5 Wardrobes`],
                ["economics", "Top 100 Frontier Economics + 6-Stage Plan"],
                ["schedules", "5-School Shortest SIEPR / Fed + BioE Schedules"],
              ] as [TabKey, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                style={{
                  background: tab === k ? "var(--gold)" : "var(--panel2)",
                  color: tab === k ? "#0a0f1c" : "var(--text)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  padding: "9px 14px",
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter toothpaste, wipes, PJs, equations, professors, restaurants, cars..."
            style={{
              background: "var(--bg)",
              color: "var(--text)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              padding: "9px 12px",
              minWidth: 300,
              fontSize: 13,
            }}
          />
        </div>
      </header>

      {/* TAB 1: PRIOR LIFESTYLE ARCHIVE */}
      {tab === "lifestyle" && (
        <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 18 }}>
          <aside style={{ background: "var(--panel)", border: "1px solid var(--border)", borderRadius: 12, padding: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--gold)", marginBottom: 10, textTransform: "uppercase" }}>
              Researched Canons (Last 1–2 Mos)
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {rawData.prior_archived_domains.map((dom) => (
                <button
                  key={dom.id}
                  onClick={() => setSelectedPriorId(dom.id)}
                  style={{
                    textAlign: "left",
                    padding: "10px 12px",
                    borderRadius: 8,
                    background: selectedPriorId === dom.id ? "var(--panel2)" : "transparent",
                    border: selectedPriorId === dom.id ? "1px solid var(--gold)" : "1px solid var(--border)",
                    color: "var(--text)",
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{dom.title}</div>
                  <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 3 }}>
                    {dom.count} entries • {dom.tag}
                  </div>
                </button>
              ))}
            </div>
          </aside>

          <main style={{ background: "var(--panel)", border: "1px solid var(--border)", borderRadius: 12, padding: 18 }}>
            <div style={{ marginBottom: 14, borderBottom: "1px solid var(--border)", paddingBottom: 12 }}>
              <div style={{ fontSize: 11, color: "var(--gold)", fontWeight: 700 }}>{activePrior.tag}</div>
              <h2 style={{ margin: "4px 0", fontSize: 20 }}>{activePrior.title}</h2>
              <div style={{ fontSize: 13, color: "var(--green)" }}>Apex Champion: {activePrior.champion}</div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 10, maxHeight: 680, overflowY: "auto" }}>
              {filteredPriorItems.map((item: Record<string, unknown>, idx: number) => (
                <div
                  key={idx}
                  style={{
                    background: "var(--panel2)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    padding: "10px 12px",
                    fontSize: 13,
                  }}
                >
                  <div style={{ fontWeight: 700, color: "var(--text)" }}>
                    {String(item.rank ?? item.index ?? item.id ?? idx + 1)}.{" "}
                    {String(item.name ?? item.article ?? item.title ?? item.era ?? item.category ?? "")}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                    {Object.entries(item)
                      .filter(([k]) => !["rank", "index", "id", "name", "article", "title", "formula"].includes(k))
                      .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(" | ") : String(v)}`)
                      .join(" • ")}
                  </div>
                </div>
              ))}
            </div>
          </main>
        </div>
      )}

      {/* TAB 2: V4000 20 GAP-FILL DOMAINS + LIVE UPDATES */}
      {tab === "gaps" && (
        <div style={{ display: "grid", gap: 18 }}>
          {/* Add custom entry form */}
          <form
            onSubmit={addCustomEntry}
            style={{
              background: "var(--panel)",
              border: "1px solid var(--gold)",
              borderRadius: 12,
              padding: 16,
              display: "grid",
              gridTemplateColumns: "1fr 1.2fr 160px 1.2fr auto",
              gap: 10,
              alignItems: "center",
            }}
          >
            <select
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
              style={{ background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 8, padding: "9px 10px", fontSize: 13 }}
            >
              {rawData.lifestyle_gap_fill_20.map((g) => (
                <option key={g.id} value={g.name}>
                  {g.id}: {g.name.slice(0, 36)}
                </option>
              ))}
              {(rawData.mundane_luxury_domains ?? []).map((m) => (
                <option key={m.id} value={m.name}>
                  {m.id}: {m.name.slice(0, 36)}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Add new destination, jet, restaurant, spa, artwork..."
              style={{ background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 8, padding: "9px 10px", fontSize: 13 }}
            />
            <select
              value={newTier}
              onChange={(e) => setNewTier(e.target.value)}
              style={{ background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 8, padding: "9px 10px", fontSize: 13 }}
            >
              <option value="Tier 0 ($0-Low)">Tier 0 ($0–Low)</option>
              <option value="Mid Craft">Mid Craft</option>
              <option value="Apex Tier">Apex Tier</option>
            </select>
            <input
              type="text"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="Personal notes / target city / cost..."
              style={{ background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 8, padding: "9px 10px", fontSize: 13 }}
            />
            <button
              type="submit"
              style={{ background: "var(--gold)", color: "#0a0f1c", border: "none", borderRadius: 8, padding: "9px 16px", fontWeight: 800, fontSize: 13 }}
            >
              + Add to Compendium
            </button>
          </form>

          {customEntries.length > 0 && (
            <section style={{ background: "var(--panel)", border: "1px solid var(--green)", borderRadius: 12, padding: 16 }}>
              <h3 style={{ margin: "0 0 10px", fontSize: 16, color: "var(--green)" }}>Your Saved Custom Compendium Additions ({customEntries.length})</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 10 }}>
                {customEntries.map((ce) => (
                  <div key={ce.id} style={{ background: "var(--panel2)", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: 14 }}>{ce.title}</strong>
                      <button onClick={() => removeCustomEntry(ce.id)} style={{ background: "transparent", border: "none", color: "var(--red)", fontSize: 12 }}>
                        Remove
                      </button>
                    </div>
                    <div style={{ fontSize: 12, color: "var(--gold)", marginTop: 2 }}>{ce.domain} • {ce.tier}</div>
                    {ce.notes && <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>{ce.notes}</div>}
                  </div>
                ))}
              </div>
            </section>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))", gap: 12 }}>
            {filteredGaps.map((g) => (
              <div key={g.id} style={{ background: "var(--panel)", border: "1px solid var(--border)", borderRadius: 10, padding: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--gold)", fontWeight: 700 }}>
                  <span>#{g.rank} • {g.id} • {g.pillar}</span>
                  <span>v4000: {g.v4000_priority.toFixed(4)}</span>
                </div>
                <h3 style={{ margin: "6px 0 8px", fontSize: 16 }}>{g.name}</h3>
                <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>
                  <strong style={{ color: "var(--green)" }}>Tier 0 / Today:</strong> {g.tier0}
                </div>
                <div style={{ fontSize: 12, color: "var(--text)" }}>
                  <strong style={{ color: "var(--accent)" }}>Apex Zenith:</strong> {g.tier_apex}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2B: MUNDANE EVERYDAY LUXURY & TACTILE RITUALS (24 DOMAINS) */}
      {tab === "mundane" && (
        <div style={{ display: "grid", gap: 18 }}>
          <div style={{ background: "#0e1726", border: "1px solid var(--gold)", borderRadius: 12, padding: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "var(--gold)", textTransform: "uppercase" }}>
              AxiomWeave v4000 Track D — Mundane Everyday Luxury &amp; Daily Tactile Rituals (24 Domains)
            </div>
            <p style={{ margin: "6px 0 0", fontSize: 14, color: "var(--muted)" }}>
              High-frequency everyday touchpoints ranked on RunPod RTX 4090 by biomaterial purity, sensory lift, cost-per-use longevity, and HJB budget safety:
              covering <strong style={{ color: "var(--text)" }}>luxury toothpaste (nano-hydroxyapatite), wet wipes &amp; washlets, pajamas (Grade 6A silk &amp; Sea Island cotton), towels, sheets, hand wash, pens, pantry staples, and more.</strong>
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(390px, 1fr))", gap: 14 }}>
            {filteredMundane.map((m) => (
              <div key={m.id} style={{ background: "var(--panel)", border: "1px solid var(--border)", borderRadius: 10, padding: 15 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--gold)", fontWeight: 700 }}>
                  <span>#{m.rank} • {m.id} • {m.ritual}</span>
                  <span>v4000: {m.v4000_priority.toFixed(4)}</span>
                </div>
                <h3 style={{ margin: "6px 0 8px", fontSize: 16 }}>{m.name}</h3>
                <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 5 }}>
                  <strong style={{ color: "var(--green)" }}>Tier 0 / Daily Practical:</strong> {m.tier0}
                </div>
                <div style={{ fontSize: 12, color: "var(--text)", marginBottom: 5 }}>
                  <strong style={{ color: "var(--gold)" }}>Mid-Craft Atelier:</strong> {m.mid_craft}
                </div>
                <div style={{ fontSize: 12, color: "var(--text)", marginBottom: 7 }}>
                  <strong style={{ color: "var(--accent)" }}>Apex Zenith:</strong> {m.tier_apex}
                </div>
                <div style={{ fontSize: 11.5, color: "var(--muted)", borderTop: "1px solid var(--border)", paddingTop: 6 }}>
                  <strong>Science / Material Rationale:</strong> {m.formula_rationale}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2C: SCHOOL NEIGHBORHOODS, TOP 10 GLOBAL CITIES + 20 CHURCHES + 20 CLUBS + 5 WARDROBES */}
      {tab === "sanctuaries" && (
        <div style={{ display: "grid", gap: 22 }}>
          <section>
            <h2 style={{ margin: "0 0 10px", color: "var(--gold)", fontSize: 19 }}>5 Transfer Schools — Unlimited-Budget Study Neighborhoods</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))", gap: 12 }}>
              {(rawData.school_neighborhoods_5 ?? []).filter((s) => !search.trim() || JSON.stringify(s).toLowerCase().includes(search.toLowerCase())).map((s) => (
                <div key={s.id} style={{ background: "var(--panel)", border: "1px solid var(--border)", borderRadius: 10, padding: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--gold)", fontWeight: 700 }}>
                    <span>#{s.rank} • {s.school}</span>
                    <span>v4000: {s.v4000_score.toFixed(4)}</span>
                  </div>
                  <h3 style={{ margin: "6px 0", fontSize: 15.5 }}>{s.primary_neighborhood}</h3>
                  <div style={{ fontSize: 12.5, color: "var(--accent)", marginBottom: 4 }}>{s.walk_commute}</div>
                  <div style={{ fontSize: 12.5, color: "var(--muted)" }}>{s.why_best}</div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 style={{ margin: "0 0 10px", color: "var(--gold)", fontSize: 19 }}>Top 10 Global Cities, Micro-Neighborhoods, 20 Churches &amp; 20 Clubs / Non-Profits</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(420px, 1fr))", gap: 12 }}>
              {(rawData.global_sanctuaries_10 ?? []).filter((g) => !search.trim() || JSON.stringify(g).toLowerCase().includes(search.toLowerCase())).map((g) => (
                <div key={g.id} style={{ background: "var(--panel)", border: "1px solid var(--border)", borderRadius: 10, padding: 15 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--gold)", fontWeight: 700 }}>
                    <span>#{g.rank} • {g.city}</span>
                    <span>v4000: {g.v4000_score.toFixed(4)}</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 15, margin: "6px 0" }}>{g.neighborhood}</div>
                  <div style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 8 }}>{g.why_live_here}</div>
                  <div style={{ fontSize: 12, marginBottom: 6 }}>
                    <strong style={{ color: "var(--green)" }}>2 Nearby Historic Churches:</strong>
                    <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>{g.churches.map((c: string, i: number) => <li key={i}>{c}</li>)}</ul>
                  </div>
                  <div style={{ fontSize: 12 }}>
                    <strong style={{ color: "var(--accent)" }}>2 Nearby Clubs, Societies &amp; Non-Profits:</strong>
                    <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>{g.clubs_orgs.map((c: string, i: number) => <li key={i}>{c}</li>)}</ul>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 style={{ margin: "0 0 10px", color: "var(--gold)", fontSize: 19 }}>5 Complete Wardrobes/Outfits + Daily Repeatability Rules</h2>
            <div style={{ display: "grid", gap: 12, marginBottom: 18 }}>
              {(rawData.five_outfits_canon ?? []).map((f) => (
                <div key={f.id} style={{ background: "var(--panel)", border: "1px solid var(--border)", borderRadius: 10, padding: 15 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--gold)", fontWeight: 700 }}>
                    <span>#{f.rank} • {f.id}</span>
                    <span>v4000: {f.v4000_score.toFixed(4)}</span>
                  </div>
                  <h3 style={{ margin: "6px 0", fontSize: 16.5 }}>{f.outfit_name}</h3>
                  <div style={{ fontSize: 12.5, color: "var(--green)", marginBottom: 8 }}><strong>Repeatability &amp; Care Rule:</strong> {f.repeatability_rule}</div>
                  <ul style={{ margin: "0 0 8px", paddingLeft: 18, fontSize: 13 }}>{f.pieces.map((p: string, i: number) => <li key={i}>{p}</li>)}</ul>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 8 }}>
                    {Object.entries(f.optimal_counts).map(([k, v]) => (
                      <div key={k} style={{ background: "var(--panel2)", borderRadius: 8, padding: 8, fontSize: 12 }}>
                        <strong style={{ color: "var(--accent)" }}>{k}:</strong> {String(v)}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ background: "var(--panel)", border: "1px solid var(--gold)", borderRadius: 12, padding: 15 }}>
              <h3 style={{ margin: "0 0 10px", color: "var(--gold)", fontSize: 16 }}>Master Primary + Backup Wardrobe Unit Matrix</h3>
              <div style={{ display: "grid", gap: 8 }}>
                {(rawData.wardrobe_quantity_matrix ?? []).map((w, idx) => (
                  <div key={idx} style={{ background: "var(--panel2)", borderRadius: 8, padding: 10, fontSize: 12.5 }}>
                    <strong>{w.item}</strong> — <span style={{ color: "var(--green)" }}>{w.total}</span> ({w.primary_qty} + {w.backup_qty}) • <span style={{ color: "var(--muted)" }}>{w.repeat_rule}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: TOP 100 FRONTIER ECONOMICS & STAGE PUBLISHING ROADMAP */}
      {tab === "economics" && (
        <div style={{ display: "grid", gap: 18 }}>
          {/* Honest Empirical C3 Audit Callout */}
          <div style={{ background: "#1b1620", border: "1px solid var(--red)", borderRadius: 12, padding: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "var(--red)", textTransform: "uppercase" }}>
              v4000 Honest Empirical Audit on Paper 01 (&ldquo;Sheaf Cohomology &amp; DML for Financial Crisis Early Warning&rdquo;)
            </div>
            <p style={{ margin: "6px 0 0", fontSize: 14, color: "var(--text)" }}>
              {rawData.meta.honest_empirical_c3_revision.v4000_verdict}
            </p>
          </div>

          {/* 6-Stage Publishing Roadmap */}
          <section style={{ background: "var(--panel)", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 18, color: "var(--gold)" }}>Stage-by-Stage Publishing & Outreach Roadmap</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))", gap: 12 }}>
              {rawData.stage_publishing_roadmap.map((st, idx) => (
                <div key={idx} style={{ background: "var(--panel2)", border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--accent)" }}>{st.stage}</div>
                  <div style={{ fontSize: 14, fontWeight: 700, margin: "4px 0" }}>{st.paper_id}: {st.title}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>{st.target}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Top 100 Ranked Filter & Table */}
          <section style={{ background: "var(--panel)", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 14, alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: 18 }}>Top 100 Frontier Economics Problems (Showing {filteredTopics.length})</h2>
              <select
                value={clusterFilter}
                onChange={(e) => setClusterFilter(e.target.value)}
                style={{ background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 12px", fontSize: 13 }}
              >
                <option value="all">All 10 Frontier Clusters (100 Topics)</option>
                <option value="0">1. AI-Era Econometrics & Causal Inference</option>
                <option value="1">2. Macro-Finance, NBFI Contagion & Crisis Early Warning</option>
                <option value="2">3. AI Macroeconomics, Compute & Endogenous Growth</option>
                <option value="3">4. Bioeconomics, Cellular Longevity & BioE Health Markets</option>
                <option value="4">5. Sovereign Debt & Monetary Architecture</option>
                <option value="5">6. Mechanism Design & Topos Compute Auctions</option>
                <option value="6">7. Forced Migration & Refugee Human Capital</option>
                <option value="7">8. Empirical Asset Pricing & L3 LOB Microstructure</option>
                <option value="8">9. Climate-Energy Transition & Grid HJB Control</option>
                <option value="9">10. Civilizational Solvency & Intergenerational Growth</option>
              </select>
            </div>
            <div style={{ display: "grid", gap: 10, maxHeight: 740, overflowY: "auto" }}>
              {filteredTopics.map((t) => (
                <div key={t.id} style={{ background: "var(--panel2)", border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                    <strong style={{ fontSize: 15 }}>
                      #{t.rank} [{t.id}] {t.title}
                    </strong>
                    <span style={{ color: "var(--gold)", fontWeight: 700, fontSize: 13 }}>
                      v4000={t.v4000_utility.toFixed(5)} | HJB Safe={t.hjb_safety.toFixed(3)}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--accent)", marginTop: 4 }}>
                    Thought Leaders: {t.thought_leaders} • Fit: {t.stage_fit}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>{t.honest_empirical_note}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: 5-SCHOOL SHORTEST-OPTIMAL SCHEDULES */}
      {tab === "schedules" && (
        <div style={{ display: "grid", gap: 18 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {rawData.school_schedules.map((sc) => (
              <button
                key={sc.school}
                onClick={() => setSelectedSchool(sc.school)}
                style={{
                  background: selectedSchool === sc.school ? "var(--gold)" : "var(--panel)",
                  color: selectedSchool === sc.school ? "#0a0f1c" : "var(--text)",
                  border: "1px solid var(--border)",
                  borderRadius: 10,
                  padding: "10px 14px",
                  fontWeight: 700,
                  fontSize: 13,
                }}
              >
                {sc.school} ({sc.duration_short.split(" (")[0]}) • {sc.v4000_score.toFixed(4)}
              </button>
            ))}
          </div>

          <section style={{ background: "var(--panel)", border: "1px solid var(--border)", borderRadius: 12, padding: 18 }}>
            <h2 style={{ margin: "0 0 6px", fontSize: 22 }}>{activeSchool.school}</h2>
            <div style={{ color: "var(--green)", fontWeight: 700, fontSize: 14, marginBottom: 12 }}>
              Optimal Shortest Duration: {activeSchool.duration_short} ({activeSchool.time_saved} vs Gemini {activeSchool.gemini_baseline})
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: 12, marginBottom: 16 }}>
              <div style={{ background: "var(--panel2)", padding: 12, borderRadius: 8, border: "1px solid var(--border)", fontSize: 13 }}>
                <strong style={{ color: "var(--gold)" }}>Credit &amp; Residency Math:</strong>
                <div style={{ color: "var(--muted)", marginTop: 4 }}>{activeSchool.residency_math}</div>
              </div>
              <div style={{ background: "var(--panel2)", padding: 12, borderRadius: 8, border: "1px solid var(--border)", fontSize: 13 }}>
                <strong style={{ color: "var(--gold)" }}>Math 2nd Major vs Minor Verdict:</strong>
                <div style={{ color: "var(--muted)", marginTop: 4 }}>{activeSchool.math_major_verdict}</div>
              </div>
              <div style={{ background: "var(--panel2)", padding: 12, borderRadius: 8, border: "1px solid var(--border)", fontSize: 13 }}>
                <strong style={{ color: "var(--accent)" }}>Stanford MS BioE (Grad Auth) Prereqs:</strong>
                <div style={{ color: "var(--muted)", marginTop: 4 }}>{activeSchool.bioe_prereq_strategy}</div>
              </div>
              <div style={{ background: "var(--panel2)", padding: 12, borderRadius: 8, border: "1px solid var(--border)", fontSize: 13 }}>
                <strong style={{ color: "var(--green)" }}>SV Academy SDR Deferral Strategy:</strong>
                <div style={{ color: "var(--muted)", marginTop: 4 }}>{activeSchool.sv_academy_deferral}</div>
              </div>
            </div>

            <div style={{ background: "#0e1726", padding: 12, borderRadius: 8, border: "1px solid var(--border)", marginBottom: 16, fontSize: 13 }}>
              <strong style={{ color: "var(--gold)" }}>Target Faculty, Paid RA Labs &amp; Pre-Matriculation Outreach:</strong>
              <div style={{ marginTop: 4 }}>Faculty: {activeSchool.faculty_ra_lor.faculty.join(" • ")}</div>
              <div style={{ color: "var(--muted)", marginTop: 3 }}>RA Labs: {activeSchool.faculty_ra_lor.ra_labs}</div>
              <div style={{ color: "var(--accent)", marginTop: 3 }}>Outreach: {activeSchool.faculty_ra_lor.pre_matric_outreach}</div>
            </div>

            <div style={{ display: "grid", gap: 10 }}>
              {activeSchool.terms.map((tm, idx) => (
                <div key={idx} style={{ background: "var(--panel2)", border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, color: "var(--gold)", marginBottom: 6 }}>
                    <span>{tm.term}</span>
                    <span>{tm.credits}</span>
                  </div>
                  <div style={{ display: "grid", gap: 6 }}>
                    {tm.courses.map((c, ci) => (
                      <div key={ci} style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, fontSize: 13, borderTop: "1px solid #22304c", paddingTop: 5 }}>
                        <strong>
                          {c.code}{" "}
                          {c.bioe && (
                            <span style={{ fontSize: 11, background: "#064e3b", color: "#6ee7b7", padding: "1px 6px", borderRadius: 4, marginLeft: 6 }}>
                              BioE Prereq
                            </span>
                          )}
                        </strong>
                        <span style={{ color: "var(--muted)" }}>{c.role}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

"use client";

import { useState, useEffect, useCallback } from "react";

interface Listing {
  retailer: string;
  price: number;
  currency: string;
  discount_pct: number;
  url: string;
  in_stock: boolean;
  size_note: string;
  trusted: boolean;
}

interface SearchResult {
  rrp: number;
  rrp_currency: string;
  rrp_source: string;
  rrp_note?: string;
  listings: Listing[];
  not_found: boolean;
  not_found_note?: string;
  checkedAt: string;
}

interface WatchlistItem {
  id: string;
  item: string;
  size: string;
  threshold: number;
  email: string;
  addedAt: string;
  lastChecked?: string;
  lastResult?: SearchResult | null;
  status: "watching" | "found" | "not_found";
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(h / 24);
  if (d > 0) return `${d}d ago`;
  if (h > 0) return `${h}h ago`;
  return "just now";
}

function ItemCard({
  item,
  onRemove,
  onSearch,
}: {
  item: WatchlistItem;
  onRemove: (id: string) => void;
  onSearch: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [searching, setSearching] = useState(false);

  const handleSearch = async () => {
    setSearching(true);
    await onSearch(item.id);
    setSearching(false);
    setExpanded(true);
  };

  const result = item.lastResult;
  const matches = result?.listings?.filter(
    (l) => l.discount_pct >= item.threshold
  ) ?? [];
  const best = result?.listings?.sort((a, b) => b.discount_pct - a.discount_pct)[0];

  const statusColor =
    item.status === "found"
      ? { bg: "#f0fdf4", border: "#bbf7d0", dot: "#16a34a" }
      : item.status === "not_found"
      ? { bg: "#fefce8", border: "#fde68a", dot: "#d97706" }
      : { bg: "#f9fafb", border: "#e5e7eb", dot: "#9ca3af" };

  return (
    <div
      style={{
        background: "#fff",
        border: `1px solid ${statusColor.border}`,
        borderRadius: 12,
        padding: "16px 20px",
        backgroundColor: statusColor.bg,
      }}
    >
      {/* Header row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: statusColor.dot,
                flexShrink: 0,
              }}
            />
            <span style={{ fontWeight: 500, fontSize: 15, lineHeight: 1.3 }}>
              {item.item}
            </span>
          </div>
          <div style={{ display: "flex", gap: 12, fontSize: 13, color: "#666", flexWrap: "wrap", paddingLeft: 16 }}>
            {item.size && <span>Size {item.size}</span>}
            <span>{item.threshold}% threshold</span>
            <span>{item.email}</span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
          <button
            onClick={handleSearch}
            disabled={searching}
            style={{
              padding: "5px 12px",
              fontSize: 13,
              background: "#111",
              color: "#fff",
              border: "none",
              borderRadius: 6,
              cursor: searching ? "not-allowed" : "pointer",
              opacity: searching ? 0.5 : 1,
            }}
          >
            {searching ? "Searching…" : "Search now"}
          </button>
          <button
            onClick={() => onRemove(item.id)}
            style={{
              padding: "5px 10px",
              fontSize: 13,
              background: "transparent",
              color: "#999",
              border: "1px solid #e5e7eb",
              borderRadius: 6,
              cursor: "pointer",
            }}
          >
            Remove
          </button>
        </div>
      </div>

      {/* Last checked */}
      {item.lastChecked && (
        <div style={{ fontSize: 12, color: "#999", marginTop: 8, paddingLeft: 16 }}>
          Last checked {timeAgo(item.lastChecked)}
          {best && !result?.not_found && (
            <span>
              {" · "}
              Best found:{" "}
              <span style={{ color: matches.length > 0 ? "#16a34a" : "#666", fontWeight: 500 }}>
                {best.discount_pct}% off
              </span>{" "}
              at {best.retailer}
            </span>
          )}
          {result?.not_found && <span> · Not found</span>}
        </div>
      )}

      {/* Match alert */}
      {item.status === "found" && matches.length > 0 && (
        <div
          style={{
            marginTop: 12,
            background: "#dcfce7",
            border: "1px solid #bbf7d0",
            borderRadius: 8,
            padding: "8px 12px",
            fontSize: 13,
            color: "#15803d",
          }}
        >
          {matches.length} listing{matches.length > 1 ? "s" : ""} at {item.threshold}%+ off — notification sent to {item.email}
        </div>
      )}

      {/* Expandable results */}
      {result && !result.not_found && (
        <div style={{ marginTop: 10 }}>
          <button
            onClick={() => setExpanded((e) => !e)}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: 13,
              color: "#666",
              padding: "0 0 0 16px",
              display: "flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <span>{expanded ? "▲" : "▼"}</span>
            {expanded ? "Hide" : "Show"} all listings ({result.listings?.length ?? 0})
          </button>

          {expanded && (
            <div style={{ marginTop: 10 }}>
              <div style={{ fontSize: 12, color: "#888", marginBottom: 8, paddingLeft: 16 }}>
                RRP: {result.rrp_currency}{result.rrp?.toLocaleString()} · {result.rrp_source}
                {result.rrp_note && (
                  <span style={{ color: "#d97706" }}> · {result.rrp_note}</span>
                )}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {[...(result.listings ?? [])]
                  .sort((a, b) => b.discount_pct - a.discount_pct)
                  .map((l, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "8px 12px",
                        background: "#fff",
                        borderRadius: 8,
                        border: l.discount_pct >= item.threshold
                          ? "1px solid #bbf7d0"
                          : "1px solid #f0f0f0",
                        flexWrap: "wrap",
                        gap: 8,
                      }}
                    >
                      <div>
                        <span style={{ fontWeight: 500, fontSize: 13 }}>{l.retailer}</span>
                        {l.trusted && (
                          <span
                            style={{
                              marginLeft: 6,
                              fontSize: 11,
                              background: "#eff6ff",
                              color: "#1d4ed8",
                              padding: "1px 6px",
                              borderRadius: 4,
                            }}
                          >
                            trusted
                          </span>
                        )}
                        <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>
                          {l.in_stock ? "In stock" : "Check site"}
                          {l.size_note && l.size_note !== "unknown" ? ` · ${l.size_note}` : ""}
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ fontSize: 14, fontWeight: 500 }}>
                          {l.currency}{l.price?.toLocaleString()}
                        </span>
                        <span
                          style={{
                            fontSize: 12,
                            fontWeight: 500,
                            padding: "2px 8px",
                            borderRadius: 4,
                            background: l.discount_pct >= item.threshold ? "#dcfce7" : "#f3f4f6",
                            color: l.discount_pct >= item.threshold ? "#16a34a" : "#6b7280",
                          }}
                        >
                          {l.discount_pct}% off
                        </span>
                        {l.url?.startsWith("http") && (
                          <a
                            href={l.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ fontSize: 12, color: "#1d4ed8" }}
                          >
                            View →
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {result?.not_found && (
        <div style={{ fontSize: 13, color: "#d97706", marginTop: 8, paddingLeft: 16 }}>
          Not found: {result.not_found_note || "No listings found across searched retailers."}
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    item: "",
    size: "",
    threshold: "",
    email: "",
  });
  const [error, setError] = useState("");

  const loadItems = useCallback(async () => {
    try {
      const res = await fetch("/api/items");
      const data = await res.json();
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.item || !form.threshold || !form.email) {
      setError("Item name, threshold, and email are required.");
      return;
    }
    setAdding(true);
    setError("");
    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Failed");
      const newItem = await res.json();
      setItems((prev) => [newItem, ...prev]);
      setForm({ item: "", size: "", threshold: "", email: "" });
      setShowForm(false);
    } catch {
      setError("Failed to add item. Please try again.");
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (id: string) => {
    await fetch(`/api/items/${id}`, { method: "DELETE" });
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleSearch = async (id: string) => {
    const res = await fetch(`/api/items/${id}`, { method: "POST" });
    if (res.ok) {
      await loadItems();
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "8px 12px",
    border: "1px solid #e5e7eb",
    borderRadius: 8,
    fontSize: 14,
    background: "#fff",
    outline: "none",
  };

  return (
    <main style={{ maxWidth: 680, margin: "0 auto", padding: "40px 20px" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 600, marginBottom: 4 }}>Price Drop Tracker</h1>
          <p style={{ fontSize: 14, color: "#666" }}>
            {items.length === 0
              ? "No items tracked yet"
              : `Tracking ${items.length} item${items.length > 1 ? "s" : ""} · Daily auto-search at 08:00`}
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          style={{
            padding: "8px 16px",
            background: "#111",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            cursor: "pointer",
            fontSize: 14,
            fontWeight: 500,
          }}
        >
          {showForm ? "Cancel" : "+ Add item"}
        </button>
      </div>

      {/* Add form */}
      {showForm && (
        <form
          onSubmit={handleAdd}
          style={{
            background: "#fff",
            border: "1px solid #e5e7eb",
            borderRadius: 12,
            padding: "20px",
            marginBottom: 24,
          }}
        >
          <div style={{ marginBottom: 12 }}>
            <label style={{ display: "block", fontSize: 12, color: "#666", fontWeight: 500, marginBottom: 4 }}>
              Item name & description
            </label>
            <input
              style={inputStyle}
              placeholder="e.g. Our Legacy Third Cut Blue Tech Wash Denim"
              value={form.item}
              onChange={(e) => setForm((f) => ({ ...f, item: e.target.value }))}
            />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, color: "#666", fontWeight: 500, marginBottom: 4 }}>
                Size (optional)
              </label>
              <input
                style={inputStyle}
                placeholder="e.g. M, 32, UK10"
                value={form.size}
                onChange={(e) => setForm((f) => ({ ...f, size: e.target.value }))}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, color: "#666", fontWeight: 500, marginBottom: 4 }}>
                Discount threshold (%)
              </label>
              <input
                style={inputStyle}
                type="number"
                placeholder="e.g. 30"
                min={1}
                max={90}
                value={form.threshold}
                onChange={(e) => setForm((f) => ({ ...f, threshold: e.target.value }))}
              />
            </div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", fontSize: 12, color: "#666", fontWeight: 500, marginBottom: 4 }}>
              Notification email
            </label>
            <input
              style={inputStyle}
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
          </div>
          {error && (
            <p style={{ fontSize: 13, color: "#dc2626", marginBottom: 12 }}>{error}</p>
          )}
          <button
            type="submit"
            disabled={adding}
            style={{
              width: "100%",
              padding: "10px",
              background: "#111",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              cursor: adding ? "not-allowed" : "pointer",
              fontSize: 14,
              fontWeight: 500,
              opacity: adding ? 0.6 : 1,
            }}
          >
            {adding ? "Adding…" : "Add to watchlist"}
          </button>
        </form>
      )}

      {/* Watchlist */}
      {loading ? (
        <p style={{ color: "#999", fontSize: 14 }}>Loading…</p>
      ) : items.length === 0 && !showForm ? (
        <div
          style={{
            textAlign: "center",
            padding: "60px 20px",
            color: "#999",
            border: "1px dashed #e5e7eb",
            borderRadius: 12,
          }}
        >
          <p style={{ fontSize: 15, marginBottom: 8 }}>Your watchlist is empty</p>
          <p style={{ fontSize: 13 }}>Add an item above to start tracking</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {items.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              onRemove={handleRemove}
              onSearch={handleSearch}
            />
          ))}
        </div>
      )}

      <p style={{ fontSize: 12, color: "#ccc", marginTop: 32, textAlign: "center" }}>
        Searches run automatically every day at 08:00 UTC
      </p>
    </main>
  );
}

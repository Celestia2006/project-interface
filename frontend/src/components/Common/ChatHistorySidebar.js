import React, { useEffect, useState } from "react";
import "./ChatHistorySidebar.css";
import { getScanHistory, deleteScan } from "../../services/api";

/*
  Scan History Sidebar
  - Loads scans from GET /api/scan/history?phone=<phone> (backend already exposes getHistory)
  - Renders a compact list with thumbnail, disease name, confidence, phone and time
  - Supports search, select, view and delete actions
  - Props:
    - phone (optional) — if provided, fetch history only for this phone
    - onSelect(scan) — callback when user clicks a scan to view details
*/
export default function ChatHistorySidebar({
  phone = null,
  onSelect = () => {},
}) {
  const [scans, setScans] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone]);

  async function loadHistory() {
    setLoading(true);
    try {
      const res = await getScanHistory(phone);
      // Expecting { success: true, scans: [...] } from backend
      const items = res && res.scans ? res.scans : [];
      // normalize and sort newest-first
      items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setScans(items);
      setFiltered(items);
    } catch (err) {
      console.error("Failed to load scan history", err);
      setScans([]);
      setFiltered([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!q) return setFiltered(scans);
    const term = q.trim().toLowerCase();
    setFiltered(
      scans.filter((s) => {
        const disease =
          s.result && s.result.disease && s.result.disease.name
            ? s.result.disease.name.toLowerCase()
            : "";
        const phoneField = (s.phone || "").toLowerCase();
        return disease.includes(term) || phoneField.includes(term);
      })
    );
  }, [q, scans]);

  function fmtDate(iso) {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      return d.toLocaleString();
    } catch {
      return iso;
    }
  }

  async function handleDelete(id) {
    if (
      !window.confirm("Delete this scan from history? This cannot be undone.")
    )
      return;
    setDeleting(id);
    try {
      await deleteScan(id);
      // remove locally
      setScans((prev) => prev.filter((s) => s._id !== id));
      setFiltered((prev) => prev.filter((s) => s._id !== id));
    } catch (err) {
      console.error("Delete failed", err);
      alert("Delete failed. Check console.");
    } finally {
      setDeleting(null);
    }
  }

  return (
  <div className="chat-sidebar">
    <div className="chat-header">
      <h3>Scan history</h3>
    </div>

    {/* Search */}
    <input
      className="chs-search"
      type="text"
      placeholder="Search by disease or phone…"
      value={q}
      onChange={(e) => setQ(e.target.value)}
    />

    {/* Content */}
    {loading ? (
      <div className="chs-empty">Loading your scan history…</div>
    ) : filtered.length === 0 ? (
      <div className="chs-empty">
        No scans yet. Scan a plant to see your history here.
      </div>
    ) : (
      <div className="chat-list">
        {filtered.map((scan) => {
          const diseaseName =
            scan.result?.disease?.name || "Unknown disease";
          const scientificName =
            scan.result?.disease?.scientificName || "";
          const confidence =
            scan.result?.disease?.confidence != null
              ? Math.round(scan.result.disease.confidence * 100)
              : null;

          return (
            <div
              key={scan._id}
              className="chs-item"
              onClick={() => onSelect(scan)}
            >
              <div className="chs-thumb">
                {scan.imageUrl && (
                  <img src={scan.imageUrl} alt={diseaseName} />
                )}
              </div>

              <div className="chs-meta">
                <div className="chs-title">
                  <span className="chs-disease">
                    {diseaseName}
                  </span>
                  {confidence !== null && (
                    <span className="chs-badge">
                      {confidence}%
                    </span>
                  )}
                </div>

                {scientificName && (
                  <div className="chs-sub chs-scientific">
                    {scientificName}
                  </div>
                )}

                <div className="chs-sub">
                  <span className="chs-phone">{scan.phone}</span>
                  <span>{fmtDate(scan.createdAt)}</span>
                </div>
              </div>

              <div className="chs-row-actions">
                <button
                  className="chs-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(scan);
                  }}
                >
                  View
                </button>
                <button
                  className="chs-btn chs-delete"
                  disabled={deleting === scan._id}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(scan._id);
                  }}
                >
                  {deleting === scan._id ? "Deleting…" : "Delete"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    )}
  </div>
);
}

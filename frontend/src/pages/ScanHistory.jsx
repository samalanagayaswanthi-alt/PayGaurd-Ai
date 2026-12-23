
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  History,
  Trash2,
  RefreshCw,
  ShieldCheck,
  Search,
  Activity,
  ShieldAlert,
  AlertTriangle,
  CheckCircle,
  FileSearch
} from "lucide-react";

import api from "../services/api";

function ScanHistory() {
  const navigate = useNavigate();

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const loadHistory = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/history/");

      const records = Array.isArray(response.data)
        ? response.data
        : response.data?.history || response.data?.scans || [];

      setHistory(Array.isArray(records) ? records : []);
    } catch (err) {
      console.error("History loading error:", err);

      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Unable to load scan history. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const deleteScan = async (id) => {
    if (!id) return;

    try {
      setError("");
      await api.delete(`/history/${id}`);

      setHistory(previous =>
        previous.filter(item => item._id !== id)
      );
    } catch (err) {
      console.error("Delete history error:", err);

      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Unable to delete this scan."
      );
    }
  };

  // Calculate actual statistics from saved records
  const stats = useMemo(() => {
    const total = history.length;

    const high = history.filter(
      item => item.risk_level?.toLowerCase() === "high"
    ).length;

    const medium = history.filter(
      item => item.risk_level?.toLowerCase() === "medium"
    ).length;

    const low = history.filter(
      item => item.risk_level?.toLowerCase() === "low"
    ).length;

    return { total, high, medium, low };
  }, [history]);

  const scanTypes = useMemo(() => {
    return [
      "All",
      ...new Set(
        history
          .map(item => item.scan_type)
          .filter(Boolean)
      )
    ];
  }, [history]);

  // Search and filter history
  const filteredHistory = useMemo(() => {
    const term = search.trim().toLowerCase();

    return history.filter(item => {
      const input = String(
        item.input ||
        item.result?.decoded_content ||
        ""
      ).toLowerCase();

      const matchesSearch =
        !term ||
        input.includes(term) ||
        String(item.scan_type || "").toLowerCase().includes(term) ||
        String(item.risk_level || "").toLowerCase().includes(term);

      const matchesFilter =
        filter === "All" || item.scan_type === filter;

      return matchesSearch && matchesFilter;
    });
  }, [history, search, filter]);

  const getRiskClass = (level) => {
    const value = String(level || "").toLowerCase();

    if (value === "high") return "history-high";
    if (value === "medium") return "history-medium";
    if (value === "low") return "history-low";

    return "history-low";
  };

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return "Date unavailable";
    }

    return parsed.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short"
    });
  };

  const percentage = (value) => {
    if (!stats.total) return 0;
    return Math.round((value / stats.total) * 100);
  };

  return (
    <div className="history-page">

      <header className="history-header">
        <button
          className="history-back"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft size={18} />
          Dashboard
        </button>

        <div className="history-brand">
          <ShieldCheck size={23} />
          PayGuard AI
        </div>

        <button
          className="history-refresh"
          onClick={loadHistory}
          disabled={loading}
        >
          <RefreshCw
            size={16}
            className={loading ? "history-spinning" : ""}
          />
          Refresh
        </button>
      </header>

      <main className="history-content">

        <div className="history-heading">
          <History size={32} />

          <div>
            <h1>Security Analytics</h1>
            <p>
              Monitor your previous scans and review detected risk indicators.
            </p>
          </div>
        </div>

        {error && (
          <div className="history-error">
            {error}
          </div>
        )}

        {/* STATISTICS */}
        <section className="history-stats">

          <article className="history-stat-card">
            <div className="history-stat-icon">
              <Activity size={21} />
            </div>
            <span>Total Scans</span>
            <strong>{stats.total}</strong>
            <small>Recorded analyses</small>
          </article>

          <article className="history-stat-card">
            <div className="history-stat-icon high-icon">
              <ShieldAlert size={21} />
            </div>
            <span>High Risk</span>
            <strong>{stats.high}</strong>
            <small>Needs immediate attention</small>
          </article>

          <article className="history-stat-card">
            <div className="history-stat-icon medium-icon">
              <AlertTriangle size={21} />
            </div>
            <span>Medium Risk</span>
            <strong>{stats.medium}</strong>
            <small>Requires verification</small>
          </article>

          <article className="history-stat-card">
            <div className="history-stat-icon low-icon">
              <CheckCircle size={21} />
            </div>
            <span>Low Risk</span>
            <strong>{stats.low}</strong>
            <small>No major configured warnings</small>
          </article>

        </section>

        {/* RISK DISTRIBUTION */}
        <section className="history-analytics">

          <div className="history-section-heading">
            <div>
              <h2>Risk Distribution</h2>
              <p>Breakdown of your recorded scan results.</p>
            </div>
            <Activity size={22} />
          </div>

          {loading ? (
            <p>Loading analytics...</p>
          ) : stats.total === 0 ? (
            <p className="history-chart-empty">
              Your risk analytics will appear after your first scan.
            </p>
          ) : (
            <div className="history-chart">

              <div className="history-chart-row">
                <div className="history-chart-label">
                  <span>High Risk</span>
                  <strong>{stats.high} ({percentage(stats.high)}%)</strong>
                </div>
                <div className="history-bar-track">
                  <div
                    className="history-bar high-bar"
                    style={{ width: `${percentage(stats.high)}%` }}
                  />
                </div>
              </div>

              <div className="history-chart-row">
                <div className="history-chart-label">
                  <span>Medium Risk</span>
                  <strong>{stats.medium} ({percentage(stats.medium)}%)</strong>
                </div>
                <div className="history-bar-track">
                  <div
                    className="history-bar medium-bar"
                    style={{ width: `${percentage(stats.medium)}%` }}
                  />
                </div>
              </div>

              <div className="history-chart-row">
                <div className="history-chart-label">
                  <span>Low Risk</span>
                  <strong>{stats.low} ({percentage(stats.low)}%)</strong>
                </div>
                <div className="history-bar-track">
                  <div
                    className="history-bar low-bar"
                    style={{ width: `${percentage(stats.low)}%` }}
                  />
                </div>
              </div>

            </div>
          )}

        </section>

        {/* HISTORY LIST */}
        <section className="history-records">

          <div className="history-section-heading">
            <div>
              <h2>Recent Scan Activity</h2>
              <p>Search and review your previous security scans.</p>
            </div>
            <FileSearch size={22} />
          </div>

          <div className="history-controls">

            <div className="history-search">
              <Search size={18} />

              <input
                type="text"
                placeholder="Search scans, URLs or risk levels..."
                value={search}
                onChange={event => setSearch(event.target.value)}
              />
            </div>

            <select
              value={filter}
              onChange={event => setFilter(event.target.value)}
              className="history-filter"
            >
              {scanTypes.map(type => (
                <option key={type} value={type}>
                  {type === "All" ? "All scan types" : type}
                </option>
              ))}
            </select>

          </div>

          {loading ? (
            <div className="history-empty">
              Loading your scan history...
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="history-empty">
              <History size={40} />
              <h2>
                {history.length === 0
                  ? "No scan history yet"
                  : "No matching scans found"}
              </h2>
              <p>
                {history.length === 0
                  ? "Your completed scans will appear here."
                  : "Try another search or scan-type filter."}
              </p>

              {history.length === 0 && (
                <button onClick={() => navigate("/message-scanner")}>
                  Start your first scan
                </button>
              )}
            </div>
          ) : (
            <div className="history-list">

              {filteredHistory.map(item => (
                <article
                  className="history-card"
                  key={item._id}
                >

                  <div className="history-card-top">

                    <div>
                      <span className="history-type">
                        {item.scan_type || "Security Scan"}
                      </span>

                      <p className="history-date">
                        {formatDate(item.created_at)}
                      </p>
                    </div>

                    <button
                      className="history-delete"
                      onClick={() => deleteScan(item._id)}
                      title="Delete scan"
                      aria-label="Delete scan"
                    >
                      <Trash2 size={17} />
                    </button>

                  </div>

                  <div className="history-card-bottom">

                    <div>
                      <span className="history-label">
                        Risk Score
                      </span>

                      <strong>
                        {Number(item.risk_score) || 0}/100
                      </strong>
                    </div>

                    <span
                      className={`history-risk ${getRiskClass(item.risk_level)}`}
                    >
                      {item.risk_level || "Unknown"}
                    </span>

                  </div>

                  <p className="history-input">
                    {String(
                      item.input ||
                      item.result?.decoded_content ||
                      "No input preview available"
                    )}
                  </p>

                </article>
              ))}

            </div>
          )}

        </section>

        <p className="history-disclaimer">
          Risk scores are automated indicators and do not guarantee that
          a payment, link or QR code is safe or fraudulent.
        </p>

      </main>
    </div>
  );
}

export default ScanHistory;

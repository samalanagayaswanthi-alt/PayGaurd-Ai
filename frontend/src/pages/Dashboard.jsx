
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";

import {
  ShieldCheck,
  LogOut,
  QrCode,
  Link as LinkIcon,
  MessageSquareWarning,
  Activity,
  UserRound,
  ArrowUpRight,
  LockKeyhole,
  History,
  Settings,
  ShieldAlert,
  AlertTriangle,
  CheckCircle,
  Clock3,
  RefreshCw
} from "lucide-react";

import api from "../services/api";

function Dashboard() {
  const navigate = useNavigate();
  const { user } = useOutletContext();

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [error, setError] = useState("");

  const features = [
    {
      title: "Message Detection",
      description:
        "Identify suspicious payment messages, OTP scams and fraud patterns.",
      icon: MessageSquareWarning,
      status: "Available",
      path: "/message-scanner"
    },
    {
      title: "QR Code Analysis",
      description:
        "Inspect QR codes and identify potentially unsafe payment links.",
      icon: QrCode,
      status: "Available",
      path: "/qr-scanner"
    },
    {
      title: "Suspicious Link Detection",
      description:
        "Analyse URLs for phishing indicators and suspicious structures.",
      icon: LinkIcon,
      status: "Available",
      path: "/url-scanner"
    }
  ];

  const loadDashboardHistory = async () => {
    try {
      setHistoryLoading(true);
      setHistoryError("");

      const response = await api.get("/history/");

      const records = Array.isArray(response.data)
        ? response.data
        : response.data?.history || response.data?.scans || [];

      setHistory(Array.isArray(records) ? records : []);

    } catch (err) {
      console.error("Dashboard history error:", err);
      setHistoryError("Scan statistics are currently unavailable.");
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardHistory();
  }, []);

  const stats = useMemo(() => ({
    total: history.length,

    high: history.filter(
      item => item.risk_level?.toLowerCase() === "high"
    ).length,

    medium: history.filter(
      item => item.risk_level?.toLowerCase() === "medium"
    ).length,

    low: history.filter(
      item => item.risk_level?.toLowerCase() === "low"
    ).length
  }), [history]);

  const recentScans = useMemo(() => {
    return [...history]
      .sort(
        (a, b) =>
          new Date(b.created_at || 0) -
          new Date(a.created_at || 0)
      )
      .slice(0, 4);
  }, [history]);

  const getRiskClass = (level) => {
    const value = String(level || "").toLowerCase();

    if (value === "high") return "dashboard-risk-high";
    if (value === "medium") return "dashboard-risk-medium";
    return "dashboard-risk-low";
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

  const handleLogout = async () => {
    try {
      setLogoutLoading(true);
      setError("");

      await api.post("/auth/logout");

      sessionStorage.removeItem("payguard_user");

      navigate("/login", { replace: true });

    } catch (err) {
      console.error("Logout error:", err);
      setError("Logout failed. Please try again.");
      setLogoutLoading(false);
    }
  };

  return (
    <div className="dashboard">

      {/* HEADER */}
      <header className="dashboard-header">

        <div className="brand">
          <ShieldCheck size={30} />
          <span>PayGuard AI</span>
        </div>

        <div className="user-section">

          <button
            className="logout-button"
            onClick={() => navigate("/profile")}
          >
            <UserRound size={17} />
            Profile
          </button>

          <button
            className="logout-button"
            onClick={() => navigate("/settings")}
          >
            <Settings size={17} />
            Settings
          </button>

          <button
            className="logout-button"
            onClick={() => navigate("/scan-history")}
          >
            <History size={17} />
            History
          </button>

          <button
            onClick={handleLogout}
            className="logout-button"
            disabled={logoutLoading}
          >
            <LogOut size={17} />
            {logoutLoading ? "Logging out..." : "Logout"}
          </button>

        </div>
      </header>

      <main className="dashboard-content">

        {/* WELCOME */}
        <section className="welcome-section">

          <p className="eyebrow">
            YOUR PAYMENT SECURITY CENTER
          </p>

          <h1>
            Welcome, {user?.full_name || "User"}!
          </h1>

          <p>
            Analyse suspicious messages, QR codes and links
            before making digital payments.
          </p>

        </section>

        {error && (
          <div className="dashboard-error">
            {error}
          </div>
        )}

        {/* SECURITY BANNER */}
        <section className="security-banner">

          <ShieldCheck size={35} />

          <div>
            <h2>Your digital safety starts here.</h2>

            <p>
              PayGuard AI combines fraud indicators and AI-powered
              explanations to help you make safer payment decisions.
            </p>
          </div>

          <LockKeyhole size={24} />

        </section>

        {/* ANALYTICS */}
        <section className="dashboard-analytics">

          <div className="dashboard-section-title">
            <div>
              <h2>Security Overview</h2>
              <p>Your recorded scan activity.</p>
            </div>

            <button
              className="dashboard-refresh"
              onClick={loadDashboardHistory}
              disabled={historyLoading}
              title="Refresh statistics"
            >
              <RefreshCw size={17} />
            </button>
          </div>

          {historyError && (
            <p className="dashboard-error">{historyError}</p>
          )}

          <div className="dashboard-stat-grid">

            <article className="dashboard-stat-card">
              <Activity size={22} />
              <span>Total Scans</span>
              <strong>
                {historyLoading ? "..." : stats.total}
              </strong>
            </article>

            <article className="dashboard-stat-card">
              <ShieldAlert size={22} className="stat-high" />
              <span>High Risk</span>
              <strong>
                {historyLoading ? "..." : stats.high}
              </strong>
            </article>

            <article className="dashboard-stat-card">
              <AlertTriangle size={22} className="stat-medium" />
              <span>Medium Risk</span>
              <strong>
                {historyLoading ? "..." : stats.medium}
              </strong>
            </article>

            <article className="dashboard-stat-card">
              <CheckCircle size={22} className="stat-low" />
              <span>Low Risk</span>
              <strong>
                {historyLoading ? "..." : stats.low}
              </strong>
            </article>

          </div>

        </section>

        {/* SECURITY TOOLS */}
        <section className="feature-section">

          <div className="feature-heading">
            <div>
              <h2>Security Analysis Tools</h2>

              <p>
                Choose a scanner to inspect potential threats.
              </p>
            </div>
          </div>

          <div className="feature-grid">

            {features.map(feature => {
              const Icon = feature.icon;

              return (
                <button
                  key={feature.title}
                  type="button"
                  className="feature-card feature-active"
                  onClick={() => navigate(feature.path)}
                >

                  <div className="feature-icon">
                    <Icon size={29} />
                  </div>

                  <div className="feature-status">
                    <span className="available-status">
                      {feature.status}
                    </span>
                  </div>

                  <h3>{feature.title}</h3>

                  <p>{feature.description}</p>

                  <span className="feature-action">
                    Open Scanner
                    <ArrowUpRight size={16} />
                  </span>

                </button>
              );
            })}

          </div>

        </section>

        {/* RECENT ACTIVITY */}
        <section className="dashboard-recent">

          <div className="dashboard-section-title">
            <div>
              <h2>Recent Security Activity</h2>
              <p>Your latest recorded analyses.</p>
            </div>

            <button
              className="dashboard-view-all"
              onClick={() => navigate("/scan-history")}
            >
              View All
              <ArrowUpRight size={16} />
            </button>
          </div>

          {historyLoading ? (
            <p className="dashboard-no-activity">
              Loading recent activity...
            </p>
          ) : recentScans.length === 0 ? (
            <div className="dashboard-no-activity">
              <Clock3 size={27} />
              <h3>No recent scans</h3>
              <p>Your completed scans will appear here.</p>
            </div>
          ) : (
            <div className="dashboard-recent-list">

              {recentScans.map(item => (
                <article
                  className="dashboard-recent-item"
                  key={item._id}
                >

                  <div className="dashboard-recent-info">
                    <strong>
                      {item.scan_type || "Security Scan"}
                    </strong>

                    <span>
                      {formatDate(item.created_at)}
                    </span>
                  </div>

                  <div className="dashboard-recent-score">
                    <strong>
                      {Number(item.risk_score) || 0}/100
                    </strong>

                    <span className={getRiskClass(item.risk_level)}>
                      {item.risk_level || "Unknown"}
                    </span>
                  </div>

                </article>
              ))}

            </div>
          )}

        </section>

        {/* FOOTER */}
        <footer className="dashboard-footer">

          <ShieldCheck size={17} />

          <span>
            PayGuard AI | Intelligent UPI Fraud Prevention System
          </span>

        </footer>

      </main>
    </div>
  );
}

export default Dashboard;


import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ShieldCheck,
  LockKeyhole,
  UserRound,
  LogOut,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import api from "../services/api";

function AccountSecurity() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadAccount = async () => {
      try {
        const response = await api.get("/auth/me");
        setUser(response.data.user || response.data);
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          "Unable to load account information."
        );
      } finally {
        setLoading(false);
      }
    };

    loadAccount();
  }, []);

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
      sessionStorage.removeItem("payguard_user");
      navigate("/login", { replace: true });
    } catch (err) {
      setError("Unable to log out. Please try again.");
    }
  };

  return (
    <div className="profile-page">
      <header className="profile-header">
        <button
          className="profile-back"
          onClick={() => navigate("/settings")}
        >
          <ArrowLeft size={18} /> Settings
        </button>

        <div className="profile-brand">
          <ShieldCheck size={23} /> PayGuard AI
        </div>
      </header>

      <main className="profile-content">
        <div className="profile-title">
          <LockKeyhole size={32} />
          <div>
            <h1>Account Security</h1>
            <p>Review your account protection details.</p>
          </div>
        </div>

        {loading ? (
          <p>Loading security information...</p>
        ) : error ? (
          <p className="scanner-error">{error}</p>
        ) : (
          <>
            <section className="settings-list">
              <div className="settings-item settings-information">
                <CheckCircle size={23} color="#43c98b" />
                <div>
                  <strong>Authentication</strong>
                  <span>
                    Your account is protected by PayGuard AI authentication.
                  </span>
                </div>
              </div>

              <div className="settings-item settings-information">
                <UserRound size={23} />
                <div>
                  <strong>Account Email</strong>
                  <span>{user?.email || "Email unavailable"}</span>
                </div>
              </div>

              <div className="settings-item settings-information">
                <ShieldCheck size={23} color="#43c98b" />
                <div>
                  <strong>Login Session</strong>
                  <span>
                    Your account session is managed using a secure,
                    HTTP-only authentication cookie.
                  </span>
                </div>
              </div>

              <div className="settings-item settings-information">
                <AlertTriangle size={23} color="#f0ad4e" />
                <div>
                  <strong>Security Reminder</strong>
                  <span>
                    Never share your password, OTP or UPI PIN.
                    PayGuard AI will never ask for your UPI PIN.
                  </span>
                </div>
              </div>
            </section>

            <button
              className="settings-item settings-logout"
              onClick={handleLogout}
            >
              <LogOut size={22} />
              <div>
                <strong>Logout from this account</strong>
                <span>End your current login session.</span>
              </div>
            </button>
          </>
        )}
      </main>
    </div>
  );
}

export default AccountSecurity;

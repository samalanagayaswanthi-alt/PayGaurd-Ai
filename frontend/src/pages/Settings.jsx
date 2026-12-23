
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Settings as SettingsIcon,
  UserRound,
  ShieldCheck,
  History,
  LockKeyhole,
  LogOut,
  ChevronRight,
} from "lucide-react";
import api from "../services/api";

function Settings() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
      sessionStorage.removeItem("payguard_user");
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <div className="profile-page">
      <header className="profile-header">
        <button onClick={() => navigate("/dashboard")} className="profile-back">
          <ArrowLeft size={18} /> Dashboard
        </button>

        <div className="profile-brand">
          <ShieldCheck size={23} /> PayGuard AI
        </div>
      </header>

      <main className="profile-content">
        <div className="profile-title">
          <SettingsIcon size={32} />
          <div>
            <h1>Settings</h1>
            <p>Manage your PayGuard AI account.</p>
          </div>
        </div>

        <section className="settings-list">
          <button
            className="settings-item"
            onClick={() => navigate("/profile")}
          >
            <UserRound size={22} />
            <div>
              <strong>Profile Information</strong>
              <span>View and update your name and account details.</span>
            </div>
            <ChevronRight size={19} />
          </button>

          <button
            className="settings-item"
            onClick={() => navigate("/scan-history")}
          >
            <History size={22} />
            <div>
              <strong>Scan History</strong>
              <span>Review and manage previous scan records.</span>
            </div>
            <ChevronRight size={19} />
          </button>

          <button
            className="settings-item"
            onClick={() => navigate("/account-security")}
          >
            <LockKeyhole size={22} />
            <div>
              <strong>Account Security</strong>
              <span>Review your login session and account protection.</span>
            </div>
            <ChevronRight size={19} />
          </button>

          <button
            className="settings-item settings-logout"
            onClick={handleLogout}
          >
            <LogOut size={22} />
            <div>
              <strong>Logout</strong>
              <span>Sign out of your PayGuard AI account.</span>
            </div>
          </button>
        </section>
      </main>
    </div>
  );
}

export default Settings;


import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, UserRound, Mail, ShieldCheck, Save } from "lucide-react";
import api from "../services/api";

function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await api.get("/profile/");
        setUser(response.data.user);
        setFullName(response.data.user.full_name || "");
      } catch (err) {
        setError(
          err.response?.data?.detail || "Unable to load your profile."
        );
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await api.put("/profile/", {
        full_name: fullName.trim(),
      });

      setUser(response.data.user);
      setFullName(response.data.user.full_name);
      setMessage("Your profile has been updated successfully.");

      const storedUser = sessionStorage.getItem("payguard_user");

      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        sessionStorage.setItem(
          "payguard_user",
          JSON.stringify({
            ...parsedUser,
            full_name: response.data.user.full_name,
          })
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to update your profile."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="profile-page"><p>Loading profile...</p></div>;
  }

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
          <UserRound size={32} />
          <div>
            <h1>My Profile</h1>
            <p>Manage your account information.</p>
          </div>
        </div>

        {error && <div className="profile-error">{error}</div>}
        {message && <div className="profile-success">{message}</div>}

        {user && (
          <form className="profile-card" onSubmit={handleSave}>
            <div className="profile-avatar">
              <UserRound size={35} />
            </div>

            <label htmlFor="fullName">Full Name</label>
            <div className="profile-input-wrap">
              <UserRound size={18} />
              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                minLength={2}
                maxLength={80}
                required
              />
            </div>

            <label htmlFor="email">Email Address</label>
            <div className="profile-input-wrap">
              <Mail size={18} />
              <input
                id="email"
                type="email"
                value={user.email || ""}
                readOnly
              />
            </div>

            <p className="profile-note">
              Your email address is displayed from your account and cannot be
              changed here.
            </p>

            <button
              type="submit"
              className="profile-save"
              disabled={saving || !fullName.trim()}
            >
              <Save size={17} />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}

export default Profile;

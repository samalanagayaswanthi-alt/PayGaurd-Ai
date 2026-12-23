
import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";

import api from "./services/api";

import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import MessageScanner from "./pages/MessageScanner";
import URLScanner from "./pages/URLScanner";
import QRScanner from "./pages/QRScanner";
import ScanHistory from "./pages/ScanHistory";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import AccountSecurity from "./pages/AccountSecurity";
import "./App.css";
import "./index.css";

function ProtectedLayout() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const checkLogin = async () => {
      try {
        const response = await api.get("/auth/me");

        if (active) {
          const loggedInUser =
            response.data.user || response.data;

          setUser(loggedInUser);
          sessionStorage.setItem(
            "payguard_user",
            JSON.stringify(loggedInUser)
          );
        }
      } catch (error) {
        if (active) {
          setUser(null);
          sessionStorage.removeItem("payguard_user");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    checkLogin();

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="app-loading">
        <div className="loading-spinner"></div>
        <p>Loading PayGuard AI...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet context={{ user, setUser }} />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* PUBLIC ROUTES */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route path="/login" element={<Login />} />

        <Route path="/signup" element={<Signup />} />

        {/* PROTECTED ROUTES */}
        <Route element={<ProtectedLayout />}>

          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          <Route
            path="/message-scanner"
            element={<MessageScanner />}
          />

          <Route
            path="/url-scanner"
            element={<URLScanner />}
          />

          <Route
            path="/qr-scanner"
            element={<QRScanner />}
          />

          <Route
            path="/scan-history"
            element={<ScanHistory />}
          />

          <Route
            path="/profile"
            element={<Profile />}
          />

          <Route
            path="/settings"
            element={<Settings />}
          />

        </Route>

        {/* UNKNOWN ROUTES */}
        <Route
          path="*"
          element={<Navigate to="/dashboard" replace />}
        />
        <Route path="/account-security" element={<AccountSecurity />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;

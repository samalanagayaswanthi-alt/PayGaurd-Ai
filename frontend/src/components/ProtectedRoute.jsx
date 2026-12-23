
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import api from "../services/api";
import { ShieldCheck } from "lucide-react";

function ProtectedRoute() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    let active = true;

    const verifySession = async () => {
      try {
        const response = await api.get("/auth/me");

        if (!response.data?.user) {
          throw new Error("User session not found");
        }

        if (active) {
          setUser(response.data.user);
          setAuthenticated(true);
        }
      } catch (error) {
        console.error("Session verification failed:", error);

        if (active) {
          setAuthenticated(false);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    verifySession();

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="dashboard-loading">
        <ShieldCheck size={35} />
        <p>Verifying secure session...</p>
      </div>
    );
  }

  if (!authenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet context={{ user }} />;
}

export default ProtectedRoute;

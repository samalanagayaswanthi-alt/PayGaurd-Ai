
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import {
  ArrowLeft,
  Link as LinkIcon,
  Search,
  ShieldCheck,
  AlertTriangle,
  CheckCircle,
  LoaderCircle,
  Brain,
  Lightbulb,
} from "lucide-react";

import api from "../services/api";

function URLScanner() {
  const navigate = useNavigate();

  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [aiAnalysis, setAiAnalysis] = useState("");
  const [aiError, setAiError] = useState("");
  const [error, setError] = useState("");

  const getRiskColor = (level) => {
    if (level === "High") return "#ff5555";
    if (level === "Medium") return "#f0b84b";
    return "#54d69a";
  };

  const handleScan = async (e) => {
    e.preventDefault();

    if (!url.trim()) {
      setError("Please enter a URL.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);
    setAiAnalysis("");
    setAiError("");

    try {
      // STEP 1: URL fraud detection
      const response = await api.post("/detect/url", {
        url: url.trim(),
      });

      const detection = response.data;

      if (!detection.success) {
        setError(detection.message || "Unable to analyse URL.");
        return;
      }

      setResult(detection);

      // STEP 2: AI contextual analysis
      try {
        const aiResponse = await api.post("/ai/analyse", {
          scan_type: "url",
          content: url.trim(),
          detection_result: detection,
        });

        if (aiResponse.data.success) {
          setAiAnalysis(aiResponse.data.ai_analysis || "");
        } else {
          setAiError("Unable to generate an AI analysis.");
        }
      } catch (aiErr) {
        console.error("URL AI analysis error:", aiErr);

        setAiError(
          aiErr.response?.data?.detail ||
          "AI analysis is temporarily unavailable."
        );
      }
    } catch (err) {
      console.error("URL detection error:", err);

      setError(
        err.response?.data?.detail ||
        "URL analysis failed. Check your backend connection."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="scanner-page">
      <header className="scanner-header">
        <button
          className="scanner-back"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft size={18} /> Dashboard
        </button>

        <div className="scanner-brand">
          <ShieldCheck size={25} />
          <span>PayGuard AI</span>
        </div>
      </header>

      <main className="scanner-content">
        <div className="scanner-heading">
          <span className="scanner-eyebrow">
            LINK SECURITY ANALYSIS
          </span>

          <h1>URL Scanner</h1>

          <p>
            Analyse suspicious links before opening them.
            Identify potential phishing indicators.
          </p>
        </div>

        <form className="scanner-card" onSubmit={handleScan}>
          <div className="scanner-label">
            <LinkIcon size={20} />
            <span>Enter website URL</span>
          </div>

          <input
            type="text"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setResult(null);
              setAiAnalysis("");
              setAiError("");
              setError("");
            }}
            placeholder="https://example.com"
            maxLength={2048}
          />

          <button
            type="submit"
            className="scanner-submit"
            disabled={loading || !url.trim()}
          >
            {loading ? (
              <>
                <LoaderCircle className="spin" size={18} />
                Analysing with PayGuard AI...
              </>
            ) : (
              <>
                <Search size={18} />
                Analyse URL
              </>
            )}
          </button>

          {error && (
            <p className="scanner-error">{error}</p>
          )}
        </form>

        {result && (
          <section className="result-card">
            <div className="result-heading">
              <h2>Analysis Report</h2>

              <span
                className="risk-badge"
                style={{
                  color: getRiskColor(result.risk_level),
                  borderColor: getRiskColor(result.risk_level),
                }}
              >
                {result.risk_level} Risk
              </span>
            </div>

            <div className="risk-summary">
              <div>
                <span className="risk-number">
                  {result.risk_score}
                </span>

                <span className="risk-out-of"> / 100</span>

                <p>Estimated Risk Score</p>
              </div>

              {result.risk_level === "High" ? (
                <AlertTriangle size={42} color="#ff5555" />
              ) : result.risk_level === "Medium" ? (
                <AlertTriangle size={42} color="#f0b84b" />
              ) : (
                <CheckCircle size={42} color="#54d69a" />
              )}
            </div>

            <div className="risk-progress">
              <div
                style={{
                  width: `${Math.min(
                    100,
                    Math.max(0, Number(result.risk_score) || 0)
                  )}%`,
                  background: getRiskColor(result.risk_level),
                }}
              />
            </div>

            <h3>Detected Indicators</h3>

            {result.reasons?.length > 0 ? (
              <ul>
                {result.reasons.map((reason, index) => (
                  <li key={index}>{reason}</li>
                ))}
              </ul>
            ) : (
              <p>No configured suspicious indicators detected.</p>
            )}

            <div className="recommendation">
              <strong>Security Recommendation</strong>
              <p>{result.recommendation}</p>
            </div>

            <div className="ai-explanation">
              <div className="explanation-heading">
                <Brain size={24} />
                <h2>PayGuard Intelligence</h2>
              </div>

              {aiAnalysis ? (
                <>
                  <div className="gemini-analysis-text">
                    <ReactMarkdown>
                      {aiAnalysis}
                    </ReactMarkdown>
                  </div>

                  <div className="explanation-action">
                    <Lightbulb size={21} />

                    <div>
                      <strong>AI-powered safety guidance</strong>
                      <p>
                        Avoid unfamiliar links and verify
                        websites using official sources.
                      </p>
                    </div>
                  </div>
                </>
              ) : aiError ? (
                <div className="explanation-unavailable">
                  <AlertTriangle size={18} />
                  <p>{aiError}</p>
                </div>
              ) : (
                <p>AI analysis is not available yet.</p>
              )}

              <p className="explanation-disclaimer">
                PayGuard provides contextual analysis based on
                the submitted URL and detected indicators.
                It does not independently verify the website
                or guarantee that it is safe.
              </p>
            </div>

            <p className="scanner-disclaimer">
              This result is an automated risk estimate, not a
              guarantee that the URL is safe or malicious.
              Verify important links through official channels.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}

export default URLScanner;

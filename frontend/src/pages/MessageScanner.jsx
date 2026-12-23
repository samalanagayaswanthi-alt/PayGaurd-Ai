
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  ShieldCheck,
  Search,
  AlertTriangle,
  CheckCircle,
  LoaderCircle,
  ArrowLeft,
  Brain,
  Lightbulb,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import api from "../services/api";

function MessageScanner() {
  const navigate = useNavigate();

  const [message, setMessage] = useState("");
  const [result, setResult] = useState(null);
  const [aiAnalysis, setAiAnalysis] = useState("");
  const [aiError, setAiError] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const getErrorMessage = (detail) => {
    if (typeof detail === "string") return detail;

    if (Array.isArray(detail)) {
      return detail.map(item =>
        typeof item === "string"
          ? item
          : item.msg || JSON.stringify(item)
      ).join(", ");
    }

    if (detail && typeof detail === "object") {
      return detail.msg || JSON.stringify(detail);
    }

    return "Something went wrong. Please try again.";
  };

  const formatAIResponse = (text) => {
    if (typeof text !== "string") return "";

    return text
      .replace(/\\([#*`_>])/g, "$1")
      .replace(/\\-/g, "-")
      .trim();
  };

  const getRiskColor = (level) => {
    if (level === "High") return "#ff5252";
    if (level === "Medium") return "#ffb74d";
    return "#4ade80";
  };

  const analyseMessage = async (event) => {
    event.preventDefault();

    if (!message.trim()) {
      setError("Please enter a message to analyse.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setAiError("");
      setResult(null);
      setAiAnalysis("");

      // STEP 1: Existing rule-based detection
      const response = await api.post("/detect/message", {
        message: message.trim(),
      });

      const detection = response.data;

      if (!detection.success) {
        throw new Error("Message detection was unsuccessful.");
      }

      setResult(detection);

      // STEP 2: Existing AI analysis - unchanged
      try {
        const aiResponse = await api.post("/ai/analyse", {
          scan_type: "message",
          content: message.trim(),
          detection_result: detection,
        });

        if (aiResponse.data.success && aiResponse.data.ai_analysis) {
          setAiAnalysis(
            formatAIResponse(aiResponse.data.ai_analysis)
          );
        } else {
          setAiError("Analysis could not be generated. Please try again.");
        }
      } catch (aiErr) {
        console.error("Analysis error:", aiErr);

        setAiError(
          getErrorMessage(aiErr.response?.data?.detail) ||
          "Detailed analysis is temporarily unavailable."
        );
      }

    } catch (err) {
      console.error("Message detection error:", err);

      setError(
        getErrorMessage(err.response?.data?.detail) ||
        err.message ||
        "Unable to analyse this message. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="scanner-page">

      <button
        className="scanner-back"
        onClick={() => navigate("/dashboard")}
      >
        <ArrowLeft size={18} />
        Dashboard
      </button>

      <div className="scanner-header">
        <div className="scanner-icon">
          <ShieldCheck size={34} />
        </div>

        <h1>Message Fraud Scanner</h1>

        <p>
          Analyse suspicious SMS messages and payment requests
          with PayGuard AI.
        </p>
      </div>

      <form className="scanner-card" onSubmit={analyseMessage}>

        <label htmlFor="message">Paste your message</label>

        <textarea
          id="message"
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            setResult(null);
            setAiAnalysis("");
            setAiError("");
            setError("");
          }}
          placeholder="Paste an SMS, UPI payment message or suspicious message here..."
          rows={7}
          maxLength={5000}
        />

        <div className="scanner-meta">
          <span>Do not enter real OTPs, PINs or passwords.</span>
          <span>{message.length}/5000</span>
        </div>

        <button
          className="scan-button"
          type="submit"
          disabled={loading || !message.trim()}
        >
          {loading ? (
            <>
              <LoaderCircle className="spin" size={19} />
              Analysing with PayGuard AI...
            </>
          ) : (
            <>
              <Search size={19} />
              Analyse Message
            </>
          )}
        </button>

      </form>

      {error && (
        <div className="scanner-error">
          <AlertTriangle size={19} />
          {error}
        </div>
      )}

      {result && (
        <div className="result-card">

          <h2>Analysis Report</h2>

          <div className="risk-summary">

            <div>
              <p>Risk Score</p>
              <h1
                style={{
                  color: getRiskColor(result.risk_level),
                }}
              >
                {result.risk_score}/100
              </h1>
            </div>

            <div
              className="risk-badge"
              style={{
                color: getRiskColor(result.risk_level),
                borderColor: getRiskColor(result.risk_level),
              }}
            >
              {result.risk_level} Risk
            </div>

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

          <h3>Detected Patterns</h3>

          {result.detected_patterns?.length > 0 ? (
            result.detected_patterns.map((pattern, index) => (
              <div className="detected-item" key={index}>
                <AlertTriangle size={17} />

                <div>
                  <strong>
                    {typeof pattern === "string"
                      ? pattern
                      : pattern.category || "Suspicious pattern"}
                  </strong>

                  {typeof pattern !== "string" &&
                    pattern.matched_keywords?.length > 0 && (
                      <p>
                        Matched: {pattern.matched_keywords.join(", ")}
                      </p>
                    )}
                </div>
              </div>
            ))
          ) : (
            <p className="no-risk">
              <CheckCircle size={18} />
              No configured fraud patterns detected.
            </p>
          )}

          {result.reasons?.length > 0 && (
            <>
              <h3>Additional Warnings</h3>

              <ul className="scanner-reasons">
                {result.reasons.map((reason, index) => (
                  <li key={index}>{String(reason)}</li>
                ))}
              </ul>
            </>
          )}

          <div className="recommendation">
            <strong>PayGuard Recommendation</strong>
            <p>{String(result.recommendation || "Verify independently.")}</p>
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
                    <strong>Intelligent Safety Guidance</strong>
                    <p>
                      Follow the safety recommendations above
                      and independently verify payment requests.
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
              <p>Detailed analysis has not been generated yet.</p>
            )}

            <p className="explanation-disclaimer">
              This analysis provides contextual guidance based on
              submitted content and detected indicators. It is not
              a guarantee of fraud or safety.
            </p>

          </div>

          <p className="scanner-disclaimer">
            This automated assessment uses configured fraud
            indicators and AI-generated analysis. A low risk
            score does not guarantee that a message is safe.
          </p>

        </div>
      )}

    </div>
  );
}

export default MessageScanner;

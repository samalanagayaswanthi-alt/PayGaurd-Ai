
import ReactMarkdown from "react-markdown";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  Upload,
  QrCode,
  ShieldCheck,
  AlertTriangle,
  Brain,
  Sparkles
} from "lucide-react";

import api from "../services/api";

// Format AI Markdown before displaying it
function formatAIResponse(text) {
  if (!text) return "";

  return String(text)
    .replace(/\\([#*`_>])/g, "$1")
    .replace(/\\-/g, "-")
    .replace(/\\\[/g, "[")
    .replace(/\\\]/g, "]")
    .trim();
}

// Safely extract backend error messages
function getErrorMessage(error, fallback) {
  const detail = error?.response?.data?.detail;

  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }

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

  if (error?.message === "Network Error") {
    return "Cannot connect to the backend. Check whether your backend is running.";
  }

  if (error?.response?.status === 503) {
    return "AI analysis is temporarily busy. Please try again later.";
  }

  if (error?.response?.status === 502) {
    return "AI analysis service returned an error. Your QR detection result is still available.";
  }

  return fallback;
}

function QRScanner() {
  const navigate = useNavigate();

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [result, setResult] = useState(null);
  const [aiAnalysis, setAiAnalysis] = useState("");
  const [aiError, setAiError] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = (event) => {
    const selected = event.target.files?.[0];

    setResult(null);
    setAiAnalysis("");
    setAiError("");
    setError("");

    if (!selected) return;

    const allowed = [
      "image/png",
      "image/jpeg",
      "image/webp"
    ];

    if (!allowed.includes(selected.type)) {
      setError("Please select a PNG, JPG, JPEG or WEBP image.");
      setFile(null);
      setPreview("");
      return;
    }

    if (selected.size > 5 * 1024 * 1024) {
      setError("Image must be smaller than 5 MB.");
      setFile(null);
      setPreview("");
      return;
    }

    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  };

  const handleScan = async () => {
    if (!file) {
      setError("Please upload a QR code image first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);
    setAiAnalysis("");
    setAiError("");

    try {
      // STEP 1: QR detection
      const formData = new FormData();
      formData.append("file", file);

      const response = await api.post(
        "/detect/qr",
        formData
      );

      const detection = response.data;

      if (!detection.success) {
        setError(
          detection.message || "QR detection failed."
        );
        return;
      }

      // Show detection result immediately
      setResult(detection);

      if (!detection.decoded_content) {
        setAiError("QR content could not be decoded for AI analysis.");
        return;
      }

      // STEP 2: AI contextual analysis
      try {
        const aiResponse = await api.post(
          "/ai/analyse",
          {
            scan_type: "qr",
            content: String(detection.decoded_content),
            detection_result: detection
          }
        );

        const analysis = aiResponse.data?.ai_analysis;

        if (typeof analysis === "string" && analysis.trim()) {
          setAiAnalysis(analysis);
        } else {
          setAiError("Unable to generate an AI analysis.");
        }

      } catch (aiErr) {
        console.error("QR AI analysis error:", aiErr);

        setAiError(
          getErrorMessage(
            aiErr,
            "AI analysis is temporarily unavailable. Your QR detection result is still available."
          )
        );
      }

    } catch (err) {
      console.error("QR detection error:", err);

      setError(
        getErrorMessage(
          err,
          "Unable to analyse QR code. Check your backend."
        )
      );

    } finally {
      setLoading(false);
    }
  };

  const riskColor = (level) => {
    if (level === "High") return "#ff5555";
    if (level === "Medium") return "#f0ad4e";
    return "#43c98b";
  };

  return (
    <div className="scanner-page">

      <header className="scanner-header">
        <button
          className="back-button"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft size={18} />
          Dashboard
        </button>

        <div className="scanner-brand">
          <ShieldCheck size={22} />
          PayGuard AI
        </div>
      </header>

      <main className="scanner-container">

        <div className="scanner-heading">
          <div className="scanner-icon">
            <QrCode size={30} />
          </div>

          <h1>QR Code Scanner</h1>

          <p>
            Upload a QR code image to inspect its decoded
            content and risk indicators.
          </p>
        </div>

        <section className="scanner-panel">

          <label className="upload-area">
            <Upload size={30} />

            <strong>
              {file ? file.name : "Upload QR Code Image"}
            </strong>

            <span>PNG, JPG or WEBP · Maximum 5 MB</span>

            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              hidden
            />
          </label>

          {preview && (
            <div className="qr-preview">
              <img
                src={preview}
                alt="Uploaded QR code preview"
              />
            </div>
          )}

          {error && (
            <p className="scanner-error">{error}</p>
          )}

          <button
            className="scan-button"
            onClick={handleScan}
            disabled={!file || loading}
          >
            {loading
              ? "Analysing QR Code..."
              : "Analyse QR Code"}
          </button>

        </section>

        {result && (
          <section className="result-panel">

            <div className="result-title">
              <ShieldCheck size={22} />
              <h2>QR Analysis Result</h2>
            </div>

            <div className="risk-summary">

              <div>
                <span>Risk Score</span>
                <strong>
                  {result.risk_score}/100
                </strong>
              </div>

              <div>
                <span>Risk Level</span>

                <strong
                  style={{
                    color: riskColor(result.risk_level)
                  }}
                >
                  {result.risk_level}
                </strong>
              </div>

            </div>

            <h3>Content Type</h3>
            <p>{result.content_type || "Unknown"}</p>

            <h3>Decoded Content</h3>

            <div className="decoded-content">
              {String(
                result.decoded_content || "No content decoded"
              )}
            </div>

            <h3>Detected Indicators</h3>

            {result.reasons?.length ? (
              <ul>
                {result.reasons.map((reason, index) => (
                  <li key={index}>{String(reason)}</li>
                ))}
              </ul>
            ) : (
              <p>No specific indicators were detected.</p>
            )}

            <div className="recommendation">
              <AlertTriangle size={19} />

              <p>
                {result.recommendation ||
                  "Verify before making a payment."}
              </p>
            </div>

            <div className="ai-explanation">

              <div className="result-title">
                <Brain size={22} />
                <h2>PayGuard Intelligence</h2>
                <Sparkles size={18} />
              </div>

              {aiAnalysis ? (
                <div className="gemini-analysis-text">
                  <ReactMarkdown>
                    {formatAIResponse(aiAnalysis)}
                  </ReactMarkdown>
                </div>
              ) : (
                <p className="scanner-error">
                  {aiError || "AI analysis is not available."}
                </p>
              )}

            </div>

          </section>
        )}

        <p className="scanner-disclaimer">
          PayGuard AI provides automated risk estimates.
          A low score does not guarantee that a QR code
          or payment request is safe.
        </p>

      </main>
    </div>
  );
}

export default QRScanner;

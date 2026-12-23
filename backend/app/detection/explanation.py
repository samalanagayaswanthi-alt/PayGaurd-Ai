
def generate_explanation(scan_data):
    risk_score = int(scan_data.get("risk_score", 0))
    risk_level = scan_data.get("risk_level", "Unknown")

    reasons = scan_data.get("reasons", [])
    patterns = scan_data.get("detected_patterns", [])
    recommendation = scan_data.get(
        "recommendation",
        "Verify the information before taking action."
    )

    if risk_score >= 70:
        summary = (
            "This input has a high risk score. "
            "Several suspicious indicators were identified."
        )
        action = (
            "Do not click suspicious links, share OTPs, "
            "enter banking credentials or transfer money."
        )

    elif risk_score >= 40:
        summary = (
            "This input has a medium risk score. "
            "Some potentially suspicious indicators were identified."
        )
        action = (
            "Verify the sender or website independently "
            "before taking any action."
        )

    else:
        summary = (
            "This input has a low risk score based on the "
            "indicators checked. This does not guarantee safety."
        )
        action = (
            "Continue to remain cautious and verify payment "
            "requests through official channels."
        )

    if not isinstance(reasons, list):
        reasons = []

    if not isinstance(patterns, list):
        patterns = []

    return {
        "success": True,
        "risk_score": risk_score,
        "risk_level": risk_level,
        "summary": summary,
        "detected_signals": reasons,
        "detected_patterns": patterns,
        "recommended_action": action,
        "detector_recommendation": recommendation,
        "disclaimer": (
            "This is an automated heuristic assessment, "
            "not a guarantee that an input is safe or fraudulent."
        )
    }

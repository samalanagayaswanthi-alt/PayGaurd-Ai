
import re
from urllib.parse import urlparse


# Fraud indicators and their risk weights
RISK_PATTERNS = {
    "Urgent action requested": {
        "keywords": [
            "immediately", "urgent", "act now",
            "within minutes", "limited time",
            "account blocked", "expire today"
        ],
        "score": 15
    },
    "Unrealistic reward or prize": {
        "keywords": [
            "you won", "winner", "prize money",
            "free gift", "cash reward",
            "lottery", "congratulations"
        ],
        "score": 20
    },
    "Advance payment requested": {
        "keywords": [
            "processing fee", "pay registration fee",
            "send money", "pay first",
            "advance payment", "verification fee"
        ],
        "score": 25
    },
    "Sensitive information requested": {
        "keywords": [
            "share otp", "enter otp", "send otp",
            "share pin", "upi pin", "bank password",
            "card details", "cvv"
        ],
        "score": 30
    },
    "Suspicious payment language": {
        "keywords": [
            "collect request", "approve payment",
            "receive money", "scan and pay",
            "refund processing"
        ],
        "score": 15
    }
}


def extract_urls(message):
    return re.findall(
        r'https?://[^\s]+|www\.[^\s]+',
        message,
        re.IGNORECASE
    )


def analyse_message(message):

    if not message or not message.strip():
        return {
            "success": False,
            "message": "Please enter a message to analyse."
        }

    text = message.lower()

    detected_patterns = []
    reasons = []
    risk_score = 0

    # Check fraud-related language
    for category, details in RISK_PATTERNS.items():

        matched_keywords = [
            keyword for keyword in details["keywords"]
            if keyword in text
        ]

        if matched_keywords:
            detected_patterns.append({
                "category": category,
                "matched_keywords": matched_keywords
            })

            reasons.append(category)
            risk_score += details["score"]

    # Check URLs
    urls = extract_urls(message)

    for url in urls:
        cleaned_url = url.rstrip(".,!?;:)")

        if cleaned_url.lower().startswith("www."):
            cleaned_url = "https://" + cleaned_url

        parsed = urlparse(cleaned_url)
        domain = parsed.hostname or ""

        if (
            parsed.scheme != "https"
            or not domain
            or domain.count(".") > 3
            or re.search(r"[^a-zA-Z0-9.-]", domain)
        ):
            risk_score += 20
            reasons.append("Potentially suspicious URL structure")

    if urls and not any(
        "Potentially suspicious URL structure" in reason
        for reason in reasons
    ):
        reasons.append("Message contains an external link")
        risk_score += 5

    # Final score
    risk_score = min(risk_score, 100)

    if risk_score >= 70:
        risk_level = "High"
        recommendation = "Do not proceed. Verify the sender independently."
    elif risk_score >= 35:
        risk_level = "Medium"
        recommendation = "Be cautious. Verify the request before taking action."
    else:
        risk_level = "Low"
        recommendation = "No major warning indicators detected. Stay alert."

    return {
        "success": True,
        "input_type": "message",
        "risk_score": risk_score,
        "risk_level": risk_level,
        "detected_patterns": detected_patterns,
        "reasons": reasons,
        "detected_urls": urls,
        "recommendation": recommendation
    }

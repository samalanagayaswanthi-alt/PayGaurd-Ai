
from urllib.parse import urlparse, unquote
import ipaddress
import re

SHORTENED_DOMAINS = {
    "bit.ly", "tinyurl.com", "t.co", "is.gd",
    "cutt.ly", "rb.gy", "shorturl.at", "ow.ly"
}

CREDENTIAL_WORDS = {
    "login", "signin", "verify", "verification",
    "kyc", "password", "otp", "pin", "authenticate",
    "credentials", "secure-login"
}

FINANCIAL_WORDS = {
    "upi", "banking", "wallet", "payment",
    "refund", "claim", "transaction", "transfer",
    "account", "card", "cashback"
}

URGENCY_WORDS = {
    "urgent", "immediately", "expire", "blocked",
    "suspended", "limited", "act-now", "alert"
}

REWARD_WORDS = {
    "prize", "reward", "free", "winner",
    "lottery", "bonus", "gift", "cashback"
}


def analyse_url(url: str):
    url = url.strip()

    if not url:
        return {
            "success": False,
            "message": "Please enter a URL."
        }

    if "://" not in url:
        url = "https://" + url

    try:
        parsed = urlparse(url)
        hostname = parsed.hostname

        if not hostname or not parsed.netloc:
            raise ValueError("Invalid URL")

        hostname = hostname.lower().strip(".")

    except Exception:
        return {
            "success": False,
            "message": "Please enter a valid URL."
        }

    score = 0
    reasons = []
    detected_patterns = []

    def add_signal(points, pattern, reason):
        nonlocal score
        score += points
        detected_patterns.append(pattern)
        reasons.append(reason)

    full_text = unquote(
        (parsed.path or "") + " " + (parsed.query or "")
    ).lower()

    domain_text = hostname.replace(".", " ").replace("-", " ")

    # 1. Insecure connection
    if parsed.scheme != "https":
        add_signal(
            15,
            "Non-HTTPS connection",
            "The URL does not use HTTPS encryption."
        )

    # 2. IP address instead of a normal domain
    try:
        ipaddress.ip_address(hostname)
        add_signal(
            30,
            "IP-based URL",
            "The URL uses an IP address instead of a regular domain."
        )
    except ValueError:
        pass

    # 3. Known URL shortener
    if hostname in SHORTENED_DOMAINS:
        add_signal(
            25,
            "Shortened URL",
            "The URL uses a known link-shortening service, hiding its final destination."
        )

    # 4. Suspicious credentials / KYC indicators
    credential_matches = [
        word for word in CREDENTIAL_WORDS
        if word in full_text or word in domain_text
    ]

    if credential_matches:
        add_signal(
            20,
            "Credential or KYC request",
            "Credential-related or KYC keywords found: "
            + ", ".join(credential_matches)
        )

    # 5. Financial and UPI-related indicators
    financial_matches = [
        word for word in FINANCIAL_WORDS
        if word in full_text or word in domain_text
    ]

    if financial_matches:
        add_signal(
            15,
            "Financial or UPI keywords",
            "Financial keywords found: "
            + ", ".join(financial_matches)
        )

    # 6. Urgency and pressure tactics
    urgency_matches = [
        word for word in URGENCY_WORDS
        if word in full_text or word in domain_text
    ]

    if urgency_matches:
        add_signal(
            15,
            "Urgency indicators",
            "Urgency-related keywords found: "
            + ", ".join(urgency_matches)
        )

    # 7. Fake rewards and offers
    reward_matches = [
        word for word in REWARD_WORDS
        if word in full_text or word in domain_text
    ]

    if reward_matches:
        add_signal(
            10,
            "Reward or prize indicators",
            "Reward-related keywords found: "
            + ", ".join(reward_matches)
        )

    # 8. Unusual @ symbol
    if "@" in parsed.netloc:
        add_signal(
            30,
            "Misleading URL structure",
            "The URL contains an @ symbol, which can disguise its actual destination."
        )

    # 9. Excessive subdomains
    subdomains = hostname.split(".")

    if len(subdomains) > 4:
        add_signal(
            10,
            "Excessive subdomains",
            "The URL contains an unusually large number of subdomains."
        )

    # 10. Punycode domain
    if "xn--" in hostname:
        add_signal(
            20,
            "Punycode domain",
            "The domain uses encoded characters that may disguise its appearance."
        )

    # 11. Unusual port
    try:
        port = parsed.port
        if port is not None and port not in (80, 443):
            add_signal(
                10,
                "Unusual port",
                f"The URL uses an uncommon network port: {port}."
            )
    except ValueError:
        add_signal(
            10,
            "Invalid port",
            "The URL contains an invalid port number."
        )

    score = min(score, 100)

    if score >= 60:
        risk_level = "High"
        recommendation = (
            "Avoid opening this link or entering personal information. "
            "Verify it through the official bank or UPI application."
        )
    elif score >= 30:
        risk_level = "Medium"
        recommendation = (
            "Be cautious. Do not share OTPs, PINs or banking details. "
            "Verify the domain through the official service."
        )
    else:
        risk_level = "Low"
        recommendation = (
            "No major configured warning signs were detected. "
            "This does not guarantee that the URL is safe."
        )

    if not reasons:
        reasons.append(
            "No configured suspicious URL indicators were detected."
        )

    return {
        "success": True,
        "input_type": "URL",
        "url": url,
        "risk_score": score,
        "risk_level": risk_level,
        "detected_patterns": detected_patterns,
        "reasons": reasons,
        "recommendation": recommendation
    }

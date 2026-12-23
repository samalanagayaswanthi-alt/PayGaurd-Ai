
import cv2
import numpy as np
from urllib.parse import urlparse, parse_qs

from app.detection.url_detector import analyse_url


def analyse_qr_image(image_bytes: bytes):
    try:
        # Decode uploaded image
        image_array = np.frombuffer(image_bytes, dtype=np.uint8)
        image = cv2.imdecode(image_array, cv2.IMREAD_COLOR)

        if image is None:
            return {
                "success": False,
                "message": "The uploaded file is not a valid image."
            }

        # Read QR code
        detector = cv2.QRCodeDetector()
        decoded_text, points, _ = detector.detectAndDecode(image)

        if not decoded_text:
            return {
                "success": False,
                "message": "No readable QR code was found. Try a clearer image."
            }

        payload = decoded_text.strip()
        lower_payload = payload.lower()

        # ---------------------------------
        # CASE 1: QR contains a web URL
        # ---------------------------------
        if lower_payload.startswith(("http://", "https://")):

            analysis = analyse_url(payload)

            if not analysis.get("success"):
                return analysis

            return {
                "success": True,
                "input_type": "QR Code",
                "decoded_content": payload,
                "content_type": "URL",
                "risk_score": analysis["risk_score"],
                "risk_level": analysis["risk_level"],
                "detected_patterns": analysis.get(
                    "detected_patterns", []
                ),
                "reasons": [
                    "The QR code contains a web URL."
                ] + analysis.get("reasons", []),
                "recommendation": analysis.get("recommendation", "")
            }

        # ---------------------------------
        # CASE 2: QR contains UPI payment URI
        # ---------------------------------
        if lower_payload.startswith("upi://"):

            parsed = urlparse(payload)
            params = parse_qs(parsed.query)

            payee_address = params.get("pa", [""])[0]
            payee_name = params.get("pn", [""])[0]
            amount = params.get("am", [""])[0]
            transaction_note = params.get("tn", [""])[0]

            risk_score = 15
            reasons = [
                "This QR code contains a UPI payment URI.",
                "Verify the receiver's name and UPI ID before paying."
            ]

            patterns = []

            # Check for missing receiver details
            if not payee_address:
                risk_score += 25
                patterns.append("Missing UPI receiver address")
                reasons.append(
                    "The payment URI does not contain a clear receiver UPI address."
                )

            # Check for suspicious payment-related language
            suspicious_terms = [
                "collect", "request", "refund",
                "reward", "prize", "urgent",
                "verify", "blocked", "kyc",
                "otp", "pin", "cashback"
            ]

            searchable_text = (
                payload + " " + transaction_note
            ).lower()

            matches = [
                term for term in suspicious_terms
                if term in searchable_text
            ]

            if matches:
                risk_score += min(len(matches) * 10, 35)
                patterns.extend(matches)
                reasons.append(
                    "Suspicious payment-related keywords found: "
                    + ", ".join(matches)
                )

            # Check amount format
            if amount:
                try:
                    if float(amount) <= 0:
                        raise ValueError("Invalid amount")
                except ValueError:
                    risk_score += 20
                    patterns.append("Invalid payment amount")
                    reasons.append(
                        "The QR code contains an invalid payment amount."
                    )

            risk_score = min(risk_score, 100)

            if risk_score >= 60:
                level = "High"
                recommendation = (
                    "Do not proceed without verification. "
                    "Check the receiver and payment request carefully."
                )
            elif risk_score >= 30:
                level = "Medium"
                recommendation = (
                    "Verify the receiver's UPI ID and amount "
                    "before approving the payment."
                )
            else:
                level = "Low"
                recommendation = (
                    "No major configured warning signs were detected. "
                    "Always verify the receiver before paying."
                )

            return {
                "success": True,
                "input_type": "QR Code",
                "decoded_content": payload,
                "content_type": "UPI Payment",
                "payee_address": payee_address,
                "payee_name": payee_name,
                "amount": amount,
                "risk_score": risk_score,
                "risk_level": level,
                "detected_patterns": patterns,
                "reasons": reasons,
                "recommendation": recommendation
            }

        # ---------------------------------
        # CASE 3: Text or other QR data
        # ---------------------------------
        suspicious_terms = [
            "otp", "password", "pin",
            "kyc", "verify", "urgent",
            "blocked", "refund", "prize"
        ]

        matches = [
            term for term in suspicious_terms
            if term in lower_payload
        ]

        risk_score = min(len(matches) * 15, 100)

        if risk_score >= 60:
            level = "High"
        elif risk_score >= 30:
            level = "Medium"
        else:
            level = "Low"

        reasons = [
            "The QR code contains text or data rather than a recognized web URL or UPI payment URI."
        ]

        if matches:
            reasons.append(
                "Potentially suspicious terms found: "
                + ", ".join(matches)
            )

        return {
            "success": True,
            "input_type": "QR Code",
            "decoded_content": payload,
            "content_type": "Text or other data",
            "risk_score": risk_score,
            "risk_level": level,
            "detected_patterns": matches,
            "reasons": reasons,
            "recommendation": (
                "Review the decoded content carefully. "
                "Never share OTPs, UPI PINs or passwords."
            )
        }

    except Exception as error:
        print("QR DETECTION ERROR:", repr(error))

        return {
            "success": False,
            "message": "Unable to analyse this QR image."
        }

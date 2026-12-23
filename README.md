# 🛡️ PayGuard AI
### Intelligent UPI Fraud Prevention System

**An AI-powered security platform designed to identify suspicious UPI-related messages, URLs and QR codes before users interact with potential scams.**

PayGuard AI combines rule-based fraud detection with AI-powered contextual analysis to help users understand potential digital payment threats and make safer decisions.

---

## 🚨 Problem Statement

Digital payment users increasingly encounter fraudulent messages, phishing links and malicious QR codes.

Many users struggle to identify these threats, particularly when scammers use urgency, fake KYC notifications, payment requests and misleading website addresses.

Traditional detection approaches may analyse individual elements without considering their relationship.

## 💡 Our Solution

PayGuard AI provides an intelligent fraud assessment platform that analyses suspicious digital payment content and explains potential risks.

It combines multiple detection mechanisms with AI-generated safety guidance to make fraud awareness more accessible.

## ✨ Key Features

### 1. Message Fraud Detection
- Identifies suspicious payment messages.
- Detects urgency, fake rewards and suspicious KYC requests.
- Highlights potential OTP, PIN and credential theft attempts.

### 2. Suspicious URL Detection
- Analyses website addresses.
- Identifies suspicious URL patterns.
- Detects indicators such as shortened links, IP-based URLs and misleading authentication paths.
- Generates a risk score.

### 3. QR Code Analysis
- Upload and decode QR code images.
- Analyses decoded URLs and UPI payment information.
- Identifies suspicious payment-related indicators.

### 4. AI-Powered Contextual Analysis
- Explains detected suspicious patterns.
- Provides understandable security recommendations.
- Helps users interpret fraud assessment results.

### 5. User Authentication
- Account registration and login.
- Google authentication.
- Protected user sessions.

### 6. Scan History
- Stores previous scan results for authenticated users.
- Allows users to review and manage their scan records.

### 7. Profile and Account Settings
- Profile information management.
- Account security information.
- Logout functionality.

---

## 🧠 Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Styling | CSS |
| Backend | Python, FastAPI |
| Database | MongoDB Atlas |
| AI Integration | Google Gemini API |
| Authentication | JWT, password hashing, Google OAuth |
| QR Processing | OpenCV |
| HTTP Communication | Axios |
| Version Control | Git and GitHub |

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[FastAPI Backend]

    C --> D[Authentication]
    C --> E[Message Detection]
    C --> F[URL Detection]
    C --> G[QR Code Detection]

    E --> H[Risk Assessment]
    F --> H
    G --> H

    H --> I[AI Contextual Analysis]
    I --> J[Safety Recommendations]

    C --> K[(MongoDB Atlas)]
    K --> L[Scan History]

    J --> B
    L --> B
```

---

## 🔍 How It Works

1. The user logs into PayGuard AI.
2. The user selects a message, URL or QR scanning feature.
3. The backend analyses the submitted content using configured detection rules.
4. A risk score and detected indicators are generated.
5. AI provides additional contextual explanation.
6. The application displays the assessment and recommended safety actions.
7. Authenticated scan results can be saved in the user's scan history.

---

## 🖥️ Project Structure

```text
PayGuard-AI/
│
├── backend/
│   ├── app/
│   │   ├── auth/
│   │   ├── detection/
│   │   ├── history/
│   │   ├── profile/
│   │   ├── database.py
│   │   └── main.py
│   │
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── App.css
│   │
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## ⚙️ Installation and Setup

### Prerequisites

- Python 3.12
- Node.js and npm
- MongoDB Atlas account
- Google AI Studio API key
- Google OAuth credentials (if using Google login)

### 1. Clone the repository

```bash
git clone https://github.com/samalanagayaswanthi-alt/PayGaurd-Ai.git

cd PayGaurd-Ai
```

### 2. Configure the backend

```bash
python -m venv backend/.venv
```

Activate the virtual environment on Windows:

```powershell
backend\.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r backend/requirements.txt
```

Create `backend/.env` and configure your private credentials:

```env
MONGO_URI=your_mongodb_connection_string
DB_NAME=payguard_ai

JWT_SECRET=your_private_jwt_secret
SESSION_SECRET=your_private_session_secret

GEMINI_API_KEY=your_google_ai_api_key
GEMINI_MODEL=your_configured_gemini_model

GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:8000/auth/google/callback

FRONTEND_URL=http://localhost:5173
```

Use the exact variable names and values expected by your backend configuration. Never commit your actual `.env` file.

Start the backend from the project root:

```bash
python -m uvicorn app.main:app --reload --app-dir backend
```

Backend API documentation:

`http://localhost:8000/docs`

### 3. Configure the frontend

Open a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the frontend:

`http://localhost:5173`

---

## 🔐 Security Considerations

- Keep API keys and database credentials private.
- Never share OTPs, passwords or UPI PINs.
- A low risk score does not guarantee that a URL or QR code is safe.
- Detection results are automated assessments, not definitive fraud verification.
- PayGuard AI provides warnings and guidance; it does not independently block UPI transactions.

---

## 🚀 Future Enhancements

- Scam Journey Intelligence: connect suspicious messages, URLs and QR codes to identify possible multi-stage scams.
- Multilingual support for regional languages.
- Voice-based safety assistant.
- Improved fraud detection using additional threat intelligence.
- Advanced explainable risk assessment.
- More comprehensive payment-risk analysis.

---

## 🎯 Project Vision

Our vision is to make digital payments safer by helping users recognise suspicious activities before they become victims of fraud.

**PayGuard AI — Detect Early. Stay Alert. Pay Safely.**

---

## 👩‍💻 Development

Developed as an AI-powered cybersecurity project for digital payment safety.

**GitHub Repository:**  
https://github.com/samalanagayaswanthi-alt/PayGaurd-Ai


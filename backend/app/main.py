
import os
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.sessions import SessionMiddleware

# Load environment variables
ENV_FILE = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(ENV_FILE)

SESSION_SECRET = os.getenv("SESSION_SECRET")

if not SESSION_SECRET:
    raise ValueError("SESSION_SECRET is missing from backend/.env")

# Application imports
from app.database import check_database_connection
from app.auth.routes import router as auth_router
from app.detection.routes import router as detection_router
from app.detection.explanation_routes import router as explanation_router
from app.history.routes import router as history_router
from app.profile.routes import router as profile_router
from app.detection.ai_routes import router as ai_router
# Create application
app = FastAPI(
    title="PayGuard AI",
    description="Intelligent UPI Fraud Prevention System",
    version="1.0.0"
)

# Google OAuth session middleware
app.add_middleware(
    SessionMiddleware,
    secret_key=SESSION_SECRET,
    same_site="lax",
    https_only=False
)

# Frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register all application routes
app.include_router(auth_router)
app.include_router(detection_router)
app.include_router(explanation_router)
app.include_router(history_router)
app.include_router(profile_router)
app.include_router(ai_router)

@app.get("/")
def home():
    return {
        "success": True,
        "message": "Welcome to PayGuard AI",
        "description": "Intelligent UPI Fraud Prevention System",
        "status": "Backend is running"
    }


@app.get("/health")
def health_check():
    return {
        "success": True,
        "status": "healthy",
        "service": "PayGuard AI Backend"
    }


@app.get("/db-health")
def database_health():
    connected = check_database_connection()

    return {
        "success": connected,
        "database": "MongoDB Atlas",
        "status": "connected" if connected else "disconnected"
    }

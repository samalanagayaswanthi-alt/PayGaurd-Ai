
import os
from pathlib import Path
from datetime import datetime, timezone

from dotenv import load_dotenv
from authlib.integrations.starlette_client import OAuth

from bson import ObjectId
from pymongo.errors import DuplicateKeyError

from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, EmailStr, Field

from app.database import database
from app.auth.security import (
    hash_password,
    verify_password,
    create_access_token,
    verify_access_token
)


# --------------------------------------------------
# ENVIRONMENT CONFIGURATION
# --------------------------------------------------

ENV_FILE = Path(__file__).resolve().parent.parent.parent / ".env"
load_dotenv(ENV_FILE)

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")

GOOGLE_REDIRECT_URI = os.getenv(
    "GOOGLE_REDIRECT_URI",
    "http://localhost:8000/auth/google/callback"
)

FRONTEND_URL = os.getenv(
    "FRONTEND_URL",
    "http://localhost:5173"
)


# --------------------------------------------------
# GOOGLE OAUTH CONFIGURATION
# --------------------------------------------------

oauth = OAuth()

if GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET:
    oauth.register(
        name="google",
        client_id=GOOGLE_CLIENT_ID,
        client_secret=GOOGLE_CLIENT_SECRET,
        server_metadata_url=(
            "https://accounts.google.com/.well-known/openid-configuration"
        ),
        client_kwargs={
            "scope": "openid email profile"
        }
    )


# --------------------------------------------------
# ROUTER AND DATABASE
# --------------------------------------------------

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)

users_collection = (
    database["users"] if database is not None else None
)


def get_users_collection():
    if users_collection is None:
        raise HTTPException(
            status_code=503,
            detail="Database is currently unavailable"
        )

    return users_collection


# --------------------------------------------------
# REQUEST MODELS
# --------------------------------------------------

class SignupRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


# --------------------------------------------------
# SIGNUP
# --------------------------------------------------

@router.post("/signup", status_code=201)
def signup(user: SignupRequest):

    users = get_users_collection()

    email = str(user.email).strip().lower()

    try:
        users.create_index("email", unique=True)

        existing_user = users.find_one({
            "email": email
        })

        if existing_user:
            raise HTTPException(
                status_code=409,
                detail="An account with this email already exists"
            )

        new_user = {
            "full_name": user.full_name.strip(),
            "email": email,
            "password": hash_password(user.password),
            "auth_provider": "password",
            "created_at": datetime.now(timezone.utc)
        }

        result = users.insert_one(new_user)

        return {
            "success": True,
            "message": "Account created successfully",
            "user": {
                "id": str(result.inserted_id),
                "full_name": new_user["full_name"],
                "email": email
            }
        }

    except DuplicateKeyError:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists"
        )


# --------------------------------------------------
# LOGIN
# --------------------------------------------------

@router.post("/login")
def login(user: LoginRequest, response: Response):

    users = get_users_collection()

    email = str(user.email).strip().lower()

    existing_user = users.find_one({
        "email": email
    })

    if (
        not existing_user
        or not existing_user.get("password")
        or not verify_password(
            user.password,
            existing_user["password"]
        )
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    token = create_access_token(
        str(existing_user["_id"])
    )

    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=False,  # Local development only
        samesite="lax",
        max_age=7200,
        path="/"
    )

    return {
        "success": True,
        "message": "Login successful",
        "user": {
            "id": str(existing_user["_id"]),
            "full_name": existing_user["full_name"],
            "email": existing_user["email"]
        }
    }


# --------------------------------------------------
# GET CURRENT USER
# --------------------------------------------------

@router.get("/me")
def get_current_user(request: Request):

    users = get_users_collection()

    token = request.cookies.get("access_token")

    if not token:
        raise HTTPException(
            status_code=401,
            detail="Please log in first"
        )

    payload = verify_access_token(token)

    if not payload or not payload.get("sub"):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired session"
        )

    try:
        user_id = ObjectId(payload["sub"])

    except Exception:
        raise HTTPException(
            status_code=401,
            detail="Invalid user session"
        )

    existing_user = users.find_one({
        "_id": user_id
    })

    if not existing_user:
        raise HTTPException(
            status_code=401,
            detail="User account not found"
        )

    return {
        "success": True,
        "user": {
            "id": str(existing_user["_id"]),
            "full_name": existing_user["full_name"],
            "email": existing_user["email"]
        }
    }


# --------------------------------------------------
# LOGOUT
# --------------------------------------------------

@router.post("/logout")
def logout(response: Response):

    response.delete_cookie(
        key="access_token",
        httponly=True,
        secure=False,
        samesite="lax",
        path="/"
    )

    return {
        "success": True,
        "message": "Logged out successfully"
    }


# --------------------------------------------------
# GOOGLE LOGIN
# --------------------------------------------------

@router.get("/google/login")
async def google_login(request: Request):

    if not GOOGLE_CLIENT_ID or not GOOGLE_CLIENT_SECRET:
        raise HTTPException(
            status_code=503,
            detail="Google authentication is not configured"
        )

    return await oauth.google.authorize_redirect(
        request,
        GOOGLE_REDIRECT_URI
    )


# --------------------------------------------------
# GOOGLE CALLBACK
# --------------------------------------------------

@router.get("/google/callback")
async def google_callback(request: Request):

    try:
        token = await oauth.google.authorize_access_token(
            request
        )

        user_info = token.get("userinfo")

        if not user_info:
            user_info = await oauth.google.userinfo(
                token=token
            )

        google_id = user_info.get("sub")
        email = user_info.get("email")
        email_verified = user_info.get("email_verified")
        full_name = user_info.get("name", "PayGuard User")

        if (
            not google_id
            or not email
            or email_verified is not True
        ):
            raise HTTPException(
                status_code=401,
                detail="Google email verification failed"
            )

        users = get_users_collection()

        email = email.strip().lower()

        users.create_index("email", unique=True)
        users.create_index("google_sub", unique=True, sparse=True)

        existing_user = users.find_one({
            "email": email
        })

        if existing_user:

            existing_google_id = existing_user.get(
                "google_sub"
            )

            if (
                existing_google_id
                and existing_google_id != google_id
            ):
                raise HTTPException(
                    status_code=409,
                    detail="This email is linked to another Google account"
                )

            users.update_one(
                {"_id": existing_user["_id"]},
                {
                    "$set": {
                        "google_sub": google_id
                    }
                }
            )

            user_id = str(existing_user["_id"])

        else:

            new_user = {
                "full_name": full_name,
                "email": email,
                "password": None,
                "google_sub": google_id,
                "auth_provider": "google",
                "created_at": datetime.now(timezone.utc)
            }

            result = users.insert_one(new_user)

            user_id = str(result.inserted_id)

        access_token = create_access_token(user_id)

        response = RedirectResponse(
            url=f"{FRONTEND_URL}/dashboard",
            status_code=303
        )

        response.set_cookie(
            key="access_token",
            value=access_token,
            httponly=True,
            secure=False,  # Local development only
            samesite="lax",
            max_age=7200,
            path="/"
        )

        return response

    except HTTPException:
        raise

    except Exception as error:
        # Log diagnostic information without exposing credentials.
        print("Google authentication failed:", type(error).__name__)

        return RedirectResponse(
            url=f"{FRONTEND_URL}/login",
            status_code=303
        )

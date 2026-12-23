
import os
from datetime import datetime, timedelta, timezone

import jwt
from dotenv import load_dotenv
from pwdlib import PasswordHash

# Load environment variables
load_dotenv()

# Password hashing using Argon2
password_hash = PasswordHash.recommended()


def hash_password(password: str) -> str:
    """Convert a plain password into a secure hash."""
    return password_hash.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    """Check whether the entered password matches the stored hash."""
    return password_hash.verify(password, hashed_password)


# JWT configuration
JWT_SECRET = os.getenv("JWT_SECRET")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")


def create_access_token(user_id: str) -> str:
    """Create a JWT access token for an authenticated user."""

    if not JWT_SECRET:
        raise ValueError("JWT_SECRET is missing from backend/.env")

    expiration = datetime.now(timezone.utc) + timedelta(hours=2)

    payload = {
        "sub": user_id,
        "exp": expiration
    }

    token = jwt.encode(
        payload,
        JWT_SECRET,
        algorithm=JWT_ALGORITHM
    )

    return token


def verify_access_token(token: str):
    """Verify a JWT token and return its payload."""

    if not JWT_SECRET:
        raise ValueError("JWT_SECRET is missing from backend/.env")

    try:
        payload = jwt.decode(
            token,
            JWT_SECRET,
            algorithms=[JWT_ALGORITHM]
        )
        return payload

    except jwt.InvalidTokenError:
        return None


from fastapi import APIRouter, Cookie, HTTPException
from pydantic import BaseModel, Field
from bson import ObjectId

from app.database import database
from app.auth.security import verify_access_token

router = APIRouter(prefix="/profile", tags=["User Profile"])


class ProfileUpdate(BaseModel):
    full_name: str = Field(min_length=2, max_length=80)


def authenticated_user_id(token):
    if not token:
        raise HTTPException(status_code=401, detail="Please log in.")

    payload = verify_access_token(token)

    if not payload or not payload.get("sub"):
        raise HTTPException(status_code=401, detail="Invalid or expired session.")

    return payload["sub"]


def find_user(user_id):
    if database is None:
        raise HTTPException(status_code=503, detail="Database unavailable.")

    try:
        query = {"_id": ObjectId(user_id)}
    except Exception:
        query = {"_id": user_id}

    user = database["users"].find_one(query)

    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    return user


@router.get("/")
def get_profile(access_token: str = Cookie(None)):
    user_id = authenticated_user_id(access_token)
    user = find_user(user_id)

    return {
        "success": True,
        "user": {
            "id": str(user["_id"]),
            "full_name": user.get("full_name", ""),
            "email": user.get("email", ""),
        }
    }


@router.put("/")
def update_profile(
    request: ProfileUpdate,
    access_token: str = Cookie(None)
):
    user_id = authenticated_user_id(access_token)
    user = find_user(user_id)

    clean_name = " ".join(request.full_name.strip().split())

    if len(clean_name) < 2:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid name."
        )

    database["users"].update_one(
        {"_id": user["_id"]},
        {"$set": {"full_name": clean_name}}
    )

    return {
        "success": True,
        "message": "Profile updated successfully.",
        "user": {
            "id": str(user["_id"]),
            "full_name": clean_name,
            "email": user.get("email", "")
        }
    }


from datetime import datetime, timezone

from fastapi import APIRouter, Cookie, HTTPException
from bson import ObjectId

from app.database import database
from app.auth.security import verify_access_token

router = APIRouter(prefix="/history", tags=["Scan History"])


def get_user_id(token):
    if not token:
        raise HTTPException(status_code=401, detail="Please log in.")

    payload = verify_access_token(token)

    if not payload or not payload.get("sub"):
        raise HTTPException(status_code=401, detail="Invalid or expired session.")

    return payload["sub"]


def save_scan(user_id, scan_type, result):
    if database is None:
        return

    try:
        database["scan_history"].insert_one({
            "user_id": str(user_id),
            "scan_type": scan_type,
            "risk_score": result.get("risk_score", 0),
            "risk_level": result.get("risk_level", "Unknown"),
            "input": (
                result.get("message")
                or result.get("url")
                or result.get("decoded_content")
                or ""
            ),
            "result": result,
            "created_at": datetime.now(timezone.utc)
        })
    except Exception as error:
        print("Scan history save error:", error)


@router.get("/")
def get_scan_history(access_token: str = Cookie(None)):
    user_id = get_user_id(access_token)

    if database is None:
        raise HTTPException(status_code=503, detail="Database unavailable.")

    records = list(
        database["scan_history"]
        .find({"user_id": str(user_id)})
        .sort("created_at", -1)
        .limit(100)
    )

    history = []

    for record in records:
        record["_id"] = str(record["_id"])
        record["created_at"] = record["created_at"].isoformat()
        history.append(record)

    return {
        "success": True,
        "total": len(history),
        "history": history
    }


@router.delete("/{scan_id}")
def delete_scan(scan_id: str, access_token: str = Cookie(None)):
    user_id = get_user_id(access_token)

    if database is None:
        raise HTTPException(status_code=503, detail="Database unavailable.")

    if not ObjectId.is_valid(scan_id):
        raise HTTPException(status_code=400, detail="Invalid scan ID.")

    result = database["scan_history"].delete_one({
        "_id": ObjectId(scan_id),
        "user_id": str(user_id)
    })

    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Scan record not found.")

    return {"success": True, "message": "Scan record deleted."}

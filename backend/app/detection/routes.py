
from fastapi import APIRouter, UploadFile, File, HTTPException, Cookie
from pydantic import BaseModel, Field

from app.detection.message_detector import analyse_message
from app.detection.url_detector import analyse_url
from app.detection.qr_detector import analyse_qr_image
from app.history.routes import save_scan
from app.auth.security import verify_access_token

router = APIRouter(prefix="/detect", tags=["Fraud Detection"])


class MessageRequest(BaseModel):
    message: str = Field(min_length=1, max_length=10000)


class URLRequest(BaseModel):
    url: str = Field(min_length=1, max_length=2048)


def get_optional_user_id(token):
    if not token:
        return None

    payload = verify_access_token(token)
    return payload.get("sub") if payload else None


@router.post("/message")
def detect_message(
    request: MessageRequest,
    access_token: str = Cookie(None)
):
    result = analyse_message(request.message)
    user_id = get_optional_user_id(access_token)

    if user_id and result.get("success"):
        result_to_save = {**result, "message": request.message}
        save_scan(user_id, "Message", result_to_save)

    return result


@router.post("/url")
def detect_url(
    request: URLRequest,
    access_token: str = Cookie(None)
):
    result = analyse_url(request.url)
    user_id = get_optional_user_id(access_token)

    if user_id and result.get("success"):
        result_to_save = {**result, "url": request.url}
        save_scan(user_id, "URL", result_to_save)

    return result


@router.post("/qr")
async def detect_qr(
    file: UploadFile = File(...),
    access_token: str = Cookie(None)
):
    allowed_types = ["image/png", "image/jpeg", "image/jpg", "image/webp"]

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Please upload a PNG, JPG, JPEG or WEBP image."
        )

    image_bytes = await file.read()

    if not image_bytes:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")

    if len(image_bytes) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="Image size must be less than 5 MB."
        )

    result = analyse_qr_image(image_bytes)
    user_id = get_optional_user_id(access_token)

    if user_id and result.get("success"):
        save_scan(user_id, "QR Code", result)

    return result

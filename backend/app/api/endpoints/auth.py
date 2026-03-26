from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import httpx

from app.core.config import settings
from app.core.database import get_db
from app.core.security import create_access_token, get_current_user
from app.models.user import User
from app.schemas.user import TokenResponse, UserCreate, UserResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.get("/google/login")
async def google_login():
    """Trả về URL để redirect người dùng đến Google OAuth."""
    google_auth_url = (
        "https://accounts.google.com/o/oauth2/v2/auth"
        f"?client_id={settings.GOOGLE_CLIENT_ID}"
        f"&redirect_uri={settings.GOOGLE_REDIRECT_URI}"
        "&response_type=code"
        "&scope=openid email profile"
        "&access_type=offline"
    )
    return {"auth_url": google_auth_url}


@router.get("/google/callback")
async def google_callback(code: str, db: Session = Depends(get_db)):
    """Xử lý callback từ Google OAuth."""
    # Exchange code for token
    async with httpx.AsyncClient() as client:
        token_response = await client.post(
            "https://oauth2.googleapis.com/token",
            data={
                "code": code,
                "client_id": settings.GOOGLE_CLIENT_ID,
                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                "redirect_uri": settings.GOOGLE_REDIRECT_URI,
                "grant_type": "authorization_code",
            },
        )
        if token_response.status_code != 200:
            raise HTTPException(status_code=400, detail="Không thể xác thực với Google")

        token_data = token_response.json()

        # Get user info
        userinfo_response = await client.get(
            "https://www.googleapis.com/oauth2/v2/userinfo",
            headers={"Authorization": f"Bearer {token_data['access_token']}"},
        )
        userinfo = userinfo_response.json()

    # Find or create user
    user = db.query(User).filter(User.google_id == userinfo["id"]).first()
    if not user:
        user = db.query(User).filter(User.email == userinfo["email"]).first()
        if user:
            user.google_id = userinfo["id"]
            user.avatar_url = userinfo.get("picture")
        else:
            user = User(
                email=userinfo["email"],
                name=userinfo.get("name", userinfo["email"]),
                google_id=userinfo["id"],
                avatar_url=userinfo.get("picture"),
                role="employee",
            )
            db.add(user)
        db.commit()
        db.refresh(user)

    access_token = create_access_token(data={"sub": str(user.id)})
    return TokenResponse(
        access_token=access_token,
        user=UserResponse.model_validate(user),
    )


@router.post("/dev/login", response_model=TokenResponse)
async def dev_login(user_data: UserCreate, db: Session = Depends(get_db)):
    """Dev-only: Tạo hoặc đăng nhập user để test (không cần Google OAuth)."""
    if not settings.DEBUG:
        raise HTTPException(status_code=403, detail="Chỉ dùng được trong môi trường dev")

    user = db.query(User).filter(User.email == user_data.email).first()
    if not user:
        user = User(
            email=user_data.email,
            name=user_data.name,
            role=user_data.role,
            team_id=user_data.team_id,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    access_token = create_access_token(data={"sub": str(user.id)})
    return TokenResponse(
        access_token=access_token,
        user=UserResponse.model_validate(user),
    )


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    """Lấy thông tin user hiện tại."""
    return current_user

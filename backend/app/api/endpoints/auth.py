from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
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
    """Xử lý callback từ Google OAuth. Cần cấu hình GOOGLE_CLIENT_ID/SECRET."""
    # Production: sẽ dùng httpx để exchange code với Google OAuth
    raise HTTPException(
        status_code=501,
        detail="Google OAuth chưa được cấu hình. Sử dụng /api/auth/dev/login để test.",
    )
    # Placeholder for production implementation
    userinfo = {}
    user = db.query(User).filter(User.google_id == userinfo.get("id")).first()
    if not user:
        user = db.query(User).filter(User.email == userinfo.get("email")).first()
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

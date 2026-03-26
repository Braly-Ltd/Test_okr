from datetime import datetime

from pydantic import BaseModel, EmailStr


class UserBase(BaseModel):
    email: EmailStr
    name: str
    role: str = "employee"
    team_id: int | None = None


class UserCreate(UserBase):
    google_id: str | None = None


class UserUpdate(BaseModel):
    name: str | None = None
    role: str | None = None
    team_id: int | None = None


class UserResponse(UserBase):
    id: int
    avatar_url: str | None = None
    google_id: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

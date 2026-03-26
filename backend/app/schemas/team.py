from datetime import datetime

from pydantic import BaseModel

from app.schemas.user import UserResponse


class TeamBase(BaseModel):
    name: str
    lead_id: int | None = None


class TeamCreate(TeamBase):
    pass


class TeamUpdate(BaseModel):
    name: str | None = None
    lead_id: int | None = None


class TeamResponse(TeamBase):
    id: int
    created_at: datetime
    lead: UserResponse | None = None

    model_config = {"from_attributes": True}


class TeamWithMembersResponse(TeamResponse):
    members: list[UserResponse] = []

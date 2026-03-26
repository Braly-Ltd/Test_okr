from datetime import datetime

from pydantic import BaseModel

from app.schemas.user import UserResponse


class CheckInCreate(BaseModel):
    value: float
    note: str | None = None


class CheckInResponse(BaseModel):
    id: int
    key_result_id: int
    user_id: int
    value: float
    note: str | None = None
    created_at: datetime
    user: UserResponse | None = None

    model_config = {"from_attributes": True}


class KeyResultBase(BaseModel):
    title: str
    unit: str = "%"
    start_value: float = 0.0
    target_value: float


class KeyResultCreate(KeyResultBase):
    pass


class KeyResultUpdate(BaseModel):
    title: str | None = None
    unit: str | None = None
    start_value: float | None = None
    target_value: float | None = None
    current_value: float | None = None


class KeyResultResponse(KeyResultBase):
    id: int
    objective_id: int
    current_value: float
    progress: float = 0.0
    created_at: datetime
    check_ins: list[CheckInResponse] = []

    model_config = {"from_attributes": True}


class ObjectiveBase(BaseModel):
    title: str
    description: str | None = None
    level: str
    team_id: int | None = None
    cycle_id: int
    parent_objective_id: int | None = None


class ObjectiveCreate(ObjectiveBase):
    key_results: list[KeyResultCreate] = []


class ObjectiveUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    status: str | None = None
    parent_objective_id: int | None = None


class ObjectiveResponse(ObjectiveBase):
    id: int
    owner_id: int
    progress: float
    status: str
    created_at: datetime
    updated_at: datetime
    owner: UserResponse | None = None
    key_results: list[KeyResultResponse] = []

    model_config = {"from_attributes": True}


class DashboardStats(BaseModel):
    total_objectives: int
    avg_progress: float
    on_track: int
    at_risk: int
    behind: int
    completed: int

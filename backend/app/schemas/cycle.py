from datetime import date, datetime

from pydantic import BaseModel


class CycleBase(BaseModel):
    name: str
    year: int
    quarter: int
    start_date: date
    end_date: date
    status: str = "planning"


class CycleCreate(CycleBase):
    pass


class CycleUpdate(BaseModel):
    name: str | None = None
    status: str | None = None


class CycleResponse(CycleBase):
    id: int
    created_at: datetime

    model_config = {"from_attributes": True}

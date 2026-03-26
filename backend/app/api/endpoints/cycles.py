from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.cycle import Cycle
from app.models.user import User
from app.schemas.cycle import CycleCreate, CycleResponse, CycleUpdate

router = APIRouter(prefix="/cycles", tags=["Cycles"])


@router.get("/", response_model=list[CycleResponse])
async def list_cycles(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(Cycle).order_by(Cycle.year.desc(), Cycle.quarter.desc()).all()


@router.get("/active", response_model=CycleResponse | None)
async def get_active_cycle(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(Cycle).filter(Cycle.status == "active").first()


@router.post("/", response_model=CycleResponse)
async def create_cycle(
    cycle_data: CycleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("leadership", "people_ops")),
):
    cycle = Cycle(**cycle_data.model_dump())
    db.add(cycle)
    db.commit()
    db.refresh(cycle)
    return cycle


@router.put("/{cycle_id}", response_model=CycleResponse)
async def update_cycle(
    cycle_id: int,
    cycle_data: CycleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("leadership", "people_ops")),
):
    cycle = db.query(Cycle).filter(Cycle.id == cycle_id).first()
    if not cycle:
        raise HTTPException(status_code=404, detail="Không tìm thấy chu kỳ")

    for field, value in cycle_data.model_dump(exclude_unset=True).items():
        setattr(cycle, field, value)

    db.commit()
    db.refresh(cycle)
    return cycle

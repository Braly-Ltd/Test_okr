from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.key_result import KeyResult
from app.models.objective import Objective
from app.models.user import User
from app.schemas.okr import (
    DashboardStats,
    KeyResultCreate,
    KeyResultResponse,
    KeyResultUpdate,
    ObjectiveCreate,
    ObjectiveResponse,
    ObjectiveUpdate,
)

router = APIRouter(prefix="/objectives", tags=["Objectives"])


def check_objective_access(objective: Objective, user: User) -> bool:
    """Kiểm tra quyền truy cập OKR theo phân quyền."""
    if user.role in ("leadership", "people_ops"):
        return True
    if objective.level == "company":
        return True
    if objective.level == "team":
        return user.role == "team_lead" and user.team_id == objective.team_id
    if objective.level == "individual":
        return objective.owner_id == user.id
    return False


@router.get("/", response_model=list[ObjectiveResponse])
async def list_objectives(
    cycle_id: int | None = None,
    level: str | None = None,
    owner_id: int | None = None,
    team_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Danh sách Objectives với bộ lọc."""
    query = db.query(Objective).options(
        joinedload(Objective.key_results),
        joinedload(Objective.owner),
    )

    if cycle_id:
        query = query.filter(Objective.cycle_id == cycle_id)
    if level:
        query = query.filter(Objective.level == level)
    if owner_id:
        query = query.filter(Objective.owner_id == owner_id)
    if team_id:
        query = query.filter(Objective.team_id == team_id)

    objectives = query.all()

    # Filter by access
    if current_user.role not in ("leadership", "people_ops"):
        objectives = [o for o in objectives if check_objective_access(o, current_user)]

    # Calculate progress for each objective
    for obj in objectives:
        if obj.key_results:
            obj.progress = sum(kr.progress for kr in obj.key_results) / len(
                obj.key_results
            )

    return objectives


@router.post("/", response_model=ObjectiveResponse)
async def create_objective(
    data: ObjectiveCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Tạo Objective mới kèm Key Results."""
    # Validate permissions
    if data.level == "company" and current_user.role != "leadership":
        raise HTTPException(
            status_code=403, detail="Chỉ Leadership mới tạo được Company OKR"
        )
    if data.level == "team" and current_user.role not in ("leadership", "team_lead"):
        raise HTTPException(
            status_code=403, detail="Chỉ Team Lead mới tạo được Team OKR"
        )

    objective = Objective(
        title=data.title,
        description=data.description,
        level=data.level,
        owner_id=current_user.id,
        team_id=data.team_id or current_user.team_id,
        cycle_id=data.cycle_id,
        parent_objective_id=data.parent_objective_id,
        status="active",
    )
    db.add(objective)
    db.flush()

    for kr_data in data.key_results:
        kr = KeyResult(objective_id=objective.id, **kr_data.model_dump())
        db.add(kr)

    db.commit()
    db.refresh(objective)
    return objective


@router.get("/{objective_id}", response_model=ObjectiveResponse)
async def get_objective(
    objective_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    objective = (
        db.query(Objective)
        .options(
            joinedload(Objective.key_results).joinedload(KeyResult.check_ins),
            joinedload(Objective.owner),
        )
        .filter(Objective.id == objective_id)
        .first()
    )
    if not objective:
        raise HTTPException(status_code=404, detail="Không tìm thấy Objective")

    if not check_objective_access(objective, current_user):
        raise HTTPException(status_code=403, detail="Bạn không có quyền xem OKR này")

    if objective.key_results:
        objective.progress = sum(kr.progress for kr in objective.key_results) / len(
            objective.key_results
        )

    return objective


@router.put("/{objective_id}", response_model=ObjectiveResponse)
async def update_objective(
    objective_id: int,
    data: ObjectiveUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    objective = db.query(Objective).filter(Objective.id == objective_id).first()
    if not objective:
        raise HTTPException(status_code=404, detail="Không tìm thấy Objective")

    if objective.owner_id != current_user.id and current_user.role not in (
        "leadership",
        "people_ops",
    ):
        raise HTTPException(
            status_code=403, detail="Bạn không có quyền sửa OKR này"
        )

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(objective, field, value)

    db.commit()
    db.refresh(objective)
    return objective


@router.delete("/{objective_id}")
async def delete_objective(
    objective_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    objective = db.query(Objective).filter(Objective.id == objective_id).first()
    if not objective:
        raise HTTPException(status_code=404, detail="Không tìm thấy Objective")

    if objective.owner_id != current_user.id and current_user.role not in (
        "leadership",
        "people_ops",
    ):
        raise HTTPException(status_code=403, detail="Bạn không có quyền xóa OKR này")

    db.delete(objective)
    db.commit()
    return {"message": "Đã xóa Objective thành công"}


# --- Key Results ---


@router.post("/{objective_id}/key-results", response_model=KeyResultResponse)
async def add_key_result(
    objective_id: int,
    data: KeyResultCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    objective = db.query(Objective).filter(Objective.id == objective_id).first()
    if not objective:
        raise HTTPException(status_code=404, detail="Không tìm thấy Objective")
    if objective.owner_id != current_user.id and current_user.role != "leadership":
        raise HTTPException(status_code=403, detail="Không có quyền thêm KR")

    kr = KeyResult(objective_id=objective_id, **data.model_dump())
    db.add(kr)
    db.commit()
    db.refresh(kr)
    return kr


@router.put("/key-results/{kr_id}", response_model=KeyResultResponse)
async def update_key_result(
    kr_id: int,
    data: KeyResultUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    kr = db.query(KeyResult).filter(KeyResult.id == kr_id).first()
    if not kr:
        raise HTTPException(status_code=404, detail="Không tìm thấy Key Result")

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(kr, field, value)

    # Update parent objective progress
    objective = kr.objective
    if objective and objective.key_results:
        objective.progress = sum(k.progress for k in objective.key_results) / len(
            objective.key_results
        )

    db.commit()
    db.refresh(kr)
    return kr


# --- Dashboard ---


@router.get("/stats/dashboard", response_model=DashboardStats)
async def get_dashboard_stats(
    cycle_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Thống kê tổng quan cho Dashboard."""
    query = db.query(Objective).options(joinedload(Objective.key_results))

    if cycle_id:
        query = query.filter(Objective.cycle_id == cycle_id)

    if current_user.role == "employee":
        query = query.filter(Objective.owner_id == current_user.id)
    elif current_user.role == "team_lead":
        query = query.filter(
            (Objective.owner_id == current_user.id)
            | (Objective.team_id == current_user.team_id)
        )

    objectives = query.all()

    # Calculate stats
    total = len(objectives)
    if total == 0:
        return DashboardStats(
            total_objectives=0,
            avg_progress=0.0,
            on_track=0,
            at_risk=0,
            behind=0,
            completed=0,
        )

    for obj in objectives:
        if obj.key_results:
            obj.progress = sum(kr.progress for kr in obj.key_results) / len(
                obj.key_results
            )

    avg = sum(o.progress for o in objectives) / total
    on_track = sum(1 for o in objectives if 0.6 <= o.progress < 1.0)
    at_risk = sum(1 for o in objectives if 0.3 <= o.progress < 0.6)
    behind = sum(1 for o in objectives if o.progress < 0.3 and o.status != "completed")
    completed = sum(1 for o in objectives if o.progress >= 1.0 or o.status == "completed")

    return DashboardStats(
        total_objectives=total,
        avg_progress=round(avg, 3),
        on_track=on_track,
        at_risk=at_risk,
        behind=behind,
        completed=completed,
    )

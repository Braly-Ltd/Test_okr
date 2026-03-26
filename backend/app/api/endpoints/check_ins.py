from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.check_in import CheckIn
from app.models.key_result import KeyResult
from app.models.user import User
from app.schemas.okr import CheckInCreate, CheckInResponse

router = APIRouter(prefix="/check-ins", tags=["Check-ins"])


@router.post("/key-results/{kr_id}", response_model=CheckInResponse)
async def create_check_in(
    kr_id: int,
    data: CheckInCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check-in: Cập nhật tiến độ KR hàng tuần."""
    kr = db.query(KeyResult).filter(KeyResult.id == kr_id).first()
    if not kr:
        raise HTTPException(status_code=404, detail="Không tìm thấy Key Result")

    # Check ownership
    objective = kr.objective
    if objective.owner_id != current_user.id and current_user.role not in (
        "leadership",
        "people_ops",
    ):
        raise HTTPException(
            status_code=403, detail="Bạn không có quyền check-in KR này"
        )

    check_in = CheckIn(
        key_result_id=kr_id,
        user_id=current_user.id,
        value=data.value,
        note=data.note,
    )
    db.add(check_in)

    # Update current value of KR
    kr.current_value = data.value

    # Update objective progress
    if objective.key_results:
        objective.progress = sum(k.progress for k in objective.key_results) / len(
            objective.key_results
        )

    db.commit()
    db.refresh(check_in)
    return check_in


@router.get("/key-results/{kr_id}", response_model=list[CheckInResponse])
async def list_check_ins(
    kr_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Lịch sử check-in của một Key Result."""
    return (
        db.query(CheckIn)
        .filter(CheckIn.key_result_id == kr_id)
        .order_by(CheckIn.created_at.desc())
        .all()
    )

"""Seed data cho môi trường development."""
from datetime import date

from sqlalchemy.orm import Session

from app.core.database import SessionLocal, engine, Base
from app.models.user import User
from app.models.team import Team
from app.models.cycle import Cycle
from app.models.objective import Objective
from app.models.key_result import KeyResult
from app.models.check_in import CheckIn  # noqa: F401 - needed for relationship resolution


def seed():
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()

    # Check if data already exists
    if db.query(User).first():
        print("Database already seeded.")
        db.close()
        return

    # Teams
    engineering = Team(name="Engineering")
    product = Team(name="Product")
    people_ops = Team(name="People Ops")
    db.add_all([engineering, product, people_ops])
    db.flush()

    # Users
    ceo = User(
        email="ceo@company.com", name="Nguyễn Văn A (CEO)",
        role="leadership",
    )
    eng_lead = User(
        email="eng.lead@company.com", name="Trần Văn B (Eng Lead)",
        role="team_lead", team_id=engineering.id,
    )
    dev1 = User(
        email="dev1@company.com", name="Lê Thị C (Dev)",
        role="employee", team_id=engineering.id,
    )
    pm = User(
        email="pm@company.com", name="Phạm Văn D (PM)",
        role="team_lead", team_id=product.id,
    )
    hr = User(
        email="hr@company.com", name="Hoàng Thị E (HR)",
        role="people_ops", team_id=people_ops.id,
    )
    db.add_all([ceo, eng_lead, dev1, pm, hr])
    db.flush()

    engineering.lead_id = eng_lead.id
    product.lead_id = pm.id
    people_ops.lead_id = hr.id

    # Cycle Q1 2026
    q1 = Cycle(
        name="Q1 2026", year=2026, quarter=1,
        start_date=date(2026, 1, 1), end_date=date(2026, 3, 31),
        status="active",
    )
    db.add(q1)
    db.flush()

    # Company OKR
    company_obj = Objective(
        title="Nâng cao trải nghiệm người dùng",
        description="Tập trung cải thiện UX trên toàn bộ sản phẩm",
        level="company", owner_id=ceo.id, cycle_id=q1.id,
        status="active", progress=0.0,
    )
    db.add(company_obj)
    db.flush()

    kr1 = KeyResult(
        objective_id=company_obj.id,
        title="Tăng App Store rating từ 3.8 lên 4.5",
        unit="điểm", start_value=3.8, target_value=4.5, current_value=4.1,
    )
    kr2 = KeyResult(
        objective_id=company_obj.id,
        title="Giảm thời gian phản hồi trung bình xuống dưới 2 giây",
        unit="giây", start_value=5.0, target_value=2.0, current_value=3.2,
    )
    db.add_all([kr1, kr2])

    # Team OKR (Engineering)
    team_obj = Objective(
        title="Cải thiện hiệu suất hệ thống",
        description="Tối ưu backend và infrastructure",
        level="team", owner_id=eng_lead.id, team_id=engineering.id,
        cycle_id=q1.id, parent_objective_id=company_obj.id,
        status="active", progress=0.0,
    )
    db.add(team_obj)
    db.flush()

    kr3 = KeyResult(
        objective_id=team_obj.id,
        title="Giảm response time API P95 từ 800ms xuống 200ms",
        unit="ms", start_value=800, target_value=200, current_value=450,
    )
    db.add(kr3)

    # Individual OKR
    ind_obj = Objective(
        title="Hoàn thành tối ưu query database",
        description="Refactor các query chậm nhất",
        level="individual", owner_id=dev1.id, team_id=engineering.id,
        cycle_id=q1.id, parent_objective_id=team_obj.id,
        status="active", progress=0.0,
    )
    db.add(ind_obj)
    db.flush()

    kr4 = KeyResult(
        objective_id=ind_obj.id,
        title="Tối ưu 10 query chậm nhất",
        unit="queries", start_value=0, target_value=10, current_value=4,
    )
    db.add(kr4)

    db.commit()
    db.close()
    print("Seed data created successfully!")


if __name__ == "__main__":
    seed()

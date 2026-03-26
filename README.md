# OKRs — Goal Management System v1.0

Hệ thống quản lý mục tiêu OKR (Objectives & Key Results) cho doanh nghiệp.

## Tính năng

- **Quản lý OKR 3 cấp**: Company → Team → Individual (Cascade)
- **Check-in hàng tuần**: Cập nhật tiến độ Key Results
- **Dashboard**: Tổng quan tiến độ OKR toàn công ty
- **Phân quyền**: Leadership, Team Lead, Nhân viên, People Ops
- **Chu kỳ theo quý**: Q1, Q2, Q3, Q4

## Tech Stack

- **Backend**: Python FastAPI + SQLAlchemy + PostgreSQL
- **Frontend**: React + TypeScript + Vite + Tailwind CSS
- **Database**: PostgreSQL 16
- **Container**: Docker + Docker Compose

## Khởi chạy

```bash
# Clone repo
git clone <repo-url>
cd Test_okr

# Chạy với Docker
docker-compose up --build

# Seed dữ liệu mẫu
docker-compose exec backend python -m app.seed
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

## Tài khoản Demo

| Email | Vai trò |
|-------|---------|
| ceo@company.com | Leadership |
| eng.lead@company.com | Team Lead |
| dev1@company.com | Nhân viên |
| hr@company.com | People Ops |

## API Endpoints

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | /api/auth/dev/login | Đăng nhập dev |
| GET | /api/auth/me | User hiện tại |
| GET | /api/cycles/ | Danh sách chu kỳ |
| POST | /api/cycles/ | Tạo chu kỳ |
| GET | /api/objectives/ | Danh sách OKRs |
| POST | /api/objectives/ | Tạo Objective + KRs |
| POST | /api/check-ins/key-results/{id} | Check-in KR |
| GET | /api/objectives/stats/dashboard | Dashboard stats |

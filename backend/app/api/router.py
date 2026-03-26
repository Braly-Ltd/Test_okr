from fastapi import APIRouter

from app.api.endpoints import auth, check_ins, cycles, objectives, teams, users

api_router = APIRouter(prefix="/api")

api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(teams.router)
api_router.include_router(cycles.router)
api_router.include_router(objectives.router)
api_router.include_router(check_ins.router)

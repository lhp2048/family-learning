from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI
from fastapi.staticfiles import StaticFiles
import uvicorn

from app.api import courses as courses_api
from app.api import members as members_api
from app.api import progress as progress_api
from app.config import WEB_DIR, load_config
from app.db import init_db
from app.seed.load import seed_if_empty


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    await seed_if_empty()
    yield


app = FastAPI(title="Family Learning", version="0.1.0", lifespan=lifespan)


@app.get("/health")
def health():
    return {"status": "ok", "service": "family-learning"}


api_v1 = APIRouter(prefix="/api/v1")


@api_v1.get("/ping")
def ping():
    return {"pong": True}


api_v1.include_router(members_api.router)
api_v1.include_router(courses_api.router)
api_v1.include_router(progress_api.router)

app.include_router(api_v1)

if WEB_DIR.is_dir():
    app.mount("/", StaticFiles(directory=str(WEB_DIR), html=True), name="web")


def run():
    cfg = load_config()
    uvicorn.run("app.main:app", host=cfg["host"], port=cfg["port"], reload=False)


if __name__ == "__main__":
    run()

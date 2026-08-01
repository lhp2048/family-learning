from fastapi import APIRouter, FastAPI
from fastapi.staticfiles import StaticFiles
import uvicorn

from app.config import WEB_DIR, load_config

app = FastAPI(title="Family Learning", version="0.1.0")


@app.get("/health")
def health():
    return {"status": "ok", "service": "family-learning"}


api_v1 = APIRouter(prefix="/api/v1")


@api_v1.get("/ping")
def ping():
    return {"pong": True}


app.include_router(api_v1)

if WEB_DIR.is_dir():
    app.mount("/", StaticFiles(directory=str(WEB_DIR), html=True), name="web")


def run():
    cfg = load_config()
    uvicorn.run("app.main:app", host=cfg["host"], port=cfg["port"], reload=False)


if __name__ == "__main__":
    run()

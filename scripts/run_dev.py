#!/usr/bin/env python3
"""Family Learning local dev server with hot reload."""

from __future__ import annotations

import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

os.environ.setdefault("PYTHONUNBUFFERED", "1")

import uvicorn  # noqa: E402

from app.config import load_config  # noqa: E402


def main() -> None:
    cfg = load_config()
    host = os.environ.get("LEARNING_DEV_HOST", "127.0.0.1")
    port = int(os.environ.get("LEARNING_DEV_PORT", str(cfg["port"])))
    reload = os.environ.get("LEARNING_DEV_RELOAD", "1") != "0"

    uvicorn.run(
        "app.main:app",
        host=host,
        port=port,
        reload=reload,
        reload_dirs=[str(ROOT / "app"), str(ROOT / "web")],
        log_level="info",
        access_log=True,
    )


if __name__ == "__main__":
    main()

from pathlib import Path
import os

import yaml

from app.runtime_paths import resolve_family_data_root

ROOT = Path(__file__).resolve().parent.parent
WEB_DIR = ROOT / "web"
CONFIG_PATH = ROOT / "config.yaml"
SEED_COURSES_PATH = Path(__file__).resolve().parent / "seed" / "courses.json"


def get_data_dir() -> Path:
    return resolve_family_data_root(
        product_id="family_learning",
        env_var="FAMILY_LEARNING_DATA_DIR",
        install_root=ROOT,
        legacy_relative="data",
    )


def get_db_path() -> Path:
    return get_data_dir() / "family_learning.db"


# Back-compat names — prefer get_data_dir()/get_db_path() at runtime
DATA_DIR = ROOT / "data"
DB_PATH = DATA_DIR / "family_learning.db"


def load_config():
    data = {}
    if CONFIG_PATH.is_file():
        data = yaml.safe_load(CONFIG_PATH.read_text(encoding="utf-8")) or {}
    server = data.get("server") or {}
    return {
        "host": server.get("host", "127.0.0.1"),
        "port": int(server.get("port", 18028)),
    }

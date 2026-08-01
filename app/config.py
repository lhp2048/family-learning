from pathlib import Path
import os

import yaml

ROOT = Path(__file__).resolve().parent.parent
WEB_DIR = ROOT / "web"
CONFIG_PATH = ROOT / "config.yaml"
SEED_COURSES_PATH = Path(__file__).resolve().parent / "seed" / "courses.json"


def get_data_dir() -> Path:
    env = os.environ.get("FAMILY_LEARNING_DATA_DIR")
    if env:
        return Path(env)
    return ROOT / "data"


def get_db_path() -> Path:
    return get_data_dir() / "family_learning.db"


# Back-compat names (resolved dynamically via helpers in db layer)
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

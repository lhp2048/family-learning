from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parent.parent
WEB_DIR = ROOT / "web"
CONFIG_PATH = ROOT / "config.yaml"


def load_config():
    data = {}
    if CONFIG_PATH.is_file():
        data = yaml.safe_load(CONFIG_PATH.read_text(encoding="utf-8")) or {}
    server = data.get("server") or {}
    return {
        "host": server.get("host", "127.0.0.1"),
        "port": int(server.get("port", 18028)),
    }

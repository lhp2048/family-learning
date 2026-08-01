### Task 1: 迁入 web/ 与 Python 包骨架

**Files:**
- Create: `app/__init__.py`, `app/main.py`, `app/config.py`
- Create: `config.yaml`, `pyproject.toml`
- Move: 现有前端 → `web/`（`index.html`, `*.js`, `*.html`, `vendor/`, 测试 js 可留 `web/` 或 `tests/`——测试文件放到仓库根 `tests/` 或保留 `web/` 旁；推荐：原型页与 js 进 `web/`，`*.test.js` 留根目录 `tests/js/` 或仍放 `web/` 便于就近。本任务：全部现有静态与 js 进 `web/`，含 `*.test.js`。）
- Modify: `.gitignore`, `README.md`

- [ ] **Step 1: 创建目录并移动前端**

```bash
cd family-learning
mkdir -p app web
# 移动（勿移 docs/ app/ .git/ 等）
git mv index.html courses-data.js mindmap-engines.js source-text.js \
  layout-adapters.js fishbone-view.js storyline-layout.js storyline-view.js \
  course-layout.html layout-compare.html fishbone-layout-options.html \
  storyline-approaches-preview.html storyline-products-preview.html \
  fishbone-view.test.js storyline-layout.test.js service.sh vendor \
  web/ 2>/dev/null || {
  # 若未跟踪用 mv
  mv index.html courses-data.js mindmap-engines.js source-text.js \
    layout-adapters.js fishbone-view.js storyline-layout.js storyline-view.js \
    course-layout.html layout-compare.html fishbone-layout-options.html \
    storyline-approaches-preview.html storyline-products-preview.html \
    fishbone-view.test.js storyline-layout.test.js vendor web/
  # 旧 service.sh 稍后被根入口替换：先移到 web/_old_service.sh 或直接删
  rm -f service.sh
}
```

注意：移动后删除旧根 `service.sh`（62597 预览），由 Task 3 新入口取代。

- [ ] **Step 2: 写 config.yaml 与 app/config.py**

`config.yaml`:

```yaml
server:
  host: 127.0.0.1
  port: 18028
```

`app/config.py`:

```python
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
```

- [ ] **Step 3: 写 app/main.py**

```python
from pathlib import Path
from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
import uvicorn

from app.config import WEB_DIR, load_config

app = FastAPI(title="Family Learning", version="0.1.0")

@app.get("/health")
def health():
    return {"status": "ok", "service": "family-learning"}

api = FastAPI()  # or APIRouter
# Prefer:
from fastapi import APIRouter
api_v1 = APIRouter(prefix="/api/v1")

@api_v1.get("/ping")
def ping():
    return {"pong": True}

app.include_router(api_v1)

# Static last: mount web at /
if WEB_DIR.is_dir():
    app.mount("/", StaticFiles(directory=str(WEB_DIR), html=True), name="web")

def run():
    cfg = load_config()
    uvicorn.run("app.main:app", host=cfg["host"], port=cfg["port"], reload=False)

if __name__ == "__main__":
    run()
```

**注意：** FastAPI 中 `mount("/", …)` 须在路由注册**之后**，且 `/health` 与 `/api/v1` 必须在 mount 之前注册（上例顺序正确）。

- [ ] **Step 4: pyproject.toml**

```toml
[project]
name = "family-learning"
version = "0.1.0"
description = "Family Learning — local knowledge tree service"
readme = "README.md"
requires-python = ">=3.10"
dependencies = [
  "fastapi>=0.115.0",
  "uvicorn[standard]>=0.32.0",
  "pyyaml>=6.0.2",
]

[project.scripts]
family-learning = "app.main:run"

[build-system]
requires = ["setuptools>=75.0"]
build-backend = "setuptools.build_meta"

[tool.setuptools.packages.find]
where = ["."]
include = ["app*"]
```

- [ ] **Step 5: 更新 .gitignore 与 README**

`.gitignore` 增加：`.venv/`、`__pycache__/`、`*.egg-info/`、`dist/`、`.server.pid`、`.server.log`

README 写明：Python 3.10+、`pip install -e .`、`./service.sh start`、端口 18028、运行时不需 Node。

- [ ] **Step 6: 本地验证**

```bash
cd family-learning
python3 -m venv .venv
. .venv/bin/activate
pip install -e .
family-learning &
sleep 1
curl -s http://127.0.0.1:18028/health
curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:18028/
# stop the background process
```

Expected: health JSON ok；`/` → 200。

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "$(cat <<'EOF'
refactor: scaffold FastAPI app and move UI into web/

EOF
)"
```

---


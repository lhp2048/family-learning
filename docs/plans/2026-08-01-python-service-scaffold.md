# family-learning Python Service Scaffold Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 family-learning 收成 Python + FastAPI 轻后端骨架：`app/` + `web/` + `deploy/`，端口 18028，托管现有原型并提供 `/health`。

**Architecture:** FastAPI 挂载 `web/` 静态资源；`config.yaml` 驱动 host/port；根目录 `service.sh` 转发 `deploy/service.sh`；`family-product.json` 声明 `python-service`。前端文件整体迁入 `web/`，业务 API 仅预留前缀。

**Tech Stack:** Python 3.10+、FastAPI、uvicorn、PyYAML、pip editable install。

## Global Constraints

- Spec: `docs/specs/2026-08-01-python-service-scaffold-design.md`
- 端口 **18028**；`packageType: python-service`
- 运行时**不依赖 Node**
- 精简对齐 mediacenter，不整仓克隆
- 首版不做 DB / 登录 / 真实业务 API

---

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

### Task 2: family-product.json

**Files:**
- Create: `family-product.json`

- [ ] **Step 1: 写入清单**

```json
{
  "manifestVersion": 1,
  "id": "family_learning",
  "title": "Family Learning",
  "subtitle": "家庭学习知识树（思维导图 / 知识脉络 / 知识树）",
  "version": "26.801.1200",
  "port": 18028,
  "defaultInstallDir": "~/family_learning",
  "zipNameHint": "family_learning.zip",
  "packageType": "python-service",
  "monorepoPath": "family-learning",
  "validateFiles": [
    "app/main.py",
    "config.yaml",
    "pyproject.toml",
    "family-product.json",
    "web/index.html",
    "INSTALL.txt",
    "install.sh",
    "service.sh"
  ],
  "healthPath": "/health",
  "endpoints": {
    "apiBasePath": "/api/v1",
    "healthPath": "/health",
    "webPath": "/"
  },
  "platforms": {
    "darwin": { "serviceScript": "service.sh" },
    "linux": { "serviceScript": "service.sh" },
    "windows": { "serviceScript": "service.bat" }
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add family-product.json
git commit -m "$(cat <<'EOF'
chore: add family-product.json for python-service

EOF
)"
```

---

### Task 3: deploy / service 入口（mac/linux 最小可用）

**Files:**
- Create: `deploy/service.sh`, `deploy/install.sh`, `deploy/INSTALL.txt`
- Create: `deploy/start_service.sh`, `deploy/stop_service.sh`（或内联在 service.sh）
- Create: root `service.sh`, `install.sh`, `INSTALL.txt`
- Create: `service.bat`, `install.bat`（薄封装，可调用 py/uvicorn）
- Optional: `deploy/mac/` 自启脚本可后补；首版 PID 文件启停即可

- [ ] **Step 1: deploy/service.sh**

支持：`start|stop|restart|status|install`  
- `install`：在仓库根创建 `.venv`，`pip install -e .`  
- `start`：若未运行则 `nohup .venv/bin/family-learning`（或 `python -m uvicorn app.main:app --host … --port …`），写 `.server.pid` / `.server.log`  
- `stop`：杀 pid  
- `status`：打印 pid 与 URL `http://127.0.0.1:18028/`  
从 `config.yaml` 读端口（可用 grep/python 一行），默认 18028。

- [ ] **Step 2: 根入口**

```bash
# service.sh
#!/usr/bin/env bash
exec bash "$(cd "$(dirname "$0")" && pwd)/deploy/service.sh" "$@"
```

`install.sh` → `deploy/service.sh install`  
`INSTALL.txt` 简短中文说明。

- [ ] **Step 3: 验证**

```bash
./service.sh install
./service.sh start
./service.sh status
curl -s http://127.0.0.1:18028/health
./service.sh stop
```

- [ ] **Step 4: Commit & push**

```bash
git add -A
git commit -m "$(cat <<'EOF'
feat: add deploy service scripts on port 18028

EOF
)"
git push
```

---

### Task 4: 文档与测试路径修正

**Files:**
- Modify: `README.md`, `docs/specs/*` 中若仍写旧路径/62597 的说明
- Note: `node --test web/storyline-layout.test.js`（路径更新）

- [ ] **Step 1: 全局搜旧路径**

```bash
rg -n '62597|learning-prototype|^\./service\.sh.*http' README.md docs/ web/ || true
```

修正端口与启动说明。

- [ ] **Step 2: 跑前端单测（可选 Node）与健康检查**

```bash
node --test web/storyline-layout.test.js
./service.sh start && curl -s http://127.0.0.1:18028/health && ./service.sh stop
```

- [ ] **Step 3: Commit & push**

```bash
git add -A
git commit -m "$(cat <<'EOF'
docs: update paths for web/ and port 18028

EOF
)"
git push
```

---

## Spec coverage

| Spec | Task |
| --- | --- |
| app/ + web/ + deploy/ | 1, 3 |
| FastAPI /health + static | 1 |
| port 18028 / config.yaml | 1, 3 |
| family-product.json | 2 |
| service.sh install/start/stop | 3 |
| 不依赖 Node 运行时 | 1, 3 |
| 文档路径 | 4 |

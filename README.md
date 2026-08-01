# family-learning

家庭学习知识树原型：思维导图 / 知识脉络 / 知识树。

## 目录

- `app/` — FastAPI 服务（挂载 `web/` 静态资源）
- `web/` — 前端原型（HTML / JS / 测试）
- `deploy/` — 服务脚本实现（对齐 family-mediacenter）
- `scripts/` — 开发运维与打包（`dev` / `setup_venv` / `build_and_pack`）
- `config.yaml` — host / port（默认 `18028`）

## 环境

- **运行时**只需 Python 3.10+（venv 由 `./service.sh install` 创建）
- 可选 Node 3.x 跑 `web/*.test.js` 前端单测

## 安装与服务（推荐）

与 family-mediacenter 一致，根目录 `./service.sh` 为薄转发：

```bash
./service.sh install              # 创建 .venv + 注册 launchd/systemd 自启动
./service.sh start                # 启动服务
./service.sh stop                 # 停止服务
./service.sh status               # 查看 launchd/systemd 与端口状态
./service.sh diagnose             # 检查绑定地址与 /health
./service.sh uninstall            # 移除自启动并停止
```

默认监听 `http://127.0.0.1:18028/`（可在 `config.yaml` 修改端口）。

健康检查：

```bash
curl -sf http://127.0.0.1:18028/health
```

### macOS：launchd 安装失败时的备选

部分 macOS 环境（Desktop 目录 TCC / launchd 权限）会导致 `./service.sh install` 的 launchd 注册失败。可先 `./service.sh install` 完成 venv 创建，再**前台启动**：

```bash
./deploy/mac/run_service.sh       # 前台运行（需已 install 出 .venv）
# 另开终端：
curl -sf http://127.0.0.1:18028/health
```

Windows / Linux 使用 `service.bat` 或 `./deploy/service.sh`（与 mediacenter 相同动作集）。

## 本地开发（热重载）

与 family-mediacenter 相同方案（无 yt-dlp / spider）：

```bash
./scripts/setup_venv.sh           # 首次初始化 .venv（可选，dev 会自动调用）
./scripts/dev.sh                  # 热重载，默认 http://127.0.0.1:18028/
# Windows: scripts\setup_venv.bat / scripts\dev.bat
```

环境变量（可选）：`LEARNING_DEV_HOST`、`LEARNING_DEV_PORT`、`LEARNING_DEV_RELOAD=0` 关闭重载。

## 构建与打包

```bash
./scripts/build_and_pack.sh       # 组装 dist/ 并输出 zip 到 dist_out/
```

产物含 `app/`、`web/`、`service.sh|bat`、平台 install/start 脚本；解压后按 `INSTALL.txt` 或 `./service.sh install` 部署。

### scripts 一览（对齐 mediacenter 通用运维）

| 脚本 | 说明 |
| --- | --- |
| `dev.sh` / `dev.bat` | 本地开发 + 热重载 |
| `run_dev.py` | dev 入口（uvicorn reload） |
| `setup_venv.sh` / `.bat` | 创建/修复 `.venv` |
| `build*.sh` / `pack*.sh` / `build_and_pack*` | 组装 dist 并打 zip |
| `validate_manifest.py` 等 | 打包辅助（与 MC 同套） |

未同步 mediacenter **产品专有**脚本：spider / TVBox / skill / WorkBuddy。

## 测试（可选，需 Node）

```bash
node --test web/storyline-layout.test.js
node --test web/fishbone-view.test.js
```

## 文档

- 设计：`docs/specs/2026-08-01-deploy-pack-align-mediacenter-design.md`
- 实现计划：`docs/plans/2026-08-01-deploy-pack-align-mediacenter.md`

由 `.superpowers/brainstorm/learning-prototype` 迁出，静态资源现位于 `web/`，与 `family-*` 兄弟项目平级。

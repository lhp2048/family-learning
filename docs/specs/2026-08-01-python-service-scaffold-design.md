# family-learning · 轻后端服务骨架设计

日期：2026-08-01  
范围：`family-learning` 仓库结构与本地服务部署  
状态：已批准（方案 A），待实现

## 背景

仓库由 brainstorm 静态原型迁出，目录扁平、仅有简易 `http.server` 预览，与 `family-mediacenter` 等兄弟产品的安装/服务形态不一致。产品方向为**轻后端服务**（非永久 static-web）：现在托管知识树前端，后续扩展课程/进度等 API。

## 目标

将 `family-learning` 收成与 family 家族一致的 **Python + FastAPI** 本地服务骨架：可 `install` / `start` / `stop`，默认端口 **18028**，首版托管现有 Web 原型并提供 `/health`。

## 已确认决策

| 项 | 选择 |
| --- | --- |
| 形态 | 轻后端服务（可演进） |
| 技术栈 | **Python 3.10+ + FastAPI + uvicorn** |
| Node | **运行时不需要**；可选保留 `node --test` 作开发测试 |
| 骨架策略 | **A · 精简对齐 mediacenter**（不整仓克隆） |
| 端口 | **18028** |
| packageType | `python-service` |

## 目标目录

```
family-learning/
  app/
    __init__.py
    main.py              # FastAPI app；挂载 web/；/health；/api/v1 预留
    config.py            # 读 config.yaml
  web/                   # 现有前端整体迁入（index.html、*.js、vendor…）
  deploy/
    service.sh / service.bat
    install.sh / install.bat
    INSTALL.txt
    mac/ linux/ windows/ # 或 scripts/ 平台脚本（对齐兄弟项目最小集）
    lib/                 # 若需共用安装辅助
  docs/
    specs/ plans/        # 已有文档保留
  config.yaml            # server.host / server.port=18028
  family-product.json
  pyproject.toml         # 包名 family_learning；入口 family-learning
  service.sh / service.bat   # 转发到 deploy/
  install.sh / install.bat
  README.md
  .gitignore
```

根目录现有前端文件（`index.html`、`storyline-*`、`courses-data.js`、`vendor/` 等）**迁入 `web/`**；根目录不再摊放静态资源（除 README / 配置 / 入口脚本）。

## 首版行为

| 能力 | 说明 |
| --- | --- |
| 静态托管 | FastAPI `StaticFiles` 挂载 `web/`，`/` → `index.html` |
| 健康检查 | `GET /health` → JSON `{ "status": "ok", ... }` |
| API 预留 | `/api/v1` 路由前缀存在；首版可仅有占位或空路由表 |
| 配置 | `config.yaml`：`server.host`（默认 `127.0.0.1`）、`server.port`（`18028`） |
| 服务脚本 | `./service.sh start\|stop\|restart\|status`（至少 mac/linux 可用；windows bat 入口对齐） |
| 产品清单 | `family-product.json`：`id`、`port: 18028`、`packageType: python-service`、`validateFiles`、`healthPath: /health` |

## 首版不做

- 数据库、登录、课程云同步、真实业务 API 实现
- 将布局引擎（storyline/mindmap）搬到后端
- Docker / 完整打包流水线（可后续按 mediacenter `scripts/build_and_pack` 补）
- 强制移除 Node；仅声明运行时不依赖 Node

## 依赖（最小）

`fastapi`、`uvicorn[standard]`、`pydantic-settings` 或等价读 YAML（`pyyaml`）、与 mediacenter 对齐的可编辑安装（`pip install -e .`）。

## 迁移注意

- 前端内相对路径（`./storyline-view.js`、`vendor/...`）保持在 `web/` 内相对引用，一般无需改
- 旧根目录 `service.sh`（62597 端口预览）由新服务脚本取代；文档中端口改为 18028
- 设计文档路径引用从「根目录文件」改为 `web/` 如有需要

## 成功标准

1. `pip install -e .` 后 `./service.sh start`（或等价）可在 `http://127.0.0.1:18028/` 打开知识树原型。
2. `GET /health` 返回成功。
3. 存在 `family-product.json`，字段与兄弟产品可识别。
4. 仓库根目录结构清晰：`app/` + `web/` + `deploy/`，不再是原型文件摊铺。

## 非目标（本阶段）

- 门户一键安装联调、跨产品 upgrade
- 完整 Windows 开机自启（可有 bat 入口，深度自启脚本可后补）
- 业务 API 与数据模型定稿

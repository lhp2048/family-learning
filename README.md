# family-learning

家庭学习知识树原型：思维导图 / 知识脉络 / 知识树。

## 目录

- `app/` — FastAPI 服务（挂载 `web/` 静态资源）
- `web/` — 前端原型（HTML / JS / 测试）
- `deploy/` — 服务脚本实现
- `config.yaml` — host / port（默认 `18028`）

## 环境

- Python 3.10+
- 运行时不需 Node（静态 UI 由 FastAPI 托管；可选 Node 跑前端单测）

## 安装与启动

**方式 A — 手动安装：**

```bash
cd family-learning
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -e .
./service.sh start
```

**方式 B — 一键安装并启动：**

```bash
./service.sh install
./service.sh start
```

默认监听 `http://127.0.0.1:18028/`（可在 `config.yaml` 修改端口）。  
健康检查：`curl -s http://127.0.0.1:18028/health`

## 测试（可选，需 Node）

```bash
node --test web/storyline-layout.test.js
node --test web/fishbone-view.test.js
```

## 文档

- 设计：`docs/specs/`
- 实现计划：`docs/plans/`

由 `.superpowers/brainstorm/learning-prototype` 迁出，静态资源现位于 `web/`，与 `family-*` 兄弟项目平级。

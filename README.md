# family-learning

家庭学习知识树原型：思维导图 / 知识脉络 / 知识树。

## 环境

- Python 3.10+
- 运行时不需 Node（静态 UI 由 FastAPI 托管）

## 安装与启动

```bash
cd family-learning
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -e .
./service.sh start
```

默认监听 `http://127.0.0.1:18028/`（可在 `config.yaml` 修改端口）。

## 测试

```bash
node --test web/storyline-layout.test.js
node --test web/fishbone-view.test.js
```

## 文档

- 设计：`docs/specs/`
- 实现计划：`docs/plans/`

由 `.superpowers/brainstorm/learning-prototype` 迁出，与 `family-*` 兄弟项目平级。

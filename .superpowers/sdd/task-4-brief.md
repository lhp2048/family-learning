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

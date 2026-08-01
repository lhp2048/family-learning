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


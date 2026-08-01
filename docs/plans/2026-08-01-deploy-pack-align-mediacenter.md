# Align Deploy/Pack with MediaCenter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 family-learning 的部署、打包、运行脚本完整对齐 family-mediacenter（去 spider/skill），含 launchd/systemd、build_and_pack zip。

**Architecture:** 从 `../family-mediacenter/deploy` 与 `scripts` 复制通用文件，改写产品标识（learning、18028、`com.family.smart.learning`）；`build.sh` 组装 `app/`+`web/`；根入口薄转发；替换现有 PID 版 `deploy/service.sh`。

**Tech Stack:** bash/bat、Python 辅助脚本（validate/bump/zip）、launchd、systemd user、FastAPI 现有入口。

## Global Constraints

- Spec: `docs/specs/2026-08-01-deploy-pack-align-mediacenter-design.md`
- 端口 **18028**；health **`/health`**；label **`com.family.smart.learning`**
- 不拷贝 skills / spider / mcp / docker-compose / WorkBuddy
- Source of truth to copy: `/Users/muxin/Desktop/family-smart/family-mediacenter/`
- Target: `/Users/muxin/Desktop/family-smart/family-learning/`

---

### Task 1: 移植 deploy/lib + 三端平台脚本

**Files:**
- Create/Replace under `deploy/lib/`, `deploy/mac/`, `deploy/linux/`, `deploy/windows/`
- Replace `deploy/service.sh`, `deploy/service.bat`, `deploy/install.sh`, `deploy/install.bat`, `deploy/INSTALL.txt`
- Replace root `service.sh`, `service.bat`, `install.sh`, `install.bat`, `INSTALL.txt`

- [x] **Step 1: 复制 mediacenter deploy 树（排除无关）**

```bash
MC=/Users/muxin/Desktop/family-smart/family-mediacenter
LR=/Users/muxin/Desktop/family-smart/family-learning
# backup old PID scripts
mkdir -p "$LR/.superpowers/sdd/backup-pid-deploy"
cp "$LR/deploy/service.sh" "$LR/.superpowers/sdd/backup-pid-deploy/" 2>/dev/null || true

rm -rf "$LR/deploy/lib" "$LR/deploy/mac" "$LR/deploy/linux" "$LR/deploy/windows"
cp -R "$MC/deploy/lib" "$MC/deploy/mac" "$MC/deploy/linux" "$MC/deploy/windows" "$LR/deploy/"
cp "$MC/deploy/service.sh" "$MC/deploy/service.bat" \
   "$MC/deploy/install.sh" "$MC/deploy/install.bat" \
   "$MC/deploy/INSTALL.txt" "$LR/deploy/"
```

- [x] **Step 2: 全局改写产品标识**

在 `deploy/` 内（含 lib/mac/linux/windows）替换：

| From | To |
| --- | --- |
| `family-mediacenter` / `family_mediacenter` | `family-learning` / `family_learning` |
| `Family Media Center` / `mediacenter`（路径/文案语境） | `Family Learning` / `learning` |
| `com.family.smart.mediacenter` | `com.family.smart.learning` |
| `com.family.mediacenter.service`（legacy） | `com.family.learning.service`（或删除 legacy） |
| 默认端口 `18026` | `18028` |
| `MEDIACENTER_` 环境变量前缀 | `LEARNING_`（并改函数名 `mediacenter_*` → `learning_*` 或保持通用名） |
| `show_mediacenter_python_info` | `show_learning_python_info`（或通用 `show_python_info`） |

优先用 `rg` 扫残留 `mediacenter|18026|Media Center`。

`paths.sh`：确保 `APP_ROOT` 解析到含 `pyproject.toml` + `app/main.py` + `web/` 的根。

- [x] **Step 3: 根入口与 INSTALL**

```bash
# root thin wrappers like mediacenter
cat > "$LR/service.sh" <<'EOF'
#!/usr/bin/env bash
exec bash "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/deploy/service.sh" "$@"
EOF
chmod +x "$LR/service.sh" "$LR/deploy/service.sh" "$LR/deploy/mac/"*.sh "$LR/deploy/linux/"*.sh
cp "$LR/deploy/INSTALL.txt" "$LR/INSTALL.txt"
# install.sh → deploy/service.sh install（与 MC 一致）
cp "$MC/install.sh" "$LR/install.sh"   # then rewrite paths/names if needed
cp "$MC/install.bat" "$LR/service.bat" "$LR/install.bat" 2>/dev/null || true
# Fix bat roots similarly
```

更新 `INSTALL.txt` 为 Family Learning、端口 18028、无 yt-dlp/aria2 说明。

- [x] **Step 4: mac 冒烟**

```bash
cd "$LR"
./service.sh install --port 18028
./service.sh status
curl -sf http://127.0.0.1:18028/health
./service.sh diagnose || true
# leave running or stop for next tasks; prefer stop before pack if needed
./service.sh stop || true
```

- [x] **Step 5: Commit**

```bash
git add deploy service.sh service.bat install.sh install.bat INSTALL.txt
git commit -m "$(cat <<'EOF'
feat(deploy): align service scripts with family-mediacenter

EOF
)"
```

---

### Task 2: 移植 scripts 打包流水线（无 skill）

**Files:**
- Create: `scripts/build.sh`, `pack.sh`, `build_and_pack.sh` (+ `.bat` 对应)
- Create: `scripts/setup_venv.sh|.bat`
- Copy Python helpers: `make_zip.py`, `validate_manifest.py`, `bump_manifest_version.py`, `read_manifest_field.py`, `write_package_info.py`, `normalize_shell.py`
- Do **not** copy: `sync_skill_manifest.py`, skill installers, spider scripts
- Modify: `.gitignore` for `dist/`, `dist_out/`, `logs/`
- Modify: `family-product.json` build + validateFiles

- [x] **Step 1: 复制并改写 helpers**

```bash
MC=.../family-mediacenter
LR=.../family-learning
mkdir -p "$LR/scripts"
for f in make_zip.py validate_manifest.py bump_manifest_version.py \
         read_manifest_field.py write_package_info.py normalize_shell.py \
         setup_venv.sh setup_venv.bat build.bat pack.bat build_and_pack.bat \
         build_and_pack.sh pack.sh build.sh; do
  cp "$MC/scripts/$f" "$LR/scripts/$f"
done
# Rewrite mediacenter → learning, 18026 → 18028 inside scripts/
```

- [x] **Step 2: 重写 `scripts/build.sh` 核心**

组装逻辑（替换 MC 的 skills/mcp/downloads）：

```bash
# Essential lines concept:
rm -rf "${DIST}"
mkdir -p "${DIST}/scripts/lib" "${DIST}/logs" "${DIST}/data"
cp -R "${ROOT}/app" "${DIST}/app"
cp -R "${ROOT}/web" "${DIST}/web"
find "${DIST}" -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null || true
cp "${ROOT}/config.yaml" "${ROOT}/pyproject.toml" "${ROOT}/family-product.json" "${DIST}/"
cp "${ROOT}/deploy/INSTALL.txt" "${DIST}/INSTALL.txt"
# service/install sh|bat from deploy → DIST root
# platform scripts → DIST/scripts (+ lib)
# normalize_shell + validate_manifest
# NO skills, NO mcp_server, NO docker-compose unless exists
```

- [x] **Step 3: 改写 `pack.sh`**

去掉 `sync_skill_manifest.py` 调用；保留 bump（或简化为不 bump 若怕脏工作区——**保留 bump 与 MC 一致**）、validate、make_zip、write_package_info。

- [x] **Step 4: 更新 `family-product.json`**

增加：

```json
"build": {
  "windows": "scripts\\build_and_pack.bat",
  "mac": "./scripts/build_and_pack.sh",
  "linux": "./scripts/build_and_pack.sh",
  "notes": "解压后 install.bat|install.sh 或 service.bat|service.sh <action>"
},
"validateFiles": [
  "app/main.py",
  "web/index.html",
  "config.yaml",
  "pyproject.toml",
  "family-product.json",
  "INSTALL.txt",
  "install.sh",
  "install.bat",
  "service.sh",
  "service.bat",
  "scripts/install_service_mac.sh",
  "scripts/install_service_linux.sh",
  "scripts/start_service_mac.sh",
  "scripts/start_service_linux.sh"
]
```

（Windows bat 名以实际 `deploy/windows` 拷到 dist/scripts 后的文件名为准，与 MC validate 列表对齐。）

- [x] **Step 5: .gitignore**

```
dist/
dist_out/
logs/
.venv/
```

- [x] **Step 6: 跑打包并抽检**

```bash
cd family-learning
./scripts/build_and_pack.sh
test -f dist/app/main.py && test -f dist/web/index.html
test -f dist_out/family_learning.zip   # or zipNameHint
unzip -l dist_out/*.zip | head
```

- [x] **Step 7: Commit**

```bash
git add scripts family-product.json .gitignore
git commit -m "$(cat <<'EOF'
feat(scripts): add build_and_pack pipeline aligned with mediacenter

EOF
)"
```

---

### Task 3: README + 文档 + 端到端验证

**Files:**
- Modify: `README.md`
- Modify: design/plan status lines if needed

- [x] **Step 1: README**

写明：

```bash
./service.sh install
./service.sh start|stop|status|diagnose|uninstall
./scripts/build_and_pack.sh   # → dist_out/
```

端口 18028；运行时只需 Python 3.10+。

- [x] **Step 2: 端到端**

```bash
./service.sh uninstall 2>/dev/null || true
./service.sh install
curl -sf http://127.0.0.1:18028/health
./scripts/build_and_pack.sh
./service.sh status
```

- [x] **Step 3: Commit & push**

```bash
git add README.md docs/
git commit -m "$(cat <<'EOF'
docs: document mediacenter-aligned deploy and pack

EOF
)"
git push
```

---

## Spec coverage

| Spec | Task |
| --- | --- |
| deploy lib + mac/linux/windows | 1 |
| 动作集合 install…uninstall/diagnose | 1 |
| build_and_pack + dist 含 web/ | 2 |
| family-product build 字段 | 2 |
| 去掉 skill/spider | 1–2 |
| README / 验证 | 3 |

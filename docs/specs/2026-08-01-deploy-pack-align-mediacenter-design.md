# family-learning · 部署/打包对齐 mediacenter 设计

日期：2026-08-01  
范围：`family-learning` 的 `deploy/`、`scripts/`、根入口、`family-product.json`  
状态：已批准  
参考：`family-mediacenter` 的 deploy / scripts / family-product 方案

## 背景

当前 `family-learning` 仅有精简 PID 启停（`deploy/service.sh`），与 `family-mediacenter` 的平台自启、diagnose/uninstall、`build_and_pack` zip 流水线不一致。已确认做 **完整对齐（方案 1）**。

## 目标

部署、打包、运行脚本在**目录结构、动作语义、产物形态**上对齐 mediacenter；产品差异（端口、包名、静态 `web/`、无 spider/skill）单独改写。

## 已确认决策

| 项 | 选择 |
| --- | --- |
| 对齐深度 | **完整对齐**（运行+安装自启+打包） |
| 策略 | 从 mediacenter **复制并改写**，非运行时引用 monorepo |
| 去掉 | spider / TVBox / skills / mcp / docker-compose / WorkBuddy |
| 纳入 dist | `app/`、`web/`、`config.yaml`、`pyproject.toml`、deploy 脚本、`family-product.json` |
| 端口 / health | **18028** / `/health` |
| launchd label | `com.family.smart.learning` |

## 目标目录

```
family-learning/
  service.sh / service.bat          → deploy/
  install.sh / install.bat          → deploy/service.sh|bat install
  INSTALL.txt                       ← deploy/INSTALL.txt 同步或根副本
  deploy/
    service.sh | service.bat
    install.sh | install.bat
    INSTALL.txt
    lib/     paths.sh, service_common.sh, resolve_python.sh
    mac/     install|start|stop|restart|run_service_*.sh
    linux/   同上
    windows/ 对应 .bat
  scripts/
    build.sh|.bat, pack.sh|.bat, build_and_pack.sh|.bat
    setup_venv.sh|.bat
    make_zip.py, validate_manifest.py, bump_manifest_version.py
    read_manifest_field.py, write_package_info.py, normalize_shell.py
    # 可选：dev.sh 调 uvicorn；不做 skill 安装脚本
  dist/          # build 输出（gitignore）
  dist_out/      # zip 输出（gitignore）
  family-product.json   # 含 build 字段
  config.yaml
  app/ web/
```

## 动作语义（与 mediacenter 一致）

| Action | 行为 |
| --- | --- |
| `install` | 创建 `.venv`、`pip install -e .`、注册平台自启 |
| `start` / `stop` / `restart` | 平台脚本启停 |
| `status` | 是否已安装自启、进程/端口、健康检查摘要 |
| `diagnose` | bind + `/health` |
| `uninstall` | 移除自启并停止 |
| `./scripts/build_and_pack.sh` | `build` → `pack` → `dist_out/*.zip` |

### build 组装内容

- `app/`（去 `__pycache__`）、`web/`、`config.yaml`、`pyproject.toml`、`family-product.json`
- 根级 `service.sh|bat`、`install.sh|bat`、`INSTALL.txt`（来自 deploy）
- 平台脚本进 `dist/scripts/`（及 `scripts/lib/`），与 mediacenter 布局一致，便于解压后 `./service.sh install`

### pack

- `validate_manifest.py` 校验 `validateFiles`（相对 dist）
- `bump_manifest_version.py`（可选与 mediacenter 同行为）
- `make_zip.py` → `dist_out/family_learning.zip`（名从 manifest `zipNameHint`）
- **不**调用 `sync_skill_manifest.py`

## family-product.json 增补

- `packageType`: `python-service`（已有）
- `port`: `18028`
- `build.mac` / `build.linux` / `build.windows` 指向 `scripts/build_and_pack.*`
- `validateFiles` 覆盖解压后必需文件（含 `app/main.py`、`web/index.html`、入口脚本、平台脚本最小集）
- 无 `skills` 节（或空，与「不做 skill」一致）

## 替换关系

| 现有 | 处理后 |
| --- | --- |
| 精简 PID `deploy/service.sh` | 由 mediacenter 风格 `deploy/service.sh` + `mac|linux|windows` 取代 |
| 无 `scripts/` | 新增 build/pack 流水线 |
| README 仅 PID 说明 | 改为 `./service.sh install|start` 与打包说明 |

## 成功标准

1. macOS：`./service.sh install` 后 launchd 可拉起，`curl :18028/health` 成功；`uninstall` 可移除。
2. `./scripts/build_and_pack.sh` 产出可解压安装的 zip（至少在 mac 上验证解压后 `./service.sh start` 或 install）。
3. 根入口与 `deploy/service.sh` 动作集合与 mediacenter 一致（无 spider 专用动作）。
4. 仓库不包含 mediacenter 专有 skills/spider/mcp 脚本。

## 非目标

- 跨产品门户联调、自动升级协议变更
- 业务 API / 前端功能改动
- 完整在本机跑通 Windows/Linux CI（脚本到位即可；Linux/Windows 以脚本存在 + 静态审查为主，有环境再实测）

## 风险与注意

- `paths.sh` / `service_common.sh` 内硬编码的 mediacenter 名、默认端口、health path 必须改为 learning / 18028
- Windows 双重要定向同日志问题在移植 bat 时避免
- `dist/`、`dist_out/`、`.venv/`、`logs/` 写入 `.gitignore`

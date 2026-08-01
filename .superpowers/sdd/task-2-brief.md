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


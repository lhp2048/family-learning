#!/usr/bin/env bash
# Assemble family_learning dist for zip deploy
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
DIST="${ROOT}/dist"

PYTHON="python3"
if [[ -x "${ROOT}/.venv/bin/python" ]]; then
  PYTHON="${ROOT}/.venv/bin/python"
fi

echo "==> 组装 dist"
rm -rf "${DIST}"
mkdir -p "${DIST}/scripts/lib" "${DIST}/data" "${DIST}/logs"

cp -R "${ROOT}/app" "${DIST}/app"
cp -R "${ROOT}/web" "${DIST}/web"
find "${DIST}" -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null || true

SEED_JSON="${DIST}/app/seed/courses.json"
if [[ ! -f "${SEED_JSON}" ]]; then
  echo "ERROR: dist 缺少 seed 数据: ${SEED_JSON}" >&2
  exit 1
fi

cp "${ROOT}/config.yaml" "${DIST}/config.yaml"
cp "${ROOT}/pyproject.toml" "${DIST}/pyproject.toml"
cp "${ROOT}/family-product.json" "${DIST}/family-product.json"
cp "${ROOT}/deploy/INSTALL.txt" "${DIST}/INSTALL.txt"

for name in service install; do
  [[ -f "${ROOT}/deploy/${name}.bat" ]] && cp "${ROOT}/deploy/${name}.bat" "${DIST}/${name}.bat"
  [[ -f "${ROOT}/deploy/${name}.sh" ]] && cp "${ROOT}/deploy/${name}.sh" "${DIST}/${name}.sh"
done

cp "${ROOT}/deploy/windows/"*.bat "${DIST}/scripts/" 2>/dev/null || true
cp "${ROOT}/deploy/linux/"*.sh "${DIST}/scripts/"
cp "${ROOT}/deploy/mac/"*.sh "${DIST}/scripts/"
cp "${ROOT}/deploy/lib/"*.sh "${DIST}/scripts/lib/" 2>/dev/null || true

chmod +x "${DIST}/scripts/"*.sh "${DIST}/"*.sh 2>/dev/null || true
chmod +x "${DIST}/scripts/lib/"*.sh 2>/dev/null || true

"${PYTHON}" "${SCRIPT_DIR}/normalize_shell.py" "${ROOT}/deploy" "${DIST}"

"${PYTHON}" "${SCRIPT_DIR}/validate_manifest.py" "${ROOT}/family-product.json" --dist "${DIST}"

echo ""
echo "构建完成: ${DIST}"
echo "打 zip: ${ROOT}/scripts/pack.sh"

/** Full-screen course admin + three-step import wizard. */

function shortId(len = 8) {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += alphabet[(Math.random() * alphabet.length) | 0];
  }
  return out;
}

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function countTreeNodes(root) {
  if (!root) return 0;
  let n = 1;
  (root.children || []).forEach((c) => { n += countTreeNodes(c); });
  return n;
}

function previewTreeText(root, depth = 0) {
  if (!root) return '';
  const pad = '  '.repeat(depth);
  const id = root.id || '';
  const title = (root.title || '').replace(/\s+/g, ' ').trim();
  const desc = (root.desc || '').replace(/\s+/g, ' ').trim();
  const lines = [`${pad}[${id}] ${title}${desc ? ' | ' + desc : ''}`];
  (root.children || []).forEach((c) => {
    lines.push(previewTreeText(c, depth + 1));
  });
  return lines.join('\n');
}

function downloadText(filename, text) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * @param {object} opts
 * @returns {{ open: Function, close: Function }}
 */
export function mountCourseAdmin({
  rootEl,
  wizardEl,
  api,
  parseImportCourseText,
  treeToApiNodes,
  prefixNodeIds,
  serializeFromDetail,
  onOpenLearning,
  onCoursesChanged
}) {
  const listEl = rootEl.querySelector('#admin-course-list');
  const detailEl = rootEl.querySelector('#admin-detail');
  const searchEl = rootEl.querySelector('#admin-search');
  const stepBody = wizardEl.querySelector('#import-step-body');
  const btnPrev = wizardEl.querySelector('#import-prev');
  const btnNext = wizardEl.querySelector('#import-next');
  const btnCancel = wizardEl.querySelector('#import-cancel');

  let summaries = [];
  let selectedId = '';
  let selectedDetail = null;
  let filter = '';
  let busy = false;

  /** @type {{ step: number, text: string, parsed: any, title: string, subject: string, error: string }} */
  let wizard = {
    step: 1,
    text: '',
    parsed: null,
    title: '',
    subject: '',
    error: ''
  };

  function setOpen(el, open) {
    el.classList.toggle('open', open);
    el.setAttribute('aria-hidden', open ? 'false' : 'true');
  }

  function renderList() {
    const q = filter.trim().toLowerCase();
    const items = summaries.filter((s) => {
      if (!q) return true;
      return String(s.title || '').toLowerCase().includes(q);
    });
    if (!items.length) {
      listEl.innerHTML = '<p class="admin-list-empty">暂无匹配课程</p>';
      return;
    }
    listEl.innerHTML = '';
    items.forEach((s) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'admin-course' + (s.id === selectedId ? ' on' : '');
      btn.innerHTML =
        `<div class="name">${escapeHtml(s.title)}</div>` +
        `<div class="sub">${escapeHtml(s.subject || '未分科')} · ${s.node_count ?? 0} 点</div>`;
      btn.addEventListener('click', () => { selectCourse(s.id); });
      listEl.appendChild(btn);
    });
  }

  function renderEmptyDetail(msg) {
    detailEl.innerHTML = `<p class="admin-empty">${escapeHtml(msg || '选择左侧课程，或新建 / 导入')}</p>`;
  }

  function renderDetail() {
    if (!selectedDetail) {
      renderEmptyDetail();
      return;
    }
    const d = selectedDetail;
    let preview = '';
    try {
      preview = serializeFromDetail(d) || '';
    } catch (err) {
      preview = `（预览失败：${err.message || err}）`;
    }
    detailEl.innerHTML = `
      <div class="admin-detail-form">
        <label>标题
          <input type="text" id="admin-title-input" value="${escapeHtml(d.title || '')}" />
        </label>
        <label>学科
          <input type="text" id="admin-subject-input" value="${escapeHtml(d.subject || '')}" placeholder="可选" />
        </label>
        <div class="admin-detail-actions">
          <button type="button" id="admin-save-meta" class="accent">保存元数据</button>
          <button type="button" id="admin-open-learn">打开学习</button>
          <button type="button" id="admin-export">导出源码</button>
          <button type="button" id="admin-delete" class="danger">删除</button>
        </div>
        <div class="admin-meta-line">id：${escapeHtml(d.id)} · ${d.nodes?.length ?? 0} 个节点</div>
        <pre class="admin-preview" id="admin-preview">${escapeHtml(preview)}</pre>
      </div>
    `;
    detailEl.querySelector('#admin-save-meta').addEventListener('click', () => saveMeta());
    detailEl.querySelector('#admin-open-learn').addEventListener('click', () => openLearning(d.id));
    detailEl.querySelector('#admin-export').addEventListener('click', () => exportDetail(d));
    detailEl.querySelector('#admin-delete').addEventListener('click', () => deleteSelected(d.id));
  }

  async function refreshSummaries() {
    summaries = (await api.listCourses()) || [];
    if (selectedId && !summaries.some((s) => s.id === selectedId)) {
      selectedId = '';
      selectedDetail = null;
    }
    renderList();
    if (selectedId) {
      try {
        selectedDetail = await api.getCourse(selectedId);
        renderDetail();
      } catch {
        selectedId = '';
        selectedDetail = null;
        renderEmptyDetail();
      }
    } else {
      renderEmptyDetail();
    }
  }

  async function selectCourse(id) {
    if (busy) return;
    busy = true;
    selectedId = id;
    renderList();
    detailEl.innerHTML = '<p class="admin-empty">加载中…</p>';
    try {
      selectedDetail = await api.getCourse(id);
      renderDetail();
    } catch (err) {
      selectedDetail = null;
      renderEmptyDetail('加载失败：' + (err.message || err));
    } finally {
      busy = false;
    }
  }

  async function saveMeta() {
    if (!selectedDetail || busy) return;
    const title = detailEl.querySelector('#admin-title-input')?.value?.trim() || '';
    const subject = detailEl.querySelector('#admin-subject-input')?.value?.trim() || '';
    if (!title) {
      alert('标题不能为空');
      return;
    }
    busy = true;
    try {
      selectedDetail = await api.updateCourse(selectedDetail.id, { title, subject });
      await onCoursesChanged();
      await refreshSummaries();
      alert('已保存');
    } catch (err) {
      alert('保存失败：' + (err.message || err));
    } finally {
      busy = false;
    }
  }

  async function openLearning(courseId) {
    if (busy) return;
    try {
      await onOpenLearning(courseId);
    } catch (err) {
      alert('打开失败：' + (err.message || err));
    }
  }

  function exportDetail(detail) {
    try {
      const text = serializeFromDetail(detail);
      const name = (detail.title || detail.id || 'course').replace(/[^\w\u4e00-\u9fff.-]+/g, '_');
      downloadText(`${name}.txt`, text);
    } catch (err) {
      alert('导出失败：' + (err.message || err));
    }
  }

  async function deleteSelected(id) {
    if (busy) return;
    if (!confirm('将删除课程及其全部进度，且不可恢复。确定？')) return;
    busy = true;
    try {
      await api.deleteCourse(id);
      selectedId = '';
      selectedDetail = null;
      await onCoursesChanged();
      await refreshSummaries();
    } catch (err) {
      alert('删除失败：' + (err.message || err));
    } finally {
      busy = false;
    }
  }

  async function createNewCourse() {
    if (busy) return;
    const title = prompt('新课程标题');
    if (!title || !title.trim()) return;
    const subject = prompt('学科（可留空）', '') || '';
    const id = 'course-' + shortId(8);
    busy = true;
    try {
      const created = await api.createCourse({
        id,
        title: title.trim(),
        subject: subject.trim() || null,
        nodes: [{
          id: `${id}:root`,
          title: title.trim(),
          parent_id: null,
          sort_order: 0,
          child_groups: []
        }]
      });
      await onCoursesChanged();
      await refreshSummaries();
      if (created?.id) {
        busy = false;
        await selectCourse(created.id);
      }
    } catch (err) {
      alert('新建失败：' + (err.message || err));
    } finally {
      busy = false;
    }
  }

  function resetWizard() {
    wizard = { step: 1, text: '', parsed: null, title: '', subject: '', error: '' };
  }

  function openWizard() {
    resetWizard();
    setOpen(wizardEl, true);
    renderWizard();
  }

  function closeWizard() {
    setOpen(wizardEl, false);
    resetWizard();
  }

  function renderWizard() {
    const { step } = wizard;
    btnPrev.disabled = step <= 1 || busy;
    btnNext.disabled = busy;
    btnCancel.disabled = busy;
    if (step === 1) {
      btnNext.textContent = '下一步';
      stepBody.innerHTML = `
        <p class="admin-wizard-hint">粘贴课程源码，或选择 .txt / .md 文件。导入将始终创建一门新课。</p>
        <textarea id="import-text" class="admin-import-text" spellcheck="false" placeholder="粘贴源码…">${escapeHtml(wizard.text)}</textarea>
        <label class="admin-file-label">选择文件
          <input type="file" id="import-file" accept=".txt,.md,text/plain" />
        </label>
      `;
      const ta = stepBody.querySelector('#import-text');
      ta.addEventListener('input', () => { wizard.text = ta.value; });
      stepBody.querySelector('#import-file').addEventListener('change', async (ev) => {
        const file = ev.target.files && ev.target.files[0];
        if (!file) return;
        try {
          wizard.text = await file.text();
          ta.value = wizard.text;
        } catch (err) {
          alert('读取文件失败：' + (err.message || err));
        }
      });
    } else if (step === 2) {
      btnNext.textContent = '下一步';
      if (wizard.error) {
        stepBody.innerHTML = `<p class="admin-wizard-err">${escapeHtml(wizard.error)}</p>`;
        btnNext.disabled = true;
        return;
      }
      const p = wizard.parsed;
      const nodeCount = countTreeNodes(p.root);
      const preview = previewTreeText(p.root);
      const warns = (p.warnings || []).map((w) => `<li>${escapeHtml(w)}</li>`).join('');
      stepBody.innerHTML = `
        <p class="admin-wizard-hint">解析成功：共 <strong>${nodeCount}</strong> 个节点。建议标题：${escapeHtml(p.suggestedTitle)}</p>
        ${warns ? `<ul class="admin-wizard-warn">${warns}</ul>` : ''}
        <pre class="admin-preview">${escapeHtml(preview)}</pre>
      `;
    } else {
      btnNext.textContent = '创建课程';
      stepBody.innerHTML = `
        <p class="admin-wizard-hint">确认后将新建课程（节点 id 会加课程前缀）。</p>
        <label>标题
          <input type="text" id="import-title-input" value="${escapeHtml(wizard.title)}" />
        </label>
        <label>学科
          <input type="text" id="import-subject-input" value="${escapeHtml(wizard.subject)}" placeholder="可选" />
        </label>
        <label class="admin-check">
          <input type="checkbox" id="import-open-after" checked />
          创建后打开学习
        </label>
      `;
      stepBody.querySelector('#import-title-input').addEventListener('input', (e) => {
        wizard.title = e.target.value;
      });
      stepBody.querySelector('#import-subject-input').addEventListener('input', (e) => {
        wizard.subject = e.target.value;
      });
    }
  }

  async function wizardNext() {
    if (busy) return;
    if (wizard.step === 1) {
      const text = (wizard.text || '').trim();
      if (!text) {
        alert('请先粘贴或选择源码文件');
        return;
      }
      try {
        wizard.parsed = parseImportCourseText(wizard.text);
        wizard.error = '';
        wizard.title = wizard.parsed.suggestedTitle || '未命名课程';
        wizard.subject = '';
        wizard.step = 2;
      } catch (err) {
        wizard.parsed = null;
        wizard.error = String(err.message || err);
        wizard.step = 2;
      }
      renderWizard();
      return;
    }
    if (wizard.step === 2) {
      if (wizard.error || !wizard.parsed) return;
      wizard.step = 3;
      renderWizard();
      return;
    }
    // step 3 → create
    const title = (wizard.title || '').trim();
    if (!title) {
      alert('标题不能为空');
      return;
    }
    const subject = (wizard.subject || '').trim();
    const openAfter = !!stepBody.querySelector('#import-open-after')?.checked;
    const courseId = 'imp-' + shortId(8);
    busy = true;
    renderWizard();
    try {
      const root2 = prefixNodeIds(wizard.parsed.root, courseId + ':');
      const nodes = treeToApiNodes(root2);
      const resources = {};
      function collectRes(n) {
        if (n.resources?.length) resources[n.id] = n.resources;
        (n.children || []).forEach(collectRes);
      }
      collectRes(root2);
      const created = await api.createCourse({
        id: courseId,
        title,
        subject: subject || null,
        source_text: wizard.text,
        meta: { resources },
        nodes
      });
      closeWizard();
      await onCoursesChanged();
      await refreshSummaries();
      if (created?.id) {
        busy = false;
        await selectCourse(created.id);
        if (openAfter) await onOpenLearning(created.id);
      }
    } catch (err) {
      alert('导入失败：' + (err.message || err));
    } finally {
      busy = false;
      if (wizardEl.classList.contains('open')) renderWizard();
    }
  }

  function wizardPrev() {
    if (busy || wizard.step <= 1) return;
    wizard.step -= 1;
    if (wizard.step === 1) wizard.error = '';
    renderWizard();
  }

  async function open() {
    setOpen(rootEl, true);
    filter = searchEl.value || '';
    selectedId = selectedId || '';
    await refreshSummaries();
  }

  function close() {
    closeWizard();
    setOpen(rootEl, false);
  }

  rootEl.querySelector('#admin-back').addEventListener('click', () => close());
  rootEl.querySelector('#admin-new').addEventListener('click', () => createNewCourse());
  rootEl.querySelector('#admin-import').addEventListener('click', () => openWizard());
  searchEl.addEventListener('input', () => {
    filter = searchEl.value || '';
    renderList();
  });
  btnPrev.addEventListener('click', () => wizardPrev());
  btnNext.addEventListener('click', () => wizardNext());
  btnCancel.addEventListener('click', () => closeWizard());

  return { open, close };
}

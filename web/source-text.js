/**
 * Plain-text source view for course knowledge trees.
 *
 * Format:
 *   # 课程名 · courseId
 *   [nodeId] 标题 | 简介
 *     @[sequence]
 *     [a] 阶段一 | ...
 *     [b] 阶段二 | ...
 *     @[parallel]
 *     [c] 并列主题 | ...
 *       @video 资源 | 元信息
 *
 * @[sequence] / @[parallel] 标记其后子节点所属分组（可多组混合）。
 * 若省略分组标记，则整组子节点视为 parallel。
 */

const RES_TYPES = new Set(['video', 'ebook', 'quiz', 'note']);

export function countNodes(root) {
  let n = 1;
  (root.children || []).forEach((c) => {
    n += countNodes(c);
  });
  return n;
}

export function maxDepth(node, d = 0) {
  if (!node.children || !node.children.length) return d;
  return Math.max(...node.children.map((c) => maxDepth(c, d + 1)));
}

function normalizeGroups(node) {
  if (node.childGroups && node.childGroups.length) {
    return node.childGroups.map((g) => ({
      relation: g.relation === 'sequence' ? 'sequence' : 'parallel',
      children: g.children || []
    }));
  }
  if (node.children && node.children.length) {
    const rel = node.childRelation === 'sequence' ? 'sequence' : 'parallel';
    return [{ relation: rel, children: node.children.slice() }];
  }
  return [];
}

export function serializeCourse(course) {
  const parts = [];
  parts.push('# 家庭学习 · 课程知识源码（当前课程）');
  parts.push('# 规则：2 空格缩进；[id] 标题 | 简介；@[sequence]|@[parallel] = 子节点分组');
  parts.push('# 同一父下可多组混合：先后组贴脊，并列组侧枝。@类型 = 浮窗模块');
  parts.push('# 编辑后点「应用到树」同步 3D（仅内存）');
  parts.push('');
  parts.push(`# ${course.name} · ${course.id}`);
  serializeNode(course.trees[0].root, 0, parts);
  return parts.join('\n');
}

export function serializeCourses(courses) {
  return courses.map((c) => serializeCourse(c)).join('\n\n');
}

function serializeNode(node, depth, out) {
  const pad = '  '.repeat(depth);
  const id = node.id || '';
  const title = (node.title || '').replace(/\s+/g, ' ').trim();
  const desc = (node.desc || '').replace(/\s+/g, ' ').trim();
  out.push(`${pad}[${id}] ${title}${desc ? ' | ' + desc : ''}`);

  (node.resources || []).forEach((r) => {
    const t = (r.title || '').replace(/\s+/g, ' ').trim();
    const m = (r.meta || '').replace(/\s+/g, ' ').trim();
    out.push(`${pad}  @${r.type} ${t}${m ? ' | ' + m : ''}`);
  });

  const groups = normalizeGroups(node);
  const multi = groups.length > 1 || (groups.length === 1 && groups[0].relation === 'sequence');
  groups.forEach((g) => {
    if (multi || g.relation === 'sequence') {
      out.push(`${pad}  @[${g.relation}]`);
    }
    (g.children || []).forEach((c) => serializeNode(c, depth + 1, out));
  });
}

export function parseCoursesText(text, courses, options = {}) {
  const allowUnknownCourseIds = options.allowUnknownCourseIds === true;
  const requireAllCourses = options.requireAllCourses !== false;
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const byCourse = {};
  let currentCourseId = null;
  /** stack: { depth, node, groups: [{relation, children}], curRel } */
  let stack = [];
  let lastKnowledge = null;

  function finishNodeGroups(entry) {
    if (!entry) return;
    if (!entry.groups.length && entry.node.children?.length) {
      entry.groups.push({
        relation: entry.curRel || 'parallel',
        children: entry.node.children.slice()
      });
    }
    const nonempty = entry.groups.filter((g) => g.children && g.children.length);
    if (nonempty.length) {
      entry.node.childGroups = nonempty.map((g) => ({
        relation: g.relation,
        children: g.children
      }));
      entry.node.children = entry.node.childGroups.flatMap((g) => g.children);
      entry.node.childRelation = entry.node.childGroups.length === 1
        ? entry.node.childGroups[0].relation
        : 'mixed';
    }
  }

  function finishCourse() {
    if (currentCourseId == null) return;
    while (stack.length) {
      finishNodeGroups(stack.pop());
    }
    if (!byCourse[currentCourseId]) {
      throw new Error(`课程 ${currentCourseId} 缺少根节点`);
    }
    lastKnowledge = null;
  }

  function ensureOpenGroup(entry, rel) {
    const relation = rel === 'sequence' ? 'sequence' : 'parallel';
    entry.curRel = relation;
    const last = entry.groups[entry.groups.length - 1];
    if (!last || last.relation !== relation || last.closed) {
      entry.groups.push({ relation, children: [], closed: false });
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const lineNo = i + 1;
    if (!raw.trim()) continue;

    const courseHead = raw.match(/^#\s+(.+?)\s*·\s*([a-zA-Z0-9_-]+)\s*$/);
    if (courseHead) {
      finishCourse();
      currentCourseId = courseHead[2];
      if (!courses.find((c) => c.id === currentCourseId)) {
        if (!allowUnknownCourseIds) {
          throw new Error(`第 ${lineNo} 行：未知课程 id「${currentCourseId}」`);
        }
      }
      stack = [];
      continue;
    }
    if (raw.trim().startsWith('#')) continue;

    const indent = raw.match(/^( *)/)[1].length;
    if (indent % 2 !== 0) {
      throw new Error(`第 ${lineNo} 行：缩进必须是 2 的倍数（当前 ${indent}）`);
    }
    const depth = indent / 2;
    const body = raw.slice(indent);

    const groupMark = body.match(/^@\[(sequence|parallel)\]\s*$/i);
    if (groupMark) {
      if (currentCourseId == null) {
        throw new Error(`第 ${lineNo} 行：分组标记必须写在父节点下`);
      }
      // 先收束同级/更深子节点，栈顶才是真正的父节点
      while (stack.length && stack[stack.length - 1].depth >= depth) {
        finishNodeGroups(stack.pop());
      }
      if (!stack.length || stack[stack.length - 1].depth !== depth - 1) {
        throw new Error(`第 ${lineNo} 行：@[${groupMark[1]}] 缩进应相对父节点 +2 空格`);
      }
      const parentEntry = stack[stack.length - 1];
      // 显式标记始终开新组（避免与上一组同 relation 时被合并）
      const prev = parentEntry.groups[parentEntry.groups.length - 1];
      if (prev) prev.closed = true;
      const relation = groupMark[1].toLowerCase() === 'sequence' ? 'sequence' : 'parallel';
      parentEntry.curRel = relation;
      parentEntry.groups.push({ relation, children: [], closed: false });
      continue;
    }

    const resMatch = body.match(/^@([a-zA-Z]+)\s+(.+)$/);
    if (resMatch) {
      const type = resMatch[1];
      if (!RES_TYPES.has(type)) {
        throw new Error(`第 ${lineNo} 行：未知资源类型 @${type}`);
      }
      if (!lastKnowledge) {
        throw new Error(`第 ${lineNo} 行：资源没有归属知识点`);
      }
      const { title, desc } = splitTitleMeta(resMatch[2]);
      lastKnowledge.resources = lastKnowledge.resources || [];
      lastKnowledge.resources.push({ type, title, meta: desc || '' });
      continue;
    }

    const nodeMatch = body.match(/^\[([^\]]*)\]\s*(.+)$/);
    if (!nodeMatch) {
      throw new Error(`第 ${lineNo} 行：格式应为 [id] 标题 | 简介 或 @[sequence]`);
    }
    if (currentCourseId == null) {
      throw new Error(`第 ${lineNo} 行：请先写课程头「# 课程名 · courseId」`);
    }

    let id = (nodeMatch[1] || '').trim();
    const fields = parseNodeFields(nodeMatch[2]);
    if (!fields.title) throw new Error(`第 ${lineNo} 行：标题不能为空`);
    if (!id) id = autoId(currentCourseId, fields.title, lineNo);

    while (stack.length && stack[stack.length - 1].depth >= depth) {
      finishNodeGroups(stack.pop());
    }

    const node = {
      id,
      title: fields.title,
      desc: fields.desc || '',
      children: [],
      childGroups: []
    };

    if (depth === 0) {
      if (stack.length) {
        throw new Error(`第 ${lineNo} 行：一门课只能有一个根节点`);
      }
      byCourse[currentCourseId] = node;
      stack.push({ depth, node, groups: [], curRel: 'parallel' });
    } else {
      if (!stack.length || stack[stack.length - 1].depth !== depth - 1) {
        throw new Error(`第 ${lineNo} 行：层级跳跃（缩进深度 ${depth}）`);
      }
      const parentEntry = stack[stack.length - 1];
      if (!parentEntry.groups.length) {
        ensureOpenGroup(parentEntry, 'parallel');
      }
      const g = parentEntry.groups[parentEntry.groups.length - 1];
      g.children.push(node);
      // 同步临时 children 便于兼容
      parentEntry.node.children.push(node);
      stack.push({ depth, node, groups: [], curRel: 'parallel' });
    }
    lastKnowledge = node;
  }
  finishCourse();

  if (requireAllCourses) {
    const missing = courses.filter((c) => !byCourse[c.id]);
    if (missing.length) {
      throw new Error(`缺少课程：${missing.map((c) => c.id).join(', ')}`);
    }
  }

  const idsToFinalize = requireAllCourses
    ? courses.map((c) => c.id)
    : Object.keys(byCourse);
  idsToFinalize.forEach((id) => finalizeTree(byCourse[id]));
  return byCourse;
}

/**
 * Parse a single-course import blob (optional course head + tree body).
 * Comment-only `#` lines are stripped; course heads are not validated against the library.
 */
export function parseImportCourseText(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  let suggestedTitle = '未命名课程';
  let suggestedId = null;
  const bodyLines = [];
  for (const raw of lines) {
    const courseHead = raw.match(/^#\s+(.+?)\s*·\s*([a-zA-Z0-9_-]+)\s*$/);
    if (courseHead) {
      suggestedTitle = courseHead[1].trim() || suggestedTitle;
      suggestedId = courseHead[2];
      continue;
    }
    if (raw.trim().startsWith('#')) continue;
    bodyLines.push(raw);
  }
  const tempId = suggestedId || 'import-temp';
  const wrapped = `# ${suggestedTitle} · ${tempId}\n` + bodyLines.join('\n');
  const parsed = parseCoursesText(wrapped, [{ id: tempId }], {
    allowUnknownCourseIds: true,
    requireAllCourses: false
  });
  const root = parsed[tempId];
  if (!root) throw new Error('未能解析出根节点');
  const warnings = [];
  if (!suggestedId) warnings.push('未写课程头，将使用自动生成的课程 id');
  return { suggestedTitle, suggestedId, root, warnings };
}

/** Flatten a knowledge tree into API createCourse nodes (snake_case). */
export function treeToApiNodes(root) {
  const nodes = [];
  let order = 0;
  function walk(n, parentId) {
    const groups = normalizeGroups(n);
    nodes.push({
      id: n.id,
      parent_id: parentId,
      title: n.title || '',
      description: n.desc || '',
      sort_order: order++,
      child_groups: groups.map((g) => ({
        relation: g.relation,
        childIds: (g.children || []).map((c) => c.id)
      }))
    });
    groups.forEach((g) => {
      (g.children || []).forEach((c) => walk(c, n.id));
    });
  }
  walk(root, null);
  return nodes;
}

/** Deep-clone a tree and prefix node ids that do not already start with prefix. Resources unchanged. */
export function prefixNodeIds(root, prefix) {
  const map = new Map();
  function collect(n) {
    const nid = String(n.id || '');
    if (!nid.startsWith(prefix)) map.set(nid, `${prefix}${nid}`);
    else map.set(nid, nid);
    (n.children || []).forEach(collect);
    (n.childGroups || []).forEach((g) => (g.children || []).forEach(collect));
  }
  function clone(n) {
    const id = map.get(String(n.id || '')) || String(n.id || '');
    const groups = normalizeGroups(n).map((g) => ({
      relation: g.relation,
      children: (g.children || []).map(clone)
    }));
    const node = {
      id,
      title: n.title,
      desc: n.desc || '',
      resources: n.resources ? n.resources.map((r) => ({ ...r })) : [],
      childGroups: groups,
      children: groups.flatMap((g) => g.children)
    };
    node.childRelation = groups.length === 1
      ? groups[0].relation
      : (groups.length ? 'mixed' : null);
    return node;
  }
  collect(root);
  return clone(root);
}

function finalizeTree(node) {
  if (!node) return;
  if (!node.childGroups || !node.childGroups.length) {
    if (node.children && node.children.length) {
      node.childGroups = [{ relation: 'parallel', children: node.children.slice() }];
    } else {
      node.childGroups = [];
      node.children = [];
    }
  }
  node.children = node.childGroups.flatMap((g) => g.children || []);
  node.childRelation = node.childGroups.length === 1
    ? node.childGroups[0].relation
    : (node.childGroups.length ? 'mixed' : null);
  node.children.forEach(finalizeTree);
}

function parseNodeFields(s) {
  // 忽略旧的 relation= 尾缀（改由 @[sequence] 表达），仍兼容读入
  const parts = s.split(' | ').map((x) => x.trim()).filter(Boolean);
  let title = parts[0] || '';
  let desc = '';
  for (let i = 1; i < parts.length; i++) {
    if (/^relation=(sequence|parallel|mixed)$/i.test(parts[i])) continue;
    if (!desc) desc = parts[i];
    else desc += ' | ' + parts[i];
  }
  return { title, desc };
}

function splitTitleMeta(s) {
  const idx = s.indexOf(' | ');
  if (idx < 0) return { title: s.trim(), desc: '' };
  return { title: s.slice(0, idx).trim(), desc: s.slice(idx + 3).trim() };
}

function autoId(courseId, title, lineNo) {
  const base = title.replace(/[^\w\u4e00-\u9fff]+/g, '').slice(0, 12) || 'n';
  return `${courseId}_${base}_${lineNo}`;
}

export function applyParsedToCourses(courses, dataMeta, parsed) {
  courses.forEach((course) => {
    const root = parsed[course.id];
    if (!root) return;
    course.trees[0].root = root;
    dataMeta[course.id] = {
      nodes: countNodes(root),
      depth: maxDepth(root)
    };
  });
}

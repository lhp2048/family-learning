import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layoutFishbone, measureNodeSize } from './fishbone-view.js';

const flat = [
  {
    id: 'h2g',
    parentId: 'p',
    title: '秦的统一',
    childGroups: [
      { relation: 'sequence', childIds: ['h3j1', 'h3j2'] },
      { relation: 'parallel', childIds: ['h3j3'] }
    ],
    childIds: ['h3j1', 'h3j2', 'h3j3']
  },
  {
    id: 'h3j1',
    parentId: 'h2g',
    title: '统一措施',
    childGroups: [{ relation: 'parallel', childIds: ['h4j1', 'h4j2'] }],
    childIds: ['h4j1', 'h4j2'],
    siblingIndex: 0,
    parentChildRelation: 'sequence',
    groupIndex: 0
  },
  {
    id: 'h4j1',
    parentId: 'h3j1',
    title: '统一文字',
    childGroups: [{ relation: 'parallel', childIds: ['h5x'] }],
    childIds: ['h5x']
  },
  {
    id: 'h4j2',
    parentId: 'h3j1',
    title: '统一货币',
    childGroups: [],
    childIds: []
  },
  {
    id: 'h5x',
    parentId: 'h4j1',
    title: '更深一层',
    childGroups: [],
    childIds: []
  },
  {
    id: 'h3j2',
    parentId: 'h2g',
    title: '中央集权',
    childGroups: [],
    childIds: []
  },
  {
    id: 'h3j3',
    parentId: 'h2g',
    title: '北击匈奴',
    childGroups: [],
    childIds: []
  },
  {
    id: 'p',
    parentId: null,
    title: '根',
    childGroups: [{ relation: 'parallel', childIds: ['h2g'] }],
    childIds: ['h2g']
  }
];

function aabb(n) {
  return {
    left: n.x - n.boxW / 2,
    right: n.x + n.boxW / 2,
    top: n.y - n.boxH / 2,
    bottom: n.y + n.boxH / 2
  };
}

function overlaps(a, b) {
  const A = aabb(a);
  const B = aabb(b);
  return A.left < B.right && A.right > B.left && A.top < B.bottom && A.bottom > B.top;
}

test('always roots at course root', () => {
  const L = layoutFishbone({ flat, selectedId: 'h2g', width: 800, height: 400 });
  assert.equal(L.rootId, 'p');
  assert.equal(L.nodes.find((n) => n.role === 'head').id, 'p');
});

test('default three levels; deeper needs expand', () => {
  const L = layoutFishbone({ flat, width: 900, height: 480 });
  assert.ok(L.nodes.find((n) => n.id === 'h3j1'));
  assert.equal(L.nodes.some((n) => n.id === 'h4j1'), false);
  assert.equal(L.nodes.find((n) => n.id === 'h3j1').hasMore, true);
});

test('expand in place keeps same root', () => {
  const L = layoutFishbone({ flat, width: 900, height: 480, expandedIds: ['h3j1'] });
  assert.equal(L.rootId, 'p');
  assert.ok(L.nodes.find((n) => n.id === 'h4j1'));
  assert.ok(L.nodes.find((n) => n.id === 'h4j2'));
});

test('longer title gets wider nw', () => {
  const short = measureNodeSize('短', 1);
  const long = measureNodeSize('这是一段很长很长的知识点标题用来量宽', 1);
  assert.ok(long.nw > short.nw);
});

test('SPINE sequence shares y; progresses in +x', () => {
  const spineFlat = [
    { id: 'r', parentId: null, title: '根', childGroups: [{ relation: 'sequence', childIds: ['a', 'b'] }], childIds: ['a', 'b'] },
    {
      id: 'a', parentId: 'r', title: '阶段A',
      childGroups: [{ relation: 'sequence', childIds: ['a1', 'a2'] }],
      childIds: ['a1', 'a2']
    },
    { id: 'a1', parentId: 'a', title: 'A1', childGroups: [], childIds: [] },
    { id: 'a2', parentId: 'a', title: 'A2', childGroups: [], childIds: [] },
    { id: 'b', parentId: 'r', title: '阶段B', childGroups: [], childIds: [] }
  ];
  const L = layoutFishbone({ flat: spineFlat, width: 900, height: 400, maxDepth: 3 });
  const a = L.nodes.find((n) => n.id === 'a');
  const b = L.nodes.find((n) => n.id === 'b');
  assert.equal(a.mode, 'SPINE');
  assert.equal(b.mode, 'SPINE');
  assert.ok(Math.abs(a.y - b.y) < 1e-6);
  assert.ok(a.x < b.x);
  assert.ok(b.x - b.boxW / 2 >= a.x + a.boxW / 2 - 1e-3, 'spine siblings AABB overlap on x');
});

test('under RIB parent: sequence shares x; parallel barbs share y', () => {
  const L = layoutFishbone({ flat, width: 900, height: 480 });
  const h2 = L.nodes.find((n) => n.id === 'h2g');
  const h3a = L.nodes.find((n) => n.id === 'h3j1');
  const h3b = L.nodes.find((n) => n.id === 'h3j2');
  const c = L.nodes.find((n) => n.id === 'h3j3');
  assert.equal(h2.mode, 'RIB');
  assert.equal(h3a.mode, 'RIB');
  assert.ok(Math.abs(h3a.x - h2.x) < 1e-6);
  assert.ok(Math.abs(h3b.x - h2.x) < 1e-6);
  assert.ok(Math.abs(h3a.y) > Math.abs(h2.y) || Math.abs(h3b.y) > Math.abs(h2.y));
  assert.ok(Math.abs(c.y - h2.y) < 1e-6);
  assert.ok(Math.abs(c.x - h2.x) > 1);
});

test('deep expand barbs share y with rib parent', () => {
  const L = layoutFishbone({ flat, width: 900, height: 480, expandedIds: ['h3j1'] });
  const h3 = L.nodes.find((n) => n.id === 'h3j1');
  const h4a = L.nodes.find((n) => n.id === 'h4j1');
  const h4b = L.nodes.find((n) => n.id === 'h4j2');
  assert.ok(Math.abs(h4a.y - h3.y) < 1e-6);
  assert.ok(Math.abs(h4b.y - h3.y) < 1e-6);
  assert.notEqual(h4a.x, h4b.x);
});

test('sibling outer boxes do not overlap', () => {
  const L = layoutFishbone({
    flat,
    width: 900,
    height: 480,
    expandedIds: ['h3j1', 'h4j1']
  });
  const byParent = new Map();
  flat.forEach((n) => {
    (n.childIds || []).forEach((cid) => {
      if (!byParent.has(n.id)) byParent.set(n.id, []);
      byParent.get(n.id).push(cid);
    });
  });
  const pos = Object.fromEntries(L.nodes.map((n) => [n.id, n]));
  for (const kids of byParent.values()) {
    const visible = kids.map((id) => pos[id]).filter(Boolean);
    for (let i = 0; i < visible.length; i++) {
      for (let j = i + 1; j < visible.length; j++) {
        assert.equal(
          overlaps(visible[i], visible[j]),
          false,
          `overlap ${visible[i].id} vs ${visible[j].id}`
        );
      }
    }
  }
});

test('pixel min center distance after layout', () => {
  const L = layoutFishbone({
    flat,
    width: 900,
    height: 480,
    expandedIds: ['h3j1', 'h4j1']
  });
  let min = Infinity;
  for (let i = 0; i < L.nodes.length; i++) {
    for (let j = i + 1; j < L.nodes.length; j++) {
      min = Math.min(min, Math.hypot(L.nodes[i].x - L.nodes[j].x, L.nodes[i].y - L.nodes[j].y));
    }
  }
  assert.ok(min > 24, `minDist ${min}`);
});

test('upper/lower ribs have opposite y signs when both sides exist', () => {
  const twoRib = [
    {
      id: 'r', parentId: null, title: '根',
      childGroups: [{ relation: 'parallel', childIds: ['u', 'd'] }],
      childIds: ['u', 'd']
    },
    { id: 'u', parentId: 'r', title: '上刺', childGroups: [], childIds: [] },
    { id: 'd', parentId: 'r', title: '下刺', childGroups: [], childIds: [] }
  ];
  const L = layoutFishbone({ flat: twoRib, width: 800, height: 400, maxDepth: 2 });
  const u = L.nodes.find((n) => n.id === 'u');
  const d = L.nodes.find((n) => n.id === 'd');
  const head = L.nodes.find((n) => n.id === 'r');
  assert.ok((u.y - head.y) * (d.y - head.y) < 0, 'ribs should be on opposite sides of spine');
});

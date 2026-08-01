import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layoutStoryline, groupsOf } from './storyline-layout.js';

const flat = [
  {
    id: 'h2g', parentId: 'p', title: '秦的统一',
    childGroups: [
      { relation: 'sequence', childIds: ['h3j1', 'h3j2'] },
      { relation: 'parallel', childIds: ['h3j3'] }
    ],
    childIds: ['h3j1', 'h3j2', 'h3j3']
  },
  { id: 'h3j1', parentId: 'h2g', title: '统一措施', childGroups: [], childIds: [] },
  { id: 'h3j2', parentId: 'h2g', title: '中央集权', childGroups: [], childIds: [] },
  { id: 'h3j3', parentId: 'h2g', title: '北击匈奴', childGroups: [], childIds: [] },
  {
    id: 'p', parentId: null, title: '中国史',
    childGroups: [
      { relation: 'sequence', childIds: ['prehistory', 'h2g', 'three'] },
      { relation: 'parallel', childIds: ['culture'] }
    ],
    childIds: ['prehistory', 'h2g', 'three', 'culture']
  },
  { id: 'prehistory', parentId: 'p', title: '史前', childGroups: [], childIds: [] },
  { id: 'three', parentId: 'p', title: '三国', childGroups: [], childIds: [] },
  { id: 'culture', parentId: 'p', title: '文化生活', childGroups: [], childIds: [] }
];

test('groupsOf falls back to childRelation', () => {
  const g = groupsOf({ childIds: ['a'], childRelation: 'sequence' });
  assert.deepEqual(g, [{ relation: 'sequence', childIds: ['a'] }]);
});

test('main sequence shares y and increases x; parallel branches off', () => {
  // autoExpandDepth 0: spine peers stay folded (legacy assertions)
  const L = layoutStoryline({ flat, width: 900, height: 480, autoExpandDepth: 0 });
  assert.equal(L.rootId, 'p');
  const root = L.nodes.find((n) => n.id === 'p');
  const a = L.nodes.find((n) => n.id === 'prehistory');
  const b = L.nodes.find((n) => n.id === 'h2g');
  const c = L.nodes.find((n) => n.id === 'three');
  const par = L.nodes.find((n) => n.id === 'culture');
  assert.ok(root && a && b && c && par);
  assert.equal(a.y, b.y);
  assert.equal(b.y, c.y);
  assert.ok(a.x < b.x && b.x < c.x);
  assert.notEqual(par.y, b.y);
  assert.equal(b.expandable, true);
  assert.equal(b.expanded, false);
  assert.equal(L.nodes.some((n) => n.id === 'h3j1'), false); // nested seq collapsed
  assert.ok(L.links.some((l) => l.kind === 'spine' && l.toId === 'h2g'));
  assert.ok(L.links.some((l) => l.kind === 'branch' && l.toId === 'culture'));
  assert.ok(L.axes.some((ax) => ax.depth === 0));
});

test('default openLevels=1 keeps spine peers folded', () => {
  const L = layoutStoryline({ flat, width: 900, height: 520 });
  const h2g = L.nodes.find((n) => n.id === 'h2g');
  assert.ok(h2g);
  assert.equal(h2g.expanded, false);
  assert.equal(L.nodes.some((n) => n.id === 'h3j1'), false);
});

test('autoExpandDepth=1 opens one sequence layer under spine peers', () => {
  const L = layoutStoryline({ flat, width: 900, height: 520, autoExpandDepth: 1 });
  const h2g = L.nodes.find((n) => n.id === 'h2g');
  assert.ok(h2g);
  assert.equal(h2g.expanded, true);
  assert.ok(L.nodes.find((n) => n.id === 'h3j1'));
  assert.ok(L.nodes.find((n) => n.id === 'h3j2'));
});

test('collapsed node hides parallel fan and shows uiOpen=false', () => {
  const L = layoutStoryline({
    flat, width: 900, height: 480, autoExpandDepth: 0, collapsedIds: ['h2g']
  });
  const h2g = L.nodes.find((n) => n.id === 'h2g');
  assert.ok(h2g);
  assert.equal(h2g.expandable, true);
  assert.equal(h2g.expanded, false);
  assert.equal(h2g.uiOpen, false);
  assert.equal(L.nodes.some((n) => n.id === 'h3j1'), false);
  assert.equal(L.nodes.some((n) => n.id === 'h3j2'), false);
  assert.equal(L.nodes.some((n) => n.id === 'h3j3'), false);
});

test('parallel fan visible marks uiOpen even when sequence folded', () => {
  const L = layoutStoryline({ flat, width: 900, height: 480, autoExpandDepth: 0 });
  const h2g = L.nodes.find((n) => n.id === 'h2g');
  const par = L.nodes.find((n) => n.id === 'h3j3');
  assert.ok(h2g && par);
  assert.equal(h2g.expanded, false);
  assert.equal(h2g.uiOpen, true);
  assert.ok(L.links.some((l) => l.kind === 'branch' && l.fromId === 'h2g' && l.toId === 'h3j3'));
});

test('root with spine peers is uiOpen', () => {
  const L = layoutStoryline({ flat, width: 900, height: 480, autoExpandDepth: 0 });
  const root = L.nodes.find((n) => n.id === 'p');
  assert.ok(root);
  assert.equal(root.uiOpen, true);
  assert.equal(root.expanded, false);
});

test('expanded node places nested sequence on mini-axis below', () => {
  const L = layoutStoryline({
    flat, width: 900, height: 520, expandedIds: ['h2g']
  });
  const parent = L.nodes.find((n) => n.id === 'h2g');
  const a = L.nodes.find((n) => n.id === 'h3j1');
  const b = L.nodes.find((n) => n.id === 'h3j2');
  const par = L.nodes.find((n) => n.id === 'h3j3');
  assert.ok(parent.expanded);
  assert.ok(a && b);
  assert.ok(a.y > parent.y);
  assert.equal(a.y, b.y);
  assert.ok(a.x < b.x);
  assert.ok(
    a.x >= parent.x + parent.w,
    'mini-axis should start past parent right edge'
  );
  assert.equal(a.depth, 1);
  assert.ok(par);
  assert.notEqual(par.y, a.y);
  assert.ok(L.axes.some((ax) => ax.id === 'axis:h2g' && ax.depth === 1));
});

test('maxDepth caps further expansion', () => {
  const L = layoutStoryline({
    flat, width: 900, height: 520, expandedIds: ['h2g'], maxDepth: 1
  });
  // depth 0 main axis only; h2g.depth is 0; nested would be depth 1 → capped
  assert.equal(L.nodes.some((n) => n.id === 'h3j1'), false);
  assert.equal(L.nodes.find((n) => n.id === 'h2g').deepCapped, true);
});

test('missing childId is skipped without throwing', () => {
  const broken = [
    { id: 'r', parentId: null, title: 'R', childGroups: [{ relation: 'sequence', childIds: ['missing', 'ok'] }], childIds: ['missing', 'ok'] },
    { id: 'ok', parentId: 'r', title: 'OK', childGroups: [], childIds: [] }
  ];
  const L = layoutStoryline({ flat: broken, width: 600, height: 300 });
  assert.ok(L.nodes.find((n) => n.id === 'ok'));
  assert.equal(L.nodes.some((n) => n.id === 'missing'), false);
  assert.equal(L.error, null);
});

function aabbOverlap(a, b, pad = 0) {
  return (
    a.x < b.x + b.w + pad &&
    a.x + a.w + pad > b.x &&
    a.y < b.y + b.h + pad &&
    a.y + a.h + pad > b.y
  );
}

test('many parallel siblings do not overlap', () => {
  const many = [
    {
      id: 'r', parentId: null, title: '根',
      childGroups: [{ relation: 'parallel', childIds: ['a', 'b', 'c', 'd'] }],
      childIds: ['a', 'b', 'c', 'd']
    },
    { id: 'a', parentId: 'r', title: '手工业', childGroups: [], childIds: [] },
    { id: 'b', parentId: 'r', title: '木构件', childGroups: [], childIds: [] },
    { id: 'c', parentId: 'r', title: '骨耜', childGroups: [], childIds: [] },
    { id: 'd', parentId: 'r', title: '栽培稻', childGroups: [], childIds: [] }
  ];
  const L = layoutStoryline({ flat: many, width: 900, height: 600 });
  const kids = ['a', 'b', 'c', 'd'].map((id) => L.nodes.find((n) => n.id === id));
  assert.ok(kids.every(Boolean));
  for (let i = 0; i < kids.length; i += 1) {
    for (let j = i + 1; j < kids.length; j += 1) {
      assert.equal(aabbOverlap(kids[i], kids[j]), false, `${kids[i].id} overlaps ${kids[j].id}`);
    }
  }
});

test('expanding a parallel parent opens only its direct kids, not grandkids', () => {
  const tree = [
    {
      id: 'r', parentId: null, title: '根',
      childGroups: [{ relation: 'sequence', childIds: ['early'] }],
      childIds: ['early']
    },
    {
      id: 'early', parentId: 'r', title: '早期直立人',
      childGroups: [{ relation: 'parallel', childIds: ['beijing'] }],
      childIds: ['beijing']
    },
    {
      id: 'beijing', parentId: 'early', title: '北京人',
      childGroups: [{ relation: 'parallel', childIds: ['site', 'life'] }],
      childIds: ['site', 'life']
    },
    { id: 'site', parentId: 'beijing', title: '遗址与发掘', childGroups: [], childIds: [] },
    {
      id: 'life', parentId: 'beijing', title: '生产与生活',
      childGroups: [{ relation: 'parallel', childIds: ['tool', 'fire'] }],
      childIds: ['tool', 'fire']
    },
    { id: 'tool', parentId: 'life', title: '石器工具', childGroups: [], childIds: [] },
    { id: 'fire', parentId: 'life', title: '人工取火', childGroups: [], childIds: [] }
  ];
  const L = layoutStoryline({
    flat: tree, width: 1000, height: 700, autoExpandDepth: 0, expandedIds: ['early', 'beijing']
  });
  assert.ok(L.nodes.find((n) => n.id === 'site'));
  assert.ok(L.nodes.find((n) => n.id === 'life'));
  assert.equal(L.nodes.some((n) => n.id === 'tool'), false, 'must not open 生产与生活 kids');
  assert.equal(L.nodes.some((n) => n.id === 'fire'), false);

  const L2 = layoutStoryline({
    flat: tree, width: 1000, height: 700, autoExpandDepth: 0, expandedIds: ['early', 'beijing', 'life']
  });
  assert.ok(L2.nodes.find((n) => n.id === 'tool'));
  assert.ok(L2.nodes.find((n) => n.id === 'fire'));
});

test('visible sequence child shows its parallel kids (not only sequence)', () => {
  const tree = [
    {
      id: 'r', parentId: null, title: '根',
      childGroups: [{ relation: 'sequence', childIds: ['era'] }],
      childIds: ['era']
    },
    {
      id: 'era', parentId: 'r', title: '旧石器',
      childGroups: [{ relation: 'sequence', childIds: ['early'] }],
      childIds: ['early']
    },
    {
      id: 'early', parentId: 'era', title: '早期直立人',
      childGroups: [{ relation: 'parallel', childIds: ['yuanmou', 'beijing'] }],
      childIds: ['yuanmou', 'beijing']
    },
    { id: 'yuanmou', parentId: 'early', title: '元谋人', childGroups: [], childIds: [] },
    {
      id: 'beijing', parentId: 'early', title: '北京人',
      childGroups: [{ relation: 'parallel', childIds: ['site'] }],
      childIds: ['site']
    },
    { id: 'site', parentId: 'beijing', title: '遗址', childGroups: [], childIds: [] }
  ];
  // Expand 旧石器 → 早期直立人 visible; its parallel 元谋人/北京人 must appear.
  const L = layoutStoryline({
    flat: tree, width: 1000, height: 700, autoExpandDepth: 0, expandedIds: ['era']
  });
  assert.ok(L.nodes.find((n) => n.id === 'early'));
  assert.ok(L.nodes.find((n) => n.id === 'yuanmou'), 'parallel child must be included');
  assert.ok(L.nodes.find((n) => n.id === 'beijing'));
  assert.equal(L.nodes.some((n) => n.id === 'site'), false, 'parallel grandchild stays closed');
});

test('expand opens only one sequence layer; grandchildren stay hidden', () => {
  const tree = [
    {
      id: 'r', parentId: null, title: '根',
      childGroups: [{ relation: 'sequence', childIds: ['prehistory'] }],
      childIds: ['prehistory']
    },
    {
      id: 'prehistory', parentId: 'r', title: '史前时期',
      childGroups: [{ relation: 'sequence', childIds: ['paleo', 'neo'] }],
      childIds: ['paleo', 'neo']
    },
    {
      id: 'paleo', parentId: 'prehistory', title: '旧石器时代',
      childGroups: [{ relation: 'parallel', childIds: ['tool'] }],
      childIds: ['tool']
    },
    {
      id: 'neo', parentId: 'prehistory', title: '新石器时代',
      childGroups: [
        { relation: 'sequence', childIds: ['neo-a'] },
        { relation: 'parallel', childIds: ['yellow'] }
      ],
      childIds: ['neo-a', 'yellow']
    },
    { id: 'tool', parentId: 'paleo', title: '石器', childGroups: [], childIds: [] },
    { id: 'neo-a', parentId: 'neo', title: '仰韶', childGroups: [], childIds: [] },
    { id: 'yellow', parentId: 'neo', title: '黄河流域', childGroups: [], childIds: [] }
  ];
  const L = layoutStoryline({
    flat: tree, width: 1000, height: 600, expandedIds: ['prehistory']
  });
  assert.ok(L.nodes.find((n) => n.id === 'paleo'));
  assert.ok(L.nodes.find((n) => n.id === 'neo'));
  // Parallel kids of visible sequence nodes are shown (one layer).
  assert.ok(L.nodes.find((n) => n.id === 'tool'));
  assert.ok(L.nodes.find((n) => n.id === 'yellow'));
  // Sequence grandchild still needs an extra expand.
  assert.equal(L.nodes.some((n) => n.id === 'neo-a'), false);

  const L2 = layoutStoryline({
    flat: tree, width: 1000, height: 600, expandedIds: ['prehistory', 'neo']
  });
  assert.ok(L2.nodes.find((n) => n.id === 'yellow'));
  assert.ok(L2.nodes.find((n) => n.id === 'neo-a'));
});

test('expanding earlier sibling reflows later sibling on the same axis', () => {
  const tree = [
    {
      id: 'r', parentId: null, title: '根',
      childGroups: [{ relation: 'sequence', childIds: ['a', 'b'] }],
      childIds: ['a', 'b']
    },
    {
      id: 'a', parentId: 'r', title: '阶段A',
      childGroups: [{ relation: 'sequence', childIds: ['a1', 'a2', 'a3'] }],
      childIds: ['a1', 'a2', 'a3']
    },
    {
      id: 'b', parentId: 'r', title: '阶段B',
      childGroups: [{ relation: 'sequence', childIds: ['b1', 'b2'] }],
      childIds: ['b1', 'b2']
    },
    { id: 'a1', parentId: 'a', title: 'A1较长标题', childGroups: [], childIds: [] },
    { id: 'a2', parentId: 'a', title: 'A2较长标题', childGroups: [], childIds: [] },
    { id: 'a3', parentId: 'a', title: 'A3较长标题', childGroups: [], childIds: [] },
    { id: 'b1', parentId: 'b', title: 'B1', childGroups: [], childIds: [] },
    { id: 'b2', parentId: 'b', title: 'B2', childGroups: [], childIds: [] }
  ];
  const collapsed = layoutStoryline({
    flat: tree, width: 1000, height: 600, autoExpandDepth: 0
  });
  const b0 = collapsed.nodes.find((n) => n.id === 'b');
  const expandedA = layoutStoryline({
    flat: tree, width: 1000, height: 600, autoExpandDepth: 0, expandedIds: ['a']
  });
  const b1 = expandedA.nodes.find((n) => n.id === 'b');
  assert.ok(b1.x > b0.x, 'later sibling must shift right after earlier expand');

  const both = layoutStoryline({
    flat: tree, width: 1200, height: 700, autoExpandDepth: 0, expandedIds: ['a', 'b']
  });
  const ids = both.nodes.map((n) => n.id);
  assert.ok(ids.includes('a1') && ids.includes('b1'));
  for (let i = 0; i < both.nodes.length; i += 1) {
    for (let j = i + 1; j < both.nodes.length; j += 1) {
      assert.equal(
        aabbOverlap(both.nodes[i], both.nodes[j]),
        false,
        `${both.nodes[i].id} overlaps ${both.nodes[j].id}`
      );
    }
  }
});

test('main axis nodes share colorIndex 0; parallel inherits anchor axis', () => {
  const L = layoutStoryline({ flat, width: 900, height: 480, autoExpandDepth: 0 });
  const root = L.nodes.find((n) => n.id === 'p');
  const spine = L.nodes.find((n) => n.id === 'h2g');
  const par = L.nodes.find((n) => n.id === 'culture');
  assert.equal(root.colorIndex, 0);
  assert.equal(spine.colorIndex, 0);
  assert.equal(par.colorIndex, 0);
  const main = L.axes.find((a) => a.id === 'axis:root');
  assert.ok(main);
  assert.equal(main.colorIndex, 0);
});

test('expanded mini-axis gets next colorIndex; its parallel inherits it', () => {
  const L = layoutStoryline({
    flat, width: 900, height: 520, expandedIds: ['h2g']
  });
  const parent = L.nodes.find((n) => n.id === 'h2g');
  const child = L.nodes.find((n) => n.id === 'h3j1');
  const miniPar = L.nodes.find((n) => n.id === 'h3j3');
  assert.equal(parent.colorIndex, 0);
  assert.equal(child.colorIndex, 1);
  assert.equal(miniPar.colorIndex, 0); // h3j3 is parallel on h2g (main axis), not on mini
  const mini = L.axes.find((a) => a.id === 'axis:h2g');
  assert.ok(mini);
  assert.equal(mini.colorIndex, 1);
});

test('second mini-axis gets colorIndex 2', () => {
  const flat2 = structuredClone(flat);
  flat2.push(
    {
      id: 'h2b', parentId: 'p', title: '汉朝',
      childGroups: [{ relation: 'sequence', childIds: ['hb1', 'hb2'] }],
      childIds: ['hb1', 'hb2']
    },
    { id: 'hb1', parentId: 'h2b', title: '文景', childGroups: [], childIds: [] },
    { id: 'hb2', parentId: 'h2b', title: '武帝', childGroups: [], childIds: [] }
  );
  const root = flat2.find((n) => n.id === 'p');
  root.childGroups = [
    { relation: 'sequence', childIds: ['prehistory', 'h2g', 'h2b', 'three'] },
    { relation: 'parallel', childIds: ['culture'] }
  ];
  root.childIds = ['prehistory', 'h2g', 'h2b', 'three', 'culture'];

  const L = layoutStoryline({
    flat: flat2, width: 1100, height: 640, expandedIds: ['h2g', 'h2b']
  });
  assert.equal(L.axes.find((a) => a.id === 'axis:h2g').colorIndex, 1);
  assert.equal(L.axes.find((a) => a.id === 'axis:h2b').colorIndex, 2);
});

test('parallel branches under adjacent spine nodes do not overlap', () => {
  const tree = [
    {
      id: 'r', parentId: null, title: '史前',
      childGroups: [{ relation: 'sequence', childIds: ['yangtze', 'yellow'] }],
      childIds: ['yangtze', 'yellow']
    },
    {
      id: 'yangtze', parentId: 'r', title: '长江流域',
      childGroups: [{ relation: 'parallel', childIds: ['yt1', 'yt2', 'yt3'] }],
      childIds: ['yt1', 'yt2', 'yt3']
    },
    {
      id: 'yellow', parentId: 'r', title: '黄河流域',
      childGroups: [{ relation: 'parallel', childIds: ['ye1', 'ye2', 'ye3'] }],
      childIds: ['ye1', 'ye2', 'ye3']
    },
    { id: 'yt1', parentId: 'yangtze', title: '手工业', childGroups: [], childIds: [] },
    { id: 'yt2', parentId: 'yangtze', title: '木构件', childGroups: [], childIds: [] },
    { id: 'yt3', parentId: 'yangtze', title: '栽培稻', childGroups: [], childIds: [] },
    { id: 'ye1', parentId: 'yellow', title: '骨耜', childGroups: [], childIds: [] },
    { id: 'ye2', parentId: 'yellow', title: '艺术花纹', childGroups: [], childIds: [] },
    { id: 'ye3', parentId: 'yellow', title: '文化意义', childGroups: [], childIds: [] }
  ];
  const L = layoutStoryline({ flat: tree, width: 1000, height: 700 });
  const placed = L.nodes.filter((n) => n.id !== 'r');
  for (let i = 0; i < placed.length; i += 1) {
    for (let j = i + 1; j < placed.length; j += 1) {
      assert.equal(
        aabbOverlap(placed[i], placed[j]),
        false,
        `${placed[i].id}@(${placed[i].x},${placed[i].y}) overlaps ${placed[j].id}@(${placed[j].x},${placed[j].y})`
      );
    }
  }
});

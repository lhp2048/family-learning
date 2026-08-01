# 知识脉络 · 按轴色系设计

日期：2026-08-01  
范围：家庭学习计划原型（`family-learning/`）  
状态：已批准，待实现  
依赖：`2026-08-01-nested-storyline-view-design.md`

## 背景

知识脉络已按 sequence 主轴 / parallel 侧枝 / 展开小主轴排版，但节点填色仍按 `role`（根/主轴绿、并列黄）区分，**无法一眼看出「哪条时间轴」**。用户希望：同一时间轴共用一个色系，直到该轴末端；另开小主轴再换色。

## 目标

在知识脉络视图中，按 **轴（axis）** 分配色系，使主轴与各嵌套小主轴在视觉上可区分；侧枝不另开色系。

## 已确认决策

| 项 | 选择 |
| --- | --- |
| 换色触发 | **按轴**：新小主轴 → 下一色系 |
| 侧枝上色 | **跟锚点同轴同色** |
| 色板策略 | **A · 固定色板按轴出现顺序轮转** |
| 轴上叶子 | 与同轴非叶子同色（不单独换色） |
| 根节点 | 与主轴同色系（可用略深 fill 作锚点） |

## 规则

1. 布局产出的每条轴（`axisId`，含 `axis:root` 与 `axis:<parentId>`）绑定一个 `colorIndex ∈ 0..N-1`。
2. 主轴（首次出现的根轴）固定 `colorIndex = 0`。
3. 之后每条**新出现的小主轴**按创建顺序取 `1, 2, …`，超过色板长度后对 `N` 取模循环。
4. 节点的 `colorIndex` = 其所在轴的 `colorIndex`；parallel 侧枝继承锚点节点的轴色。
5. 选中态：提高描边对比（更亮 / 更粗），不改色系 index。
6. MindStage / 知识树配色不变。

## 色板

暗底可读、与现有青绿气质兼容的 **6 色**循环（实现时可微调 hex，语义不变）：

| index | 名称 | 用途字段 |
| --- | --- | --- |
| 0 | 青绿 | fill / stroke / selectedStroke |
| 1 | 蓝绿 | 同上 |
| 2 | 琥珀 | 同上 |
| 3 | 石青 | 同上 |
| 4 | 莓紫 | 同上 |
| 5 | 铜橙 | 同上 |

文字保持浅色（如 `#e8f5ef`），保证对比。轴线 / spine 连线可用对应色系的半透明描边（可选增强，非必须）。

## 架构与数据流

不改知识树语义；仅扩展布局输出与渲染读色。

```
layoutStoryline(...)
  · 创建轴时登记 axisId → colorIndex（出现顺序）
  · emitNode 写入 colorIndex
        │
        ▼
storyline-view.js
  · nodeFill / nodeStroke(colorIndex, selected[, isRoot])
  · 不再仅用 role 决定填色（role 仍可用于序号等）
```

### 改动文件

| 文件 | 改动 |
| --- | --- |
| `storyline-layout.js` | 轴→`colorIndex`；节点带 `colorIndex`；`axes[]` 可附带 index |
| `storyline-view.js` | 色板常量；按 `colorIndex` 填色 |
| `storyline-layout.test.js` | 同轴同色、新轴递增、侧枝继承 |

### 不改动

- `courses-data.js` / source 语法
- MindStage / 3D 视图
- 展开 / 折叠 / pan-zoom 行为

## 测试要点

- 主轴节点（含根）`colorIndex === 0`
- 展开后小主轴节点 `colorIndex === 1`（相对主轴）
- 再开第二条不同小主轴 → index 递增（或取模）
- 挂在主轴锚点上的 parallel：`colorIndex` 与锚点相同
- 折叠收起某轴后重开：仍按**当前布局中轴的出现顺序**分配（不要求跨次稳定持久化）

## 非目标

- 按学科/课程自定义色板配置 UI
- 按深度单独配色（已否决方案 B）
- 父色 hue 偏移族谱（已否决方案 C）
- 导出 / 打印专用配色

## 成功标准

1. 切换到知识脉络，主轴为色系 0；展开小主轴后明显换色。
2. 侧枝与锚点同色，不误读成新轴。
3. 布局单测覆盖 colorIndex 规则；坏数据不导致渲染崩溃（缺省回退 index 0）。

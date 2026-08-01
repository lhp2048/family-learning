# 鱼骨图显示模式设计

日期：2026-08-01  
范围：家庭学习计划原型（`family-learning/`）  
状态：待实现

## 背景

知识树已有 3D「参天树」视图：`sequence` 串脊、`parallel` 开侧枝，并支持聚焦与源码实图。鱼骨图（Ishikawa / 时间线鱼）是同一套关系的 2D 阅读方式，更适合快速扫读「先后 vs 并列」。

## 目标

在同一课程画布上增加可切换的 **鱼骨图模式**，与 3D 树共用数据、聚焦、侧栏与资源浮层，不引入第二套知识模型。

## 已确认决策

| 项 | 选择 |
| --- | --- |
| 与 3D 关系 | 顶栏切换并存（默认仍为 3D 树） |
| 默认展示深度 | 始终一张鱼骨（课程根为头）；默认根→子→孙；点 + 同图展开，不换新鱼 |
| 点击行为 | 与 3D 一致：点击 = 聚焦 |
| 实现载体 | SVG 层（非 Three.js 平面鱼骨） |
| 布局方向 | **B · 时间线鱼**：头在左，脊向右 |

## 布局映射（时间线鱼）

- **鱼头（左）**：固定为课程根（换课才换头）。
- **主脊（向右）**：`sequence` 组按序 ①→②→③。
- **斜刺（上下交错）**：`parallel` 组从所属节点斜出。
- **混合组**：先后贴脊，并列作刺。
- **深度**：默认画到相对课程根 depth≤2；带「+」的节点点击后在**同一张图**继续展开；点击只更新选中高亮/侧栏，不新开鱼骨。
- **视觉**：选中节点高亮；先后带序号；并列刺区分色。

## 界面与交互

- 顶栏分段：`3D 树` | `鱼骨`。
- 鱼骨模式：主区域显示 SVG（平移/缩放）；隐藏 Three.js canvas；关闭 Orbit 拖转。
- 「返回上级 / 退出聚焦」两模式共用。
- 切换模式保留 `focusId`、侧栏选中信息、资源 sheet 状态。
- 换课 / 应用源码后：若当前为鱼骨态，按新树重绘。
- 窄屏：SVG 自适应宽度，优先保证脊线可读。

## 技术结构

### 布局算法

完整算法见：`docs/specs/2026-08-01-fishbone-layout-algorithm.md`  
核心：**Measure（自底向上占位）→ Assign（自顶向下按模式落点）**，禁止自由角度推挤。

### 新模块

`fishbone-view.js`：

- `layoutFishbone`：可见性 + measure/assign + 像素映射
- `mountFishbone`：SVG、同图 `expandedIds`、选中高亮
- 不直接依赖 Three.js

### 改动 `index.html`

- 画布容器增加 `#fishbone-host`。
- `viewMode = 'tree' | 'fishbone'`。
- 切换时显隐 canvas / SVG，并启停 OrbitControls。
- 在 `setFocus` / `selectCourse` / 应用源码成功后，若 `viewMode === 'fishbone'` 则调用 `renderFishbone()`。
- 复用现有 `flattenTree` 产出的 `childGroups` / `parentChildRelation` / `siblingIndex`。

### 不改动

- `courses-data.js` 数据语义与 `childGroups` 模型。
- 源码格式（`@[sequence]` / `@[parallel]`）。
- 资源 sheet、源码实图（仅当前课程）逻辑。

### 数据流

```
COURSES → flattenTree → flat
                ↓
        focusId（可空=课程根）
                ↓
     ┌──────────┴──────────┐
     tree: layoutNodes+Three   fishbone: layoutFishbone+SVG
     └──────────┬──────────┘
           showNode / openSheet
```

## 验收标准

1. 顶栏可在 3D 与鱼骨间切换，默认 3D。
2. 打开历史课、聚焦「秦的统一」：鱼骨头为该节点；脊上为「统一措施→中央集权」；刺上为「北击匈奴与长城」；并同时显示其孙节点（如统一文字等）；更深标「+」。
3. 点击鱼骨子节点后聚焦下钻，侧栏与「返回上级」行为与 3D 一致。
4. 切回 3D 时聚焦仍在；再切回鱼骨图一致。
5. 应用源码修改当前课后，鱼骨图反映新结构。

## 非目标（本轮不做）

- 3D ↔ 鱼骨过渡动画
- 导出/打印
- 一次展示整棵深树（非聚焦 LOD）
- 多课程并排鱼骨

## 风险与缓解

| 风险 | 缓解 |
| --- | --- |
| 并列子很多时刺骨重叠 | 交错上下 + 间距随 count 放大 + SVG 缩放 |
| 仅 parallel、无 sequence | 头下不拉长脊，或短脊；子节点全作刺 |
| 仅 sequence、无 parallel | 头 + 脊上序列，无刺 |
| `index.html` 已较大 | 布局/渲染放入独立 `fishbone-view.js` |

## 参考示意

静态对照页（布局选型）：  
`web/fishbone-layout-options.html`  
预览：`http://127.0.0.1:18028/fishbone-layout-options.html`（`./service.sh start` 后）

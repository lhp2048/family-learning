# 鱼骨像素包围盒布局（参考 MindStage）

日期：2026-08-01  
状态：待实现  
范围：`family-learning/fishbone-view.js`（+ 单测）  
对照：MindStage `LayoutEngine`（量字、`outerHeight`、子块相对父中心对齐）  
前置：`2026-08-01-fishbone-layout-algorithm.md`（脊/刺语义仍有效；**坐标系从格子改为像素**）

## 目标

在保留鱼骨隐喻与 `sequence` / `parallel`（含 `childGroups`）的前提下，改善：

1. **疏密与对齐**：子树块相对父节点居中；间距像素化，展开后不挤、不稀得离谱  
2. **标签尺寸**：按真实文字宽度量节点占位，长标题不再靠字数格子粗估  

非目标：换成 MindStage 左右导图；引入力导向；改 `courses-data` / 源码格式。

## 保留不变

| 项 | 说明 |
| --- | --- |
| 鱼头 | 永远是课程根；`expandedIds` 同图加深 |
| 模式 | `SPINE` / `RIB` 语义与原先一致 |
| 可见性 | `maxDepth`（默认 2）+ `expandedIds` |
| 交互 | 拖移、滚轮缩放、点击、`hasMore` 展开 |
| 禁止 | 任意方向力导向推挤 |

## 从 MindStage 借鉴

| MindStage | 鱼骨落地 |
| --- | --- |
| `measureText` / `estimateNodeSize` | `measureNodeSize(title, depth)` → 像素 `nw, nh` |
| `outerHeight = max(self, childrenBlock)` | `outerW` / `outerH` 同理 |
| 子块相对父中心对齐 | 脊上并列刺整块相对脊点居中；刺上 barb 相对刺点居中 |
| 间距随深度略收 | `hGap` / `vGap` 乘 `levelFactor` |

## 坐标系（像素）

- 原点：鱼头中心 `(0, 0)`，主脊为 `y = 0`  
- `x` 向右：先后（SPINE）  
- `y > 0` 上刺 / `y < 0` 下刺  
- 节点输出：`{ x, y }` 为**中心点**像素（渲染圆与标签据此偏移）  
- 视口映射：布局后按包围盒 + padding 居中到 `width×height`（与现有 pan/zoom 兼容）

废弃：抽象格 `ax/ay * COL_W/ROW_H` 作为主路径（单测改为断言相对几何关系，不断言固定格坐标）。

## 节点自身尺寸

```
nw = clamp(measureText(title) + padX, MIN_W, MAX_W)
nh = lineCount * lineHeight + padY   // 超宽则按 MAX_W 折行估行数
```

- 无 `document`（Node 单测）：回退 `charWidth * displayWidth(title)`（中文按 2）  
- 深度影响字号：头 > 一级 > 更深层（与 MindStage 层级字号思路一致，数值可小一档）

## Phase A — Measure（自底向上）

对每个可见节点，在给定 `mode` 下计算：

```
self = { nw, nh }
children → 递归 measure
```

**SPINE：**

- 先后子链：`seqBlockW = Σ outerW_i + (n-1)*hGap`；`seqBlockH = max(outerH_i)`  
- 并列分上下：`upBlockH` / `downBlockH`（各侧 `Σ outerH + gaps`）；`parBlockW = max(outerW)`  
- `outerW = max(nw, seq 占位：自身到第一子的间距 + seqBlockW 的合成)`  
  简化实现约定：  
  `outerW = nw + (seq.length ? hGap + seqBlockW : 0)`  
  `outerH = max(nh, upBlockH + downBlockH 对脊的占用)`  
  更精确：`outerH = max(nh, upBlockH + nh/2 对称规则)` —— 实现时采用：  
  **上侧块顶边到下侧块底边**包住脊点；`outerH = upBlockH + downBlockH`（若一侧为 0 则至少 `nh`）

**RIB：**

- 先后沿刺：`seqBlockH = Σ outerH + gaps`；`outerH = nh + (seq ? vGap + seqBlockH : 0)`  
- barb 左右：`outerW = max(nw, leftBlockW + rightBlockW + nw 合成)`  
  `outerW = leftBlockW + nw + rightBlockW`（无 barb 则 `nw`）

叶子：`outerW = nw`，`outerH = nh`。

## Phase B — Assign（自顶向下）

根放在 `(0,0)`，`SPINE`。

**父在 SPINE：**

1. **先后**：子中心 `y = parent.y`；第一个子  
   `x = parent.x + parent.nw/2 + hGap + child.outerW/2`，其后累加 `outerW + hGap`  
2. **并列**：奇偶分上下。各侧先算块总高，**块中心对齐 parent.y**，再按 `outerH` 堆叠；  
   子中心 `x = parent.x`；`mode = RIB`，`signY = ±1`

**父在 RIB：**

1. **先后**：`x = parent.x`；沿 `signY` 向外，间距 `vGap`，用 `outerH` 累加  
2. **barb**：`y = parent.y`；左右块相对父中心水平居中堆叠（或自父左右缘外扩，二选一；**推荐外扩**：左 `x = parent.x - parent.nw/2 - hGap - outerW/2`）

每条边仍产出 `links`（`spine` / `rib`）。

## 渲染层调整

- 圆半径可随 `nh` 微调，标签用 `nw` 做背景或仍用 text；避免与邻盒重叠（由 outer 保证）  
- 去掉「事后 AABB overlap 再整体 scale」的主路径（可作为 assert/debug 保留）  
- `mountFishbone` 的 pan/zoom API 不变

## 测试

更新 `fishbone-view.test.js`：

- 仍断言：根为课程根；默认深度；expand 后出现更深节点  
- **新断言**：  
  - 长标题节点 `nw` > 短标题  
  - 同脊先后：`y` 相等且 `x` 递增  
  - 上下刺：一侧 `y>0` 一侧 `y<0`；块相对父大致对称（中心差在容差内）  
  - 展开后兄弟 `outer` 不重叠（轴对齐盒不相交）

## 实现落点

1. `measureNodeSize` + 间距常量  
2. 重写 `layoutFishbone` measure/assign 为像素版  
3. 适配 `mountFishbone` 读 `x,y`（字段名尽量保持）  
4. 单测与手动：切换「鱼骨」视图，展开秦的统一一带对照 MindStage 疏密

## 风险

| 风险 | 缓解 |
| --- | --- |
| 大树过高/过宽 | 保留默认 `maxDepth` + 折叠；视口 fit |
| 单测依赖 canvas | Node 走回退字宽，断言用相对关系 |
| 与旧格点文档冲突 | 本文件为准；旧算法文档标注「已被像素版取代（语义节仍有效）」 |

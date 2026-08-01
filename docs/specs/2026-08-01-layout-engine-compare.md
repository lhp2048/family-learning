# 知识树布局引擎对照结论

日期：2026-08-01  
对照页：`web/layout-compare.html`  
预览：`http://127.0.0.1:18028/layout-compare.html`（`./service.sh start` 后；需能访问 esm.sh CDN）

## 候选

| 引擎 | 形态 | 动态布局 | 嵌入成本 | 与「先后/并列」 |
| --- | --- | --- | --- | --- |
| **自研鱼骨** | 时间线鱼骨 | measure→assign | 已在原型内 | 原生支持 `childGroups` |
| **clarity-mind** | tidy-tree 双翼导图 | 量测尺寸后重排 | headless，自绘 SVG | 无序列/并列语义，需另编码 |
| **MindStage SDK** | Walker 导图 | 折叠即重排 | `renderMindMapFromJSON` | 无序列/并列；方向 left/right |
| react-fishbone | 鱼骨 + XYFlow | 有 layout 包（WIP） | 需 React | 鱼骨形态接近，栈重 |

## 主原型收敛：MindStage + 3D

顶栏仅保留：

`MindStage` · `3D`

- MindStage：本地 `vendor/mindstage`，可在 `mindmap-engines.js` 定制间距/方向/皮肤/交互（缩放拖移已包一层）  
- 3D：原知识树空间浏览  
- 鱼骨 / Clarity 代码仍留在目录作参考，主界面不再入口

## 接入边界

- 不改 `courses-data` / 源码格式。  
- 适配：`layout-adapters.js` · 引擎：`mindmap-engines.js`。

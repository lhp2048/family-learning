/*!
 * mindstage-sdk
 * Mind Map Rendering SDK
 * Version: 1.0.0
 * License: MIT
 */
"use strict";
var MindStageSDK = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // index.ts
  var index_exports = {};
  __export(index_exports, {
    COMMON_TAGS: () => COMMON_TAGS,
    DEFAULT_EXPORT_OPTIONS: () => DEFAULT_EXPORT_OPTIONS,
    DEFAULT_LAYOUT_OPTIONS: () => DEFAULT_LAYOUT_OPTIONS,
    DEFAULT_VIEW_STATE: () => DEFAULT_VIEW_STATE,
    LayoutEngine: () => LayoutEngine,
    MAX_DISPLAY_WIDTH: () => MAX_DISPLAY_WIDTH,
    MAX_NODE_CONTENT_LENGTH: () => MAX_NODE_CONTENT_LENGTH,
    MindMapEngine: () => MindMapEngine,
    MindMapRenderer: () => MindMapRenderer,
    NODE_TYPES: () => NODE_TYPES,
    NodeModel: () => NodeModel,
    RenderEngine: () => RenderEngine,
    applyStyleToAll: () => applyStyleToAll,
    expandTextSpans: () => expandTextSpans,
    generateMindMapId: () => generateMindMapId,
    generateNodeId: () => generateNodeId,
    getAllStyles: () => getAllStyles,
    getBranchColor: () => getBranchColor,
    getContrastTextColor: () => getContrastTextColor,
    getDisplayWidth: () => getDisplayWidth,
    getLuminance: () => getLuminance,
    getPriorityColor: () => getPriorityColor,
    hexToRgb: () => hexToRgb,
    isValidId: () => isValidId,
    renderMindMapFromJSON: () => renderMindMapFromJSON,
    setColorInAll: () => setColorInAll,
    stringToTextSpans: () => stringToTextSpans,
    textSpansToString: () => textSpansToString,
    toggleStyleInAll: () => toggleStyleInAll,
    validateMindMap: () => validateMindMap,
    validateNode: () => validateNode,
    validateNodeContent: () => validateNodeContent,
    validateNodeType: () => validateNodeType
  });

  // utils/constants.ts
  var NODE_TYPES = {
    TEXT: "text",
    LINK: "link",
    TAG: "tag",
    ATTACHMENT: "attachment"
  };
  var DEFAULT_LAYOUT_OPTIONS = {
    direction: "horizontal",
    spacing: {
      horizontal: 60,
      // Reduced from 100 to 60, more compact
      vertical: 30
      // Reduced from 50 to 30, more compact
    },
    nodeSize: {
      width: 100,
      height: 30
      // Reduced from 60 to 30, half size
    }
  };
  var DEFAULT_VIEW_STATE = {
    scale: 1,
    translateX: 0,
    translateY: 0
  };
  var DEFAULT_EXPORT_OPTIONS = {
    backgroundColor: "#ffffff",
    transparent: false,
    scale: 1,
    quality: 0.92,
    includeMetadata: true
  };
  var COMMON_TAGS = [
    { label: "Important", color: "#ef4444" },
    { label: "Urgent", color: "#f59e0b" },
    { label: "To Do", color: "#3b82f6" },
    { label: "Done", color: "#10b981" },
    { label: "In Progress", color: "#8b5cf6" },
    { label: "Review", color: "#ec4899" },
    { label: "Idea", color: "#06b6d4" },
    { label: "Issue", color: "#f97316" },
    { label: "Plan", color: "#6366f1" },
    { label: "Note", color: "#14b8a6" },
    { label: "Reference", color: "#a855f7" },
    { label: "Archive", color: "#64748b" }
  ];

  // utils/textSpanUtils.ts
  function textSpansToString(spans) {
    if (typeof spans === "string") {
      return spans;
    }
    return spans.map((span) => span.text).join("");
  }
  function stringToTextSpans(text) {
    if (Array.isArray(text)) {
      return text;
    }
    if (!text || text.trim().length === 0) {
      return [];
    }
    return [{ text }];
  }
  function mergeTextSpans(spans) {
    if (spans.length === 0) {
      return [];
    }
    const result = [];
    let current = { ...spans[0] };
    for (let i = 1; i < spans.length; i++) {
      const next = spans[i];
      const stylesMatch = current.bold === next.bold && current.italic === next.italic && current.underline === next.underline && current.strikethrough === next.strikethrough && current.color === next.color && current.highlight === next.highlight;
      if (stylesMatch) {
        current.text += next.text;
      } else {
        if (current.text.length > 0) {
          result.push(current);
        }
        current = { ...next };
      }
    }
    if (current.text.length > 0) {
      result.push(current);
    }
    return result;
  }
  function expandTextSpans(spans) {
    const textSpans = typeof spans === "string" ? stringToTextSpans(spans) : spans;
    const result = [];
    textSpans.forEach((span, spanIndex) => {
      for (let i = 0; i < span.text.length; i++) {
        result.push({
          char: span.text[i],
          spanIndex,
          charIndex: i,
          span
        });
      }
    });
    return result;
  }
  function applyStyleToAll(spans, style) {
    const textSpans = typeof spans === "string" ? stringToTextSpans(spans) : spans;
    const styledSpans = textSpans.map((span) => ({
      ...span,
      ...style
    }));
    return mergeTextSpans(styledSpans);
  }
  function toggleStyleInAll(spans, styleKey, styleValue) {
    const textSpans = typeof spans === "string" ? stringToTextSpans(spans) : spans;
    let allHaveStyle = textSpans.length > 0;
    textSpans.forEach((span) => {
      if (!span[styleKey]) {
        allHaveStyle = false;
      }
    });
    const shouldApply = styleValue !== void 0 ? styleValue : !allHaveStyle;
    const styledSpans = textSpans.map((span) => {
      if (shouldApply) {
        return { ...span, [styleKey]: true };
      } else {
        const { [styleKey]: removed, ...rest } = span;
        void removed;
        return rest;
      }
    });
    return mergeTextSpans(styledSpans);
  }
  function setColorInAll(spans, color, highlight) {
    const textSpans = typeof spans === "string" ? stringToTextSpans(spans) : spans;
    const styledSpans = textSpans.map((span) => {
      const updated = { ...span };
      if (color === void 0 && "color" in updated) {
        const { color: removedColor, ...rest } = updated;
        void removedColor;
        return rest;
      } else if (color !== void 0) {
        updated.color = color;
      }
      if (highlight === void 0 && "highlight" in updated) {
        const { highlight: removedHighlight, ...rest } = updated;
        void removedHighlight;
        return rest;
      } else if (highlight !== void 0) {
        updated.highlight = highlight;
      }
      return updated;
    });
    return mergeTextSpans(styledSpans);
  }
  function getAllStyles(spans) {
    const textSpans = typeof spans === "string" ? stringToTextSpans(spans) : spans;
    if (textSpans.length === 0) {
      return {};
    }
    const expanded = expandTextSpans(textSpans);
    if (expanded.length === 0) {
      return {};
    }
    const styles = {};
    const allBold = expanded.every((char) => char.span.bold === true);
    const allNotBold = expanded.every((char) => !char.span.bold);
    styles.bold = allBold ? true : allNotBold ? false : void 0;
    const allItalic = expanded.every((char) => char.span.italic === true);
    const allNotItalic = expanded.every((char) => !char.span.italic);
    styles.italic = allItalic ? true : allNotItalic ? false : void 0;
    const allUnderline = expanded.every((char) => char.span.underline === true);
    const allNotUnderline = expanded.every((char) => !char.span.underline);
    styles.underline = allUnderline ? true : allNotUnderline ? false : void 0;
    const allStrikethrough = expanded.every((char) => char.span.strikethrough === true);
    const allNotStrikethrough = expanded.every((char) => !char.span.strikethrough);
    styles.strikethrough = allStrikethrough ? true : allNotStrikethrough ? false : void 0;
    const allSameColor = expanded.every((char) => char.span.color === expanded[0].span.color);
    styles.color = allSameColor ? expanded[0].span.color : void 0;
    const allSameHighlight = expanded.every(
      (char) => char.span.highlight === expanded[0].span.highlight
    );
    styles.highlight = allSameHighlight ? expanded[0].span.highlight : void 0;
    Object.keys(styles).forEach((key) => {
      if (styles[key] === void 0) {
        delete styles[key];
      }
    });
    return styles;
  }

  // engine/LayoutEngine.ts
  var _LayoutEngine = class _LayoutEngine {
    constructor() {
      this.defaultOptions = {
        direction: DEFAULT_LAYOUT_OPTIONS.direction || "horizontal",
        layoutDirection: "right",
        spacing: DEFAULT_LAYOUT_OPTIONS.spacing || { horizontal: 60, vertical: 10 },
        nodeSize: DEFAULT_LAYOUT_OPTIONS.nodeSize || { width: 30, height: 30 },
        nodeVisualStyle: "rectangle"
      };
    }
    /**
     * 测量文本宽度 (Canvas)
     */
    measureTextWidth(text, fontSize = 14, fontWeight = "normal") {
      if (typeof document === "undefined") return text.length * fontSize * 0.6;
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      if (!context) return text.length * fontSize * 0.6;
      context.font = `${fontWeight} ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`;
      return context.measureText(text).width;
    }
    /**
     * 估算节点尺寸
     */
    estimateNodeSize(node, defaultSize, level) {
      const isRoot = node.parentId === null;
      const nodeLevel = level ?? (isRoot ? 0 : void 0);
      const defaultFontSize = isRoot ? 30 : nodeLevel === 1 ? 20 : 14;
      const fontSize = node.meta.style?.fontSize || defaultFontSize;
      const fontWeight = node.meta.style?.fontWeight || "normal";
      const paddingX = nodeLevel === 0 ? 48 : 24;
      const paddingY = 12;
      const lineHeight = fontSize * 1.5;
      const tagsWidth = (node.meta?.tags?.length || 0) * 20;
      const imageWidth = node.meta?.image ? 100 : 0;
      const maxContentWidth = _LayoutEngine.MAX_NODE_WIDTH - paddingX - tagsWidth;
      const availableTextWidth = Math.max(maxContentWidth, imageWidth);
      const contentText = typeof node.content === "string" ? node.content : textSpansToString(node.content);
      const textWithoutFormulaMarkers = contentText;
      const textOnlyWidth = textWithoutFormulaMarkers ? this.measureTextWidth(textWithoutFormulaMarkers, fontSize, fontWeight) : 0;
      const finalContentWidth = Math.max(textOnlyWidth, imageWidth);
      const finalWidth = Math.min(
        _LayoutEngine.MAX_NODE_WIDTH,
        Math.max(defaultSize.width, finalContentWidth + tagsWidth + paddingX)
      );
      const numLines = Math.ceil(textOnlyWidth / availableTextWidth) || 1;
      const imageHeight = node.meta?.image ? 100 : 0;
      const textHeight = numLines * lineHeight;
      const imageTextSpacing = imageHeight > 0 && contentText ? 8 : 0;
      const finalHeight = Math.max(
        defaultSize.height,
        imageHeight + imageTextSpacing + textHeight + paddingY * 2
      );
      return { width: finalWidth, height: finalHeight };
    }
    /**
     * 核心布局入口
     */
    layout(root, options) {
      const mergedOptions = { ...this.defaultOptions, ...options };
      const rootSize = this.estimateNodeSize(root, mergedOptions.nodeSize, 0);
      if (mergedOptions.layoutDirection === "left-right") {
        return this.layoutLeftRight(root, mergedOptions);
      }
      const rootLayoutNode = {
        node: root,
        x: 0,
        y: 0,
        width: rootSize.width,
        height: rootSize.height,
        outerHeight: 0,
        children: [],
        level: 0,
        direction: "right"
        // 根节点本身不重要，子节点决定方向
      };
      const children = root.children || [];
      const leftNodes = [];
      const rightNodes = [];
      if (!root.meta.collapsed) {
        if (mergedOptions.layoutDirection === "mixed" && children.length > 0) {
          const half = Math.ceil(children.length / 2);
          rightNodes.push(...children.slice(0, half));
          leftNodes.push(...children.slice(half));
        } else if (mergedOptions.layoutDirection === "left") {
          leftNodes.push(...children);
        } else {
          rightNodes.push(...children);
        }
      }
      const rightTree = rightNodes.map(
        (node) => this.buildLayoutTree(node, 1, "right", mergedOptions)
      );
      const leftTree = leftNodes.map((node) => this.buildLayoutTree(node, 1, "left", mergedOptions));
      rootLayoutNode.children = [...rightTree, ...leftTree];
      this.calculateTreeBounds(rootLayoutNode, mergedOptions.spacing.vertical);
      if (rightTree.length > 0) {
        const rightBlockHeight = rightTree.reduce((sum, n) => sum + n.outerHeight, 0) + (rightTree.length - 1) * mergedOptions.spacing.vertical;
        const startY = rootLayoutNode.y + rootLayoutNode.height / 2 - rightBlockHeight / 2;
        this.layoutTreePositions(
          rightTree,
          rootLayoutNode.x + rootLayoutNode.width + mergedOptions.spacing.horizontal,
          startY,
          "right",
          mergedOptions
        );
      }
      if (leftTree.length > 0) {
        const leftBlockHeight = leftTree.reduce((sum, n) => sum + n.outerHeight, 0) + (leftTree.length - 1) * mergedOptions.spacing.vertical;
        const startY = rootLayoutNode.y + rootLayoutNode.height / 2 - leftBlockHeight / 2;
        this.layoutTreePositions(
          leftTree,
          rootLayoutNode.x - mergedOptions.spacing.horizontal,
          startY,
          "left",
          mergedOptions
        );
      }
      const result = [];
      this.flattenLayoutTree(rootLayoutNode, result);
      return result;
    }
    /**
     * 左右分布型布局（Left-Right Layout）
     * 根节点在中心，子节点平均分布在左右两侧，围绕根节点中心垂直分布
     */
    layoutLeftRight(root, options) {
      const rootSize = this.estimateNodeSize(root, options.nodeSize, 0);
      const result = [];
      result.push({
        ...root,
        level: 0,
        direction: "right",
        // 根节点默认方向
        position: {
          x: 0 - rootSize.width / 2,
          y: 0 - rootSize.height / 2,
          width: rootSize.width,
          height: rootSize.height
        }
      });
      if (root.meta.collapsed || !root.children || root.children.length === 0) {
        return result;
      }
      const children = root.children;
      const half = Math.ceil(children.length / 2);
      const leftChildren = children.slice(half);
      const rightChildren = children.slice(0, half);
      let rightTotalHeight = 0;
      rightChildren.forEach((child) => {
        const childHeight = this.calculateSubtreeHeight(child, options, 1);
        rightTotalHeight += childHeight;
        if (rightChildren.length > 1) {
          rightTotalHeight += options.spacing.vertical;
        }
      });
      if (rightTotalHeight > 0 && rightChildren.length > 1) {
        rightTotalHeight -= options.spacing.vertical;
      }
      let leftTotalHeight = 0;
      leftChildren.forEach((child) => {
        const childHeight = this.calculateSubtreeHeight(child, options, 1);
        leftTotalHeight += childHeight;
        if (leftChildren.length > 1) {
          leftTotalHeight += options.spacing.vertical;
        }
      });
      if (leftTotalHeight > 0 && leftChildren.length > 1) {
        leftTotalHeight -= options.spacing.vertical;
      }
      let rightY = -rightTotalHeight / 2;
      rightChildren.forEach((child, index) => {
        const childHeight = this.calculateSubtreeHeight(child, options, 1);
        const childCenterY = rightY + childHeight / 2;
        const childResult = this.layoutLeftRightRecursive(
          child,
          1,
          { x: rootSize.width / 2 + options.spacing.horizontal, y: childCenterY },
          "right",
          options
        );
        result.push(...childResult);
        rightY += childHeight;
        if (index < rightChildren.length - 1) {
          rightY += options.spacing.vertical;
        }
      });
      let leftY = -leftTotalHeight / 2;
      leftChildren.forEach((child, index) => {
        const childHeight = this.calculateSubtreeHeight(child, options, 1);
        const childCenterY = leftY + childHeight / 2;
        const childResult = this.layoutLeftRightRecursive(
          child,
          1,
          { x: -rootSize.width / 2 - options.spacing.horizontal, y: childCenterY },
          "left",
          options
        );
        result.push(...childResult);
        leftY += childHeight;
        if (index < leftChildren.length - 1) {
          leftY += options.spacing.vertical;
        }
      });
      return result;
    }
    /**
     * 计算子树的总高度（包括所有子节点）
     */
    calculateSubtreeHeight(node, options, level) {
      const nodeLevel = level ?? (node.parentId === null ? 0 : void 0);
      const nodeSize = this.estimateNodeSize(node, options.nodeSize, nodeLevel);
      if (node.meta.collapsed || !node.children || node.children.length === 0) {
        return nodeSize.height;
      }
      const children = node.children;
      let childrenHeight = 0;
      const childLevel = (nodeLevel ?? 0) + 1;
      children.forEach((child, index) => {
        childrenHeight += this.calculateSubtreeHeight(child, options, childLevel);
        if (index < children.length - 1) {
          childrenHeight += options.spacing.vertical;
        }
      });
      return Math.max(nodeSize.height, childrenHeight);
    }
    /**
     * 左右分布型布局递归函数
     */
    layoutLeftRightRecursive(node, level, parentPos, direction, options) {
      const result = [];
      const nodeSize = this.estimateNodeSize(node, options.nodeSize, level);
      const nodeX = direction === "right" ? parentPos.x : parentPos.x - nodeSize.width;
      result.push({
        ...node,
        level,
        direction,
        position: {
          x: nodeX,
          y: parentPos.y - nodeSize.height / 2,
          width: nodeSize.width,
          height: nodeSize.height
        }
      });
      if (node.meta.collapsed || !node.children || node.children.length === 0) {
        return result;
      }
      const children = node.children;
      const nextX = direction === "right" ? nodeX + nodeSize.width + options.spacing.horizontal : nodeX - options.spacing.horizontal;
      let childrenTotalHeight = 0;
      children.forEach((child, index) => {
        const childHeight = this.calculateSubtreeHeight(child, options, level + 1);
        childrenTotalHeight += childHeight;
        if (index < children.length - 1) {
          childrenTotalHeight += options.spacing.vertical;
        }
      });
      let childY = parentPos.y - childrenTotalHeight / 2;
      children.forEach((child, index) => {
        const childHeight = this.calculateSubtreeHeight(child, options, level + 1);
        const childCenterY = childY + childHeight / 2;
        const childResult = this.layoutLeftRightRecursive(
          child,
          level + 1,
          { x: nextX, y: childCenterY },
          direction,
          options
        );
        result.push(...childResult);
        childY += childHeight;
        if (index < children.length - 1) {
          childY += options.spacing.vertical;
        }
      });
      return result;
    }
    /**
     * 递归构建布局树结构 & 计算自身尺寸
     */
    buildLayoutTree(node, level, direction, options) {
      const size = this.estimateNodeSize(node, options.nodeSize, level);
      const layoutNode = {
        node,
        x: 0,
        y: 0,
        width: size.width,
        height: size.height,
        outerHeight: 0,
        children: [],
        level,
        direction
      };
      if (!node.meta.collapsed && node.children && node.children.length > 0) {
        layoutNode.children = node.children.map(
          (child) => this.buildLayoutTree(child, level + 1, direction, options)
        );
      }
      return layoutNode;
    }
    /**
     * 计算树的包围盒高度 (后序遍历)
     * 核心逻辑：outerHeight = max(node.height, children_total_height)
     */
    calculateTreeBounds(node, baseSpacing) {
      if (node.children.length === 0) {
        node.outerHeight = node.height;
        return;
      }
      node.children.forEach((child) => this.calculateTreeBounds(child, baseSpacing));
      const levelFactor = Math.max(0.5, 1 - node.level * 0.1);
      const spacing = baseSpacing * levelFactor;
      const childrenHeight = node.children.reduce((sum, child) => sum + child.outerHeight, 0) + (node.children.length - 1) * spacing;
      node.outerHeight = Math.max(node.height, childrenHeight);
    }
    /**
     * 计算节点位置 (前序遍历)
     */
    layoutTreePositions(nodes, xBase, yStart, direction, options) {
      let currentY = yStart;
      const baseSpacing = options.spacing.vertical;
      nodes.forEach((node) => {
        const x = direction === "right" ? xBase : xBase - node.width;
        const y = currentY + (node.outerHeight - node.height) / 2;
        node.x = x;
        node.y = y;
        if (node.children.length > 0) {
          const levelFactor2 = Math.max(0.5, 1 - node.level * 0.1);
          const spacing = baseSpacing * levelFactor2;
          const childrenBlockHeight = node.children.reduce((sum, c) => sum + c.outerHeight, 0) + (node.children.length - 1) * spacing;
          const childrenStartY = node.y + node.height / 2 - childrenBlockHeight / 2;
          const nextXBase = direction === "right" ? node.x + node.width + options.spacing.horizontal : node.x - options.spacing.horizontal;
          this.layoutTreePositions(node.children, nextXBase, childrenStartY, direction, options);
        }
        const levelFactor = Math.max(0.5, 1 - node.level * 0.1);
        currentY += node.outerHeight + baseSpacing * levelFactor;
      });
    }
    /**
     * 展平树结构输出
     */
    flattenLayoutTree(layoutNode, result) {
      result.push({
        ...layoutNode.node,
        level: layoutNode.level,
        direction: layoutNode.direction,
        position: {
          x: layoutNode.x,
          y: layoutNode.y,
          width: layoutNode.width,
          height: layoutNode.height
        }
      });
      layoutNode.children.forEach((child) => this.flattenLayoutTree(child, result));
    }
    /**
     * 计算连接线
     */
    calculateConnections(nodes, options) {
      const layoutDirection = options?.layoutDirection || "right";
      if (layoutDirection === "left-right") {
        return this.calculateLeftRightConnections(nodes, options);
      } else {
        return this.calculateTreeConnections(nodes, options);
      }
    }
    /**
     * 计算单侧树形布局的连接线
     */
    calculateTreeConnections(nodes, options) {
      const connections = [];
      const nodeMap = new Map(nodes.map((n) => [n.id, n]));
      nodes.forEach((node) => {
        if (node.parentId) {
          const parent = nodeMap.get(node.parentId);
          if (parent) {
            const isLeft = node.position.x < parent.position.x;
            const startPoint = {
              x: isLeft ? parent.position.x : parent.position.x + parent.position.width,
              y: parent.position.y + parent.position.height / 2
            };
            const endPoint = {
              x: isLeft ? node.position.x + node.position.width : node.position.x,
              y: node.position.y + node.position.height / 2
            };
            if (options?.nodeVisualStyle === "underline") {
              startPoint.y = parent.position.y + parent.position.height;
              endPoint.y = node.position.y + node.position.height;
            }
            const path = this.calculateBezierPath(startPoint, endPoint, isLeft);
            connections.push({
              from: parent.id,
              to: node.id,
              level: node.level || 0,
              fromPoint: startPoint,
              toPoint: endPoint,
              path,
              connectionType: options?.connectionType || "direct"
            });
          }
        }
      });
      return connections;
    }
    /**
     * 计算左右分布型布局的连接线
     * 根节点从左侧和右侧分别连接子节点
     */
    calculateLeftRightConnections(nodes, options) {
      const connections = [];
      const nodeMap = new Map(nodes.map((n) => [n.id, n]));
      nodes.forEach((node) => {
        if (node.parentId) {
          const parent = nodeMap.get(node.parentId);
          if (parent) {
            const parentCenterX = parent.position.x + parent.position.width / 2;
            const nodeCenterX = node.position.x + node.position.width / 2;
            const isLeft = nodeCenterX < parentCenterX;
            const parentCenterY = parent.position.y + parent.position.height / 2;
            let startPoint;
            if (parent.level === 0) {
              if (isLeft) {
                startPoint = {
                  x: parent.position.x,
                  y: parentCenterY
                };
              } else {
                startPoint = {
                  x: parent.position.x + parent.position.width,
                  y: parentCenterY
                };
              }
            } else {
              const grandParent = parent.parentId ? nodeMap.get(parent.parentId) : null;
              if (grandParent) {
                const grandParentCenterX = grandParent.position.x + grandParent.position.width / 2;
                const parentIsLeft = parentCenterX < grandParentCenterX;
                startPoint = {
                  x: parentIsLeft ? parent.position.x : parent.position.x + parent.position.width,
                  y: parentCenterY
                };
              } else {
                startPoint = {
                  x: isLeft ? parent.position.x : parent.position.x + parent.position.width,
                  y: parentCenterY
                };
              }
            }
            const endPoint = {
              x: isLeft ? node.position.x + node.position.width : node.position.x,
              y: node.position.y + node.position.height / 2
            };
            if (options?.nodeVisualStyle === "underline") {
              startPoint.y = parent.position.y + parent.position.height;
              endPoint.y = node.position.y + node.position.height;
            }
            const path = this.calculateBezierPath(startPoint, endPoint, isLeft);
            connections.push({
              from: parent.id,
              to: node.id,
              level: node.level || 0,
              fromPoint: startPoint,
              toPoint: endPoint,
              path,
              connectionType: options?.connectionType || "direct"
            });
          }
        }
      });
      return connections;
    }
    /**
     * 计算平滑的三次贝塞尔曲线 (XMind 风格)
     */
    calculateBezierPath(start, end, isLeft) {
      const distX = Math.abs(end.x - start.x);
      const controlOffset = Math.max(distX * 0.4, 20);
      const cp1 = {
        x: isLeft ? start.x - controlOffset : start.x + controlOffset,
        y: start.y
      };
      const cp2 = {
        x: isLeft ? end.x + controlOffset : end.x - controlOffset,
        y: end.y
      };
      return `M ${start.x} ${start.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${end.x} ${end.y}`;
    }
    detectCollisions() {
      return [];
    }
    optimizeLayout(nodes) {
      return nodes;
    }
  };
  // 节点最大宽度限制（超过此宽度将自动换行）
  _LayoutEngine.MAX_NODE_WIDTH = 500;
  var LayoutEngine = _LayoutEngine;

  // utils/colorUtils.ts
  function hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null;
  }
  function getLuminance(rgb) {
    const [r, g, b] = [rgb.r, rgb.g, rgb.b].map((val) => {
      val = val / 255;
      return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function getContrastTextColor(backgroundColor) {
    let normalizedColor = backgroundColor.trim();
    if (!normalizedColor.startsWith("#")) {
      normalizedColor = "#" + normalizedColor;
    }
    if (normalizedColor.length === 4) {
      normalizedColor = "#" + normalizedColor[1] + normalizedColor[1] + normalizedColor[2] + normalizedColor[2] + normalizedColor[3] + normalizedColor[3];
    }
    const rgb = hexToRgb(normalizedColor);
    if (!rgb) {
      return "#ffffff";
    }
    const luminance = getLuminance(rgb);
    return luminance < 0.5 ? "#ffffff" : "#000000";
  }
  function getBranchColor(siblingIndex, _totalSiblings, palette) {
    if (!palette || palette.length === 0) {
      return "#6366f1";
    }
    if (palette.length === 1) {
      return palette[0];
    }
    const colorIndex = siblingIndex % palette.length;
    return palette[colorIndex];
  }
  function getPriorityColor(priority) {
    const priorityColors = {
      1: "#3b82f6",
      // 蓝色 - 低优先级
      2: "#06b6d4",
      // 青色
      3: "#10b981",
      // 绿色
      4: "#eab308",
      // 黄色 - 中等优先级
      5: "#f59e0b",
      // 橙色
      6: "#ef4444",
      // 红色 - 高优先级
      7: "#a855f7"
      // 紫色 - 最高优先级
    };
    const validPriority = Math.max(1, Math.min(7, Math.round(priority)));
    return priorityColors[validPriority] || priorityColors[4];
  }

  // engine/RenderEngine.ts
  var RenderEngine = class {
    constructor() {
      // 默认分支颜色调色板（多彩色系）
      this.DEFAULT_BRANCH_PALETTE = [
        "#6366f1",
        // 靛蓝
        "#8b5cf6",
        // 紫色
        "#ec4899",
        // 粉色
        "#f43f5e",
        // 玫瑰红
        "#ef4444",
        // 红色
        "#f59e0b",
        // 橙色
        "#eab308",
        // 黄色
        "#84cc16",
        // 黄绿色
        "#22c55e",
        // 绿色
        "#10b981",
        // 翠绿
        "#14b8a6",
        // 青色
        "#06b6d4",
        // 天蓝
        "#3b82f6",
        // 蓝色
        "#6366f1"
        // 靛蓝（循环）
      ];
    }
    escapeXml(text) {
      return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
    }
    /**
     * Calculate branch color for a node based on its parent's branch and sibling index
     * 根据节点的父分支和兄弟索引计算分支颜色
     */
    calculateBranchColor(node, nodes, nodeColorMap, options = {}) {
      if (node.meta.style?.backgroundColor) {
        return node.meta.style.backgroundColor;
      }
      if (node.level === 0) {
        return "#ffffff";
      }
      if (!node.parentId) {
        return "#ffffff";
      }
      const parent = nodes.find((n) => n.id === node.parentId);
      if (!parent) {
        return "#ffffff";
      }
      const siblings = nodes.filter((n) => n.parentId === node.parentId && n.level === node.level);
      const siblingIndex = siblings.sort((a, b) => a.position.y - b.position.y).findIndex((n) => n.id === node.id);
      const parentBranchColor = nodeColorMap.get(node.parentId) || "#6366f1";
      if (node.level === 1) {
        const palette = options.branchPalette || this.DEFAULT_BRANCH_PALETTE;
        return getBranchColor(siblingIndex, siblings.length, palette);
      }
      return this.adjustColorBrightness(parentBranchColor, 0.15, siblingIndex * 0.05);
    }
    /**
     * Adjust color brightness and slightly shift hue
     * 调整颜色亮度并略微调整色调
     */
    adjustColorBrightness(hex, brightnessDelta, hueShift = 0) {
      const hexMatch = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      if (!hexMatch) return "#f0f0f0";
      const r = parseInt(hexMatch[1], 16);
      const g = parseInt(hexMatch[2], 16);
      const b = parseInt(hexMatch[3], 16);
      const rgbToHsl = (r2, g2, b2) => {
        r2 /= 255;
        g2 /= 255;
        b2 /= 255;
        const max = Math.max(r2, g2, b2);
        const min = Math.min(r2, g2, b2);
        let hue = 0, s2 = 0;
        const l2 = (max + min) / 2;
        if (max !== min) {
          const d = max - min;
          s2 = l2 > 0.5 ? d / (2 - max - min) : d / (max + min);
          switch (max) {
            case r2:
              hue = ((g2 - b2) / d + (g2 < b2 ? 6 : 0)) / 6;
              break;
            case g2:
              hue = ((b2 - r2) / d + 2) / 6;
              break;
            case b2:
              hue = ((r2 - g2) / d + 4) / 6;
              break;
          }
        }
        return [hue, s2, l2];
      };
      const [currentHue, s, l] = rgbToHsl(r, g, b);
      const newL = Math.max(0.9, Math.min(1, l + brightnessDelta));
      const newH = (currentHue + hueShift) % 1;
      const hslToRgb = (hue, s2, l2) => {
        let r2, g2, b2;
        if (s2 === 0) {
          r2 = g2 = b2 = l2;
        } else {
          const hue2rgb = (p2, q2, t) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1 / 6) return p2 + (q2 - p2) * 6 * t;
            if (t < 1 / 2) return q2;
            if (t < 2 / 3) return p2 + (q2 - p2) * (2 / 3 - t) * 6;
            return p2;
          };
          const q = l2 < 0.5 ? l2 * (1 + s2) : l2 + s2 - l2 * s2;
          const p = 2 * l2 - q;
          r2 = hue2rgb(p, q, hue + 1 / 3);
          g2 = hue2rgb(p, q, hue);
          b2 = hue2rgb(p, q, hue - 1 / 3);
        }
        return [Math.round(r2 * 255), Math.round(g2 * 255), Math.round(b2 * 255)];
      };
      const [newR, newG, newB] = hslToRgb(newH, s, newL);
      return `#${[newR, newG, newB].map((x) => {
        const hex2 = x.toString(16);
        return hex2.length === 1 ? "0" + hex2 : hex2;
      }).join("")}`;
    }
    getNodeStyle(node, options, bgColor) {
      const styles = [];
      const isRoot = node.level === 0;
      const defaultBg = isRoot ? "#6366f1" : "#ffffff";
      const backgroundColor = bgColor || node.meta.style?.backgroundColor || defaultBg;
      const borderColor = node.meta.style?.borderColor || this.getBorderColorFromBackground(backgroundColor);
      const borderWidth = node.meta.style?.borderWidth || 2;
      styles.push(`fill: ${backgroundColor}`);
      styles.push(`stroke: ${borderColor}`);
      styles.push(`stroke-width: ${borderWidth}`);
      if (options.highlightNodeIds?.includes(node.id)) {
        styles.push(
          "stroke: #096DD9; stroke-width: 3; filter: drop-shadow(0 0 4px rgba(9, 109, 217, 0.5));"
        );
      }
      if (options.selectedNodeIds?.includes(node.id)) {
        styles.push("stroke: #1890FF; stroke-width: 3;");
      }
      return styles.join("; ");
    }
    /**
     * Get border color from background color
     * 根据背景色计算边框颜色
     */
    getBorderColorFromBackground(bgColor) {
      if (bgColor === "#ffffff" || bgColor === "#fff") {
        return "#e0e0e0";
      }
      return this.adjustColorBrightness(bgColor, -0.3);
    }
    renderNode(node, options, bgColor) {
      const { x, y, width, height } = node.position;
      const style = this.getNodeStyle(node, options, bgColor);
      const contentText = typeof node.content === "string" ? node.content : node.content.map((span) => span.text).join("");
      const content = this.escapeXml(contentText);
      const collapseButton = this.renderCollapseButton(node, options);
      const rx = node.level === 0 ? 12 : 8;
      const rect = `<rect
      x="${x}"
      y="${y}"
      width="${width}"
      height="${height}"
      rx="${rx}"
      style="${style}"
    />`;
      const textX = x + width / 2;
      const textY = y + height / 2;
      const isRoot = node.level === 0;
      const defaultFontSize = isRoot ? 30 : node.level === 1 ? 20 : 14;
      const fontSize = node.meta.style?.fontSize || defaultFontSize;
      const fontWeight = node.level === 0 ? "bold" : node.meta.style?.fontWeight || "normal";
      const fillColor = node.meta.style?.color || "#333333";
      const text = `<text
      x="${textX}"
      y="${textY}"
      text-anchor="middle"
      dominant-baseline="central"
      dy=".1em" 
      font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
      font-size="${fontSize}"
      font-weight="${fontWeight}"
      fill="${fillColor}"
      style="pointer-events: none;"
    >${content}</text>`;
      return `<g class="node-group" data-id="${node.id}">${rect}${text}${collapseButton}</g>`;
    }
    /**
     * 渲染折叠/展开按钮
     */
    renderCollapseButton(node, options) {
      if (options.collapsible === false) {
        return "";
      }
      if (!node.children || node.children.length === 0) {
        return "";
      }
      const { x, y, width, height } = node.position;
      const isCollapsed = node.meta.collapsed === true;
      const direction = node.direction || "right";
      const r = 8;
      const btnX = direction === "right" ? x + width : x;
      const btnY = y + height / 2;
      const circle = `<circle
      cx="${btnX}"
      cy="${btnY}"
      r="${r}"
      fill="white"
      stroke="#6366f1"
      stroke-width="1"
      class="collapse-btn"
      data-id="${node.id}"
      style="cursor: pointer;"
    />`;
      const signSize = 4;
      const horizontalLine = `<line
      x1="${btnX - signSize}" y1="${btnY}"
      x2="${btnX + signSize}" y2="${btnY}"
      stroke="#6366f1"
      stroke-width="1.5"
      style="pointer-events: none;"
    />`;
      const verticalLine = isCollapsed ? `<line
      x1="${btnX}" y1="${btnY - signSize}"
      x2="${btnX}" y2="${btnY + signSize}"
      stroke="#6366f1"
      stroke-width="1.5"
      style="pointer-events: none;"
    />` : "";
      return `<g class="collapse-group">${circle}${horizontalLine}${verticalLine}</g>`;
    }
    renderToSVG(nodes, connections, options = {}) {
      const scale = options.scale || 1;
      const padding = options.padding || 40;
      const backgroundColor = options.backgroundColor || "#f5f7fa";
      const showConnections = options.showConnections !== false;
      const bounds = this.calculateBounds(nodes);
      const contentWidth = bounds.maxX - bounds.minX;
      const contentHeight = bounds.maxY - bounds.minY;
      const width = (contentWidth + padding * 2) * scale;
      const height = (contentHeight + padding * 2) * scale;
      const nodeColorMap = /* @__PURE__ */ new Map();
      nodes.forEach((node) => {
        const color = this.calculateBranchColor(node, nodes, nodeColorMap, options);
        nodeColorMap.set(node.id, color);
      });
      const svgContent = [];
      svgContent.push(
        `<rect x="0" y="0" width="${width}" height="${height}" fill="${backgroundColor}" />`
      );
      const translateX = (-bounds.minX + padding) * scale;
      const translateY = (-bounds.minY + padding) * scale;
      svgContent.push(`<g transform="translate(${translateX}, ${translateY}) scale(${scale})">`);
      if (showConnections) {
        connections.forEach((conn) => {
          let strokeColor = conn.color;
          if (!strokeColor) {
            const targetNodeColor = nodeColorMap.get(conn.to);
            if (targetNodeColor && targetNodeColor !== "#ffffff") {
              strokeColor = this.adjustColorBrightness(targetNodeColor, -0.4);
            } else {
              const level = conn.level ?? 0;
              strokeColor = level === 0 ? "#A0A0A0" : "#C0C0C0";
            }
          }
          const strokeWidth = Math.max(1, 3 - (conn.level ?? 0) * 0.5);
          if (conn.path) {
            svgContent.push(`<path
            d="${conn.path}"
            fill="none"
            stroke="${strokeColor}"
            stroke-width="${strokeWidth}"
            stroke-linecap="round"
          />`);
          }
        });
      }
      nodes.forEach((node) => {
        const bgColor = nodeColorMap.get(node.id);
        svgContent.push(this.renderNode(node, options, bgColor));
      });
      svgContent.push("</g>");
      return `<?xml version="1.0" encoding="UTF-8"?>
<svg
  xmlns="http://www.w3.org/2000/svg"
  width="${width}"
  height="${height}"
  viewBox="0 0 ${width} ${height}"
  style="font-family: sans-serif;"
>
  ${svgContent.join("\n  ")}
</svg>`;
    }
    renderToCanvas(nodes, connections, canvas, options = {}) {
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Cannot get 2d context");
      const dpr = window.devicePixelRatio || 1;
      const scale = options.scale || 1;
      const padding = options.padding || 40;
      const bounds = this.calculateBounds(nodes);
      const logicWidth = bounds.maxX - bounds.minX + padding * 2;
      const logicHeight = bounds.maxY - bounds.minY + padding * 2;
      canvas.width = logicWidth * scale * dpr;
      canvas.height = logicHeight * scale * dpr;
      canvas.style.width = `${logicWidth * scale}px`;
      canvas.style.height = `${logicHeight * scale}px`;
      ctx.scale(dpr * scale, dpr * scale);
      ctx.fillStyle = options.backgroundColor || "#f5f7fa";
      ctx.fillRect(0, 0, logicWidth, logicHeight);
      ctx.translate(-bounds.minX + padding, -bounds.minY + padding);
      if (options.showConnections !== false) {
        connections.forEach((conn) => {
          if (!conn.path) return;
          if (!conn.fromPoint || !conn.toPoint) return;
          const level = conn.level ?? 0;
          const strokeColor = level === 0 ? "#A0A0A0" : "#C0C0C0";
          const strokeWidth = Math.max(1, 3 - level * 0.5);
          ctx.beginPath();
          const { fromPoint, toPoint } = conn;
          const isLeft = toPoint.x < fromPoint.x;
          const distX = Math.abs(toPoint.x - fromPoint.x);
          const controlOffset = Math.max(distX * 0.4, 20);
          ctx.moveTo(fromPoint.x, fromPoint.y);
          ctx.bezierCurveTo(
            isLeft ? fromPoint.x - controlOffset : fromPoint.x + controlOffset,
            fromPoint.y,
            isLeft ? toPoint.x + controlOffset : toPoint.x - controlOffset,
            toPoint.y,
            toPoint.x,
            toPoint.y
          );
          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = strokeWidth;
          ctx.lineCap = "round";
          ctx.stroke();
        });
      }
      nodes.forEach((node) => {
        const { x, y, width, height } = node.position;
        const rx = node.level === 0 ? 6 : 4;
        ctx.shadowColor = "rgba(0, 0, 0, 0.1)";
        ctx.shadowBlur = 4;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = node.meta.style?.backgroundColor || "#ffffff";
        ctx.strokeStyle = node.meta.style?.borderColor || "#e0e0e0";
        ctx.lineWidth = node.meta.style?.borderWidth || 2;
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(x, y, width, height, rx);
        } else {
          ctx.rect(x, y, width, height);
        }
        ctx.fill();
        ctx.shadowColor = "transparent";
        ctx.stroke();
        ctx.fillStyle = node.meta.style?.color || "#333333";
        const isRoot = node.level === 0;
        const defaultFontSize = isRoot ? 30 : node.level === 1 ? 20 : 14;
        const fontSize = node.meta.style?.fontSize || defaultFontSize;
        const fontWeight = node.level === 0 ? "bold" : node.meta.style?.fontWeight || "normal";
        const contentText = typeof node.content === "string" ? node.content : textSpansToString(node.content);
        ctx.font = `${fontWeight} ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(contentText, x + width / 2, y + height / 2);
      });
    }
    calculateBounds(nodes) {
      if (nodes.length === 0) return { minX: 0, minY: 0, maxX: 100, maxY: 100 };
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      nodes.forEach((n) => {
        minX = Math.min(minX, n.position.x);
        minY = Math.min(minY, n.position.y);
        maxX = Math.max(maxX, n.position.x + n.position.width);
        maxY = Math.max(maxY, n.position.y + n.position.height);
      });
      return { minX, minY, maxX, maxY };
    }
    async export(_format, _options) {
      throw new Error("Method not implemented.");
    }
  };

  // node_modules/nanoid/url-alphabet/index.js
  var urlAlphabet = "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict";

  // node_modules/nanoid/index.browser.js
  var nanoid = (size = 21) => {
    let id = "";
    let bytes = crypto.getRandomValues(new Uint8Array(size |= 0));
    while (size--) {
      id += urlAlphabet[bytes[size] & 63];
    }
    return id;
  };

  // utils/id.ts
  function generateNodeId() {
    return `node_${nanoid()}`;
  }
  function generateMindMapId() {
    return `mindmap_${nanoid()}`;
  }
  function isValidId(id) {
    return typeof id === "string" && id.length > 0;
  }

  // node_modules/zod/v3/external.js
  var external_exports = {};
  __export(external_exports, {
    BRAND: () => BRAND,
    DIRTY: () => DIRTY,
    EMPTY_PATH: () => EMPTY_PATH,
    INVALID: () => INVALID,
    NEVER: () => NEVER,
    OK: () => OK,
    ParseStatus: () => ParseStatus,
    Schema: () => ZodType,
    ZodAny: () => ZodAny,
    ZodArray: () => ZodArray,
    ZodBigInt: () => ZodBigInt,
    ZodBoolean: () => ZodBoolean,
    ZodBranded: () => ZodBranded,
    ZodCatch: () => ZodCatch,
    ZodDate: () => ZodDate,
    ZodDefault: () => ZodDefault,
    ZodDiscriminatedUnion: () => ZodDiscriminatedUnion,
    ZodEffects: () => ZodEffects,
    ZodEnum: () => ZodEnum,
    ZodError: () => ZodError,
    ZodFirstPartyTypeKind: () => ZodFirstPartyTypeKind,
    ZodFunction: () => ZodFunction,
    ZodIntersection: () => ZodIntersection,
    ZodIssueCode: () => ZodIssueCode,
    ZodLazy: () => ZodLazy,
    ZodLiteral: () => ZodLiteral,
    ZodMap: () => ZodMap,
    ZodNaN: () => ZodNaN,
    ZodNativeEnum: () => ZodNativeEnum,
    ZodNever: () => ZodNever,
    ZodNull: () => ZodNull,
    ZodNullable: () => ZodNullable,
    ZodNumber: () => ZodNumber,
    ZodObject: () => ZodObject,
    ZodOptional: () => ZodOptional,
    ZodParsedType: () => ZodParsedType,
    ZodPipeline: () => ZodPipeline,
    ZodPromise: () => ZodPromise,
    ZodReadonly: () => ZodReadonly,
    ZodRecord: () => ZodRecord,
    ZodSchema: () => ZodType,
    ZodSet: () => ZodSet,
    ZodString: () => ZodString,
    ZodSymbol: () => ZodSymbol,
    ZodTransformer: () => ZodEffects,
    ZodTuple: () => ZodTuple,
    ZodType: () => ZodType,
    ZodUndefined: () => ZodUndefined,
    ZodUnion: () => ZodUnion,
    ZodUnknown: () => ZodUnknown,
    ZodVoid: () => ZodVoid,
    addIssueToContext: () => addIssueToContext,
    any: () => anyType,
    array: () => arrayType,
    bigint: () => bigIntType,
    boolean: () => booleanType,
    coerce: () => coerce,
    custom: () => custom,
    date: () => dateType,
    datetimeRegex: () => datetimeRegex,
    defaultErrorMap: () => en_default,
    discriminatedUnion: () => discriminatedUnionType,
    effect: () => effectsType,
    enum: () => enumType,
    function: () => functionType,
    getErrorMap: () => getErrorMap,
    getParsedType: () => getParsedType,
    instanceof: () => instanceOfType,
    intersection: () => intersectionType,
    isAborted: () => isAborted,
    isAsync: () => isAsync,
    isDirty: () => isDirty,
    isValid: () => isValid,
    late: () => late,
    lazy: () => lazyType,
    literal: () => literalType,
    makeIssue: () => makeIssue,
    map: () => mapType,
    nan: () => nanType,
    nativeEnum: () => nativeEnumType,
    never: () => neverType,
    null: () => nullType,
    nullable: () => nullableType,
    number: () => numberType,
    object: () => objectType,
    objectUtil: () => objectUtil,
    oboolean: () => oboolean,
    onumber: () => onumber,
    optional: () => optionalType,
    ostring: () => ostring,
    pipeline: () => pipelineType,
    preprocess: () => preprocessType,
    promise: () => promiseType,
    quotelessJson: () => quotelessJson,
    record: () => recordType,
    set: () => setType,
    setErrorMap: () => setErrorMap,
    strictObject: () => strictObjectType,
    string: () => stringType,
    symbol: () => symbolType,
    transformer: () => effectsType,
    tuple: () => tupleType,
    undefined: () => undefinedType,
    union: () => unionType,
    unknown: () => unknownType,
    util: () => util,
    void: () => voidType
  });

  // node_modules/zod/v3/helpers/util.js
  var util;
  (function(util2) {
    util2.assertEqual = (_) => {
    };
    function assertIs(_arg) {
    }
    util2.assertIs = assertIs;
    function assertNever(_x) {
      throw new Error();
    }
    util2.assertNever = assertNever;
    util2.arrayToEnum = (items) => {
      const obj = {};
      for (const item of items) {
        obj[item] = item;
      }
      return obj;
    };
    util2.getValidEnumValues = (obj) => {
      const validKeys = util2.objectKeys(obj).filter((k) => typeof obj[obj[k]] !== "number");
      const filtered = {};
      for (const k of validKeys) {
        filtered[k] = obj[k];
      }
      return util2.objectValues(filtered);
    };
    util2.objectValues = (obj) => {
      return util2.objectKeys(obj).map(function(e) {
        return obj[e];
      });
    };
    util2.objectKeys = typeof Object.keys === "function" ? (obj) => Object.keys(obj) : (object) => {
      const keys = [];
      for (const key in object) {
        if (Object.prototype.hasOwnProperty.call(object, key)) {
          keys.push(key);
        }
      }
      return keys;
    };
    util2.find = (arr, checker) => {
      for (const item of arr) {
        if (checker(item))
          return item;
      }
      return void 0;
    };
    util2.isInteger = typeof Number.isInteger === "function" ? (val) => Number.isInteger(val) : (val) => typeof val === "number" && Number.isFinite(val) && Math.floor(val) === val;
    function joinValues(array, separator = " | ") {
      return array.map((val) => typeof val === "string" ? `'${val}'` : val).join(separator);
    }
    util2.joinValues = joinValues;
    util2.jsonStringifyReplacer = (_, value) => {
      if (typeof value === "bigint") {
        return value.toString();
      }
      return value;
    };
  })(util || (util = {}));
  var objectUtil;
  (function(objectUtil2) {
    objectUtil2.mergeShapes = (first, second) => {
      return {
        ...first,
        ...second
        // second overwrites first
      };
    };
  })(objectUtil || (objectUtil = {}));
  var ZodParsedType = util.arrayToEnum([
    "string",
    "nan",
    "number",
    "integer",
    "float",
    "boolean",
    "date",
    "bigint",
    "symbol",
    "function",
    "undefined",
    "null",
    "array",
    "object",
    "unknown",
    "promise",
    "void",
    "never",
    "map",
    "set"
  ]);
  var getParsedType = (data) => {
    const t = typeof data;
    switch (t) {
      case "undefined":
        return ZodParsedType.undefined;
      case "string":
        return ZodParsedType.string;
      case "number":
        return Number.isNaN(data) ? ZodParsedType.nan : ZodParsedType.number;
      case "boolean":
        return ZodParsedType.boolean;
      case "function":
        return ZodParsedType.function;
      case "bigint":
        return ZodParsedType.bigint;
      case "symbol":
        return ZodParsedType.symbol;
      case "object":
        if (Array.isArray(data)) {
          return ZodParsedType.array;
        }
        if (data === null) {
          return ZodParsedType.null;
        }
        if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
          return ZodParsedType.promise;
        }
        if (typeof Map !== "undefined" && data instanceof Map) {
          return ZodParsedType.map;
        }
        if (typeof Set !== "undefined" && data instanceof Set) {
          return ZodParsedType.set;
        }
        if (typeof Date !== "undefined" && data instanceof Date) {
          return ZodParsedType.date;
        }
        return ZodParsedType.object;
      default:
        return ZodParsedType.unknown;
    }
  };

  // node_modules/zod/v3/ZodError.js
  var ZodIssueCode = util.arrayToEnum([
    "invalid_type",
    "invalid_literal",
    "custom",
    "invalid_union",
    "invalid_union_discriminator",
    "invalid_enum_value",
    "unrecognized_keys",
    "invalid_arguments",
    "invalid_return_type",
    "invalid_date",
    "invalid_string",
    "too_small",
    "too_big",
    "invalid_intersection_types",
    "not_multiple_of",
    "not_finite"
  ]);
  var quotelessJson = (obj) => {
    const json = JSON.stringify(obj, null, 2);
    return json.replace(/"([^"]+)":/g, "$1:");
  };
  var ZodError = class _ZodError extends Error {
    get errors() {
      return this.issues;
    }
    constructor(issues) {
      super();
      this.issues = [];
      this.addIssue = (sub) => {
        this.issues = [...this.issues, sub];
      };
      this.addIssues = (subs = []) => {
        this.issues = [...this.issues, ...subs];
      };
      const actualProto = new.target.prototype;
      if (Object.setPrototypeOf) {
        Object.setPrototypeOf(this, actualProto);
      } else {
        this.__proto__ = actualProto;
      }
      this.name = "ZodError";
      this.issues = issues;
    }
    format(_mapper) {
      const mapper = _mapper || function(issue) {
        return issue.message;
      };
      const fieldErrors = { _errors: [] };
      const processError = (error) => {
        for (const issue of error.issues) {
          if (issue.code === "invalid_union") {
            issue.unionErrors.map(processError);
          } else if (issue.code === "invalid_return_type") {
            processError(issue.returnTypeError);
          } else if (issue.code === "invalid_arguments") {
            processError(issue.argumentsError);
          } else if (issue.path.length === 0) {
            fieldErrors._errors.push(mapper(issue));
          } else {
            let curr = fieldErrors;
            let i = 0;
            while (i < issue.path.length) {
              const el = issue.path[i];
              const terminal = i === issue.path.length - 1;
              if (!terminal) {
                curr[el] = curr[el] || { _errors: [] };
              } else {
                curr[el] = curr[el] || { _errors: [] };
                curr[el]._errors.push(mapper(issue));
              }
              curr = curr[el];
              i++;
            }
          }
        }
      };
      processError(this);
      return fieldErrors;
    }
    static assert(value) {
      if (!(value instanceof _ZodError)) {
        throw new Error(`Not a ZodError: ${value}`);
      }
    }
    toString() {
      return this.message;
    }
    get message() {
      return JSON.stringify(this.issues, util.jsonStringifyReplacer, 2);
    }
    get isEmpty() {
      return this.issues.length === 0;
    }
    flatten(mapper = (issue) => issue.message) {
      const fieldErrors = {};
      const formErrors = [];
      for (const sub of this.issues) {
        if (sub.path.length > 0) {
          const firstEl = sub.path[0];
          fieldErrors[firstEl] = fieldErrors[firstEl] || [];
          fieldErrors[firstEl].push(mapper(sub));
        } else {
          formErrors.push(mapper(sub));
        }
      }
      return { formErrors, fieldErrors };
    }
    get formErrors() {
      return this.flatten();
    }
  };
  ZodError.create = (issues) => {
    const error = new ZodError(issues);
    return error;
  };

  // node_modules/zod/v3/locales/en.js
  var errorMap = (issue, _ctx) => {
    let message;
    switch (issue.code) {
      case ZodIssueCode.invalid_type:
        if (issue.received === ZodParsedType.undefined) {
          message = "Required";
        } else {
          message = `Expected ${issue.expected}, received ${issue.received}`;
        }
        break;
      case ZodIssueCode.invalid_literal:
        message = `Invalid literal value, expected ${JSON.stringify(issue.expected, util.jsonStringifyReplacer)}`;
        break;
      case ZodIssueCode.unrecognized_keys:
        message = `Unrecognized key(s) in object: ${util.joinValues(issue.keys, ", ")}`;
        break;
      case ZodIssueCode.invalid_union:
        message = `Invalid input`;
        break;
      case ZodIssueCode.invalid_union_discriminator:
        message = `Invalid discriminator value. Expected ${util.joinValues(issue.options)}`;
        break;
      case ZodIssueCode.invalid_enum_value:
        message = `Invalid enum value. Expected ${util.joinValues(issue.options)}, received '${issue.received}'`;
        break;
      case ZodIssueCode.invalid_arguments:
        message = `Invalid function arguments`;
        break;
      case ZodIssueCode.invalid_return_type:
        message = `Invalid function return type`;
        break;
      case ZodIssueCode.invalid_date:
        message = `Invalid date`;
        break;
      case ZodIssueCode.invalid_string:
        if (typeof issue.validation === "object") {
          if ("includes" in issue.validation) {
            message = `Invalid input: must include "${issue.validation.includes}"`;
            if (typeof issue.validation.position === "number") {
              message = `${message} at one or more positions greater than or equal to ${issue.validation.position}`;
            }
          } else if ("startsWith" in issue.validation) {
            message = `Invalid input: must start with "${issue.validation.startsWith}"`;
          } else if ("endsWith" in issue.validation) {
            message = `Invalid input: must end with "${issue.validation.endsWith}"`;
          } else {
            util.assertNever(issue.validation);
          }
        } else if (issue.validation !== "regex") {
          message = `Invalid ${issue.validation}`;
        } else {
          message = "Invalid";
        }
        break;
      case ZodIssueCode.too_small:
        if (issue.type === "array")
          message = `Array must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `more than`} ${issue.minimum} element(s)`;
        else if (issue.type === "string")
          message = `String must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `over`} ${issue.minimum} character(s)`;
        else if (issue.type === "number")
          message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
        else if (issue.type === "bigint")
          message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
        else if (issue.type === "date")
          message = `Date must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${new Date(Number(issue.minimum))}`;
        else
          message = "Invalid input";
        break;
      case ZodIssueCode.too_big:
        if (issue.type === "array")
          message = `Array must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `less than`} ${issue.maximum} element(s)`;
        else if (issue.type === "string")
          message = `String must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `under`} ${issue.maximum} character(s)`;
        else if (issue.type === "number")
          message = `Number must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
        else if (issue.type === "bigint")
          message = `BigInt must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
        else if (issue.type === "date")
          message = `Date must be ${issue.exact ? `exactly` : issue.inclusive ? `smaller than or equal to` : `smaller than`} ${new Date(Number(issue.maximum))}`;
        else
          message = "Invalid input";
        break;
      case ZodIssueCode.custom:
        message = `Invalid input`;
        break;
      case ZodIssueCode.invalid_intersection_types:
        message = `Intersection results could not be merged`;
        break;
      case ZodIssueCode.not_multiple_of:
        message = `Number must be a multiple of ${issue.multipleOf}`;
        break;
      case ZodIssueCode.not_finite:
        message = "Number must be finite";
        break;
      default:
        message = _ctx.defaultError;
        util.assertNever(issue);
    }
    return { message };
  };
  var en_default = errorMap;

  // node_modules/zod/v3/errors.js
  var overrideErrorMap = en_default;
  function setErrorMap(map) {
    overrideErrorMap = map;
  }
  function getErrorMap() {
    return overrideErrorMap;
  }

  // node_modules/zod/v3/helpers/parseUtil.js
  var makeIssue = (params) => {
    const { data, path, errorMaps, issueData } = params;
    const fullPath = [...path, ...issueData.path || []];
    const fullIssue = {
      ...issueData,
      path: fullPath
    };
    if (issueData.message !== void 0) {
      return {
        ...issueData,
        path: fullPath,
        message: issueData.message
      };
    }
    let errorMessage = "";
    const maps = errorMaps.filter((m) => !!m).slice().reverse();
    for (const map of maps) {
      errorMessage = map(fullIssue, { data, defaultError: errorMessage }).message;
    }
    return {
      ...issueData,
      path: fullPath,
      message: errorMessage
    };
  };
  var EMPTY_PATH = [];
  function addIssueToContext(ctx, issueData) {
    const overrideMap = getErrorMap();
    const issue = makeIssue({
      issueData,
      data: ctx.data,
      path: ctx.path,
      errorMaps: [
        ctx.common.contextualErrorMap,
        // contextual error map is first priority
        ctx.schemaErrorMap,
        // then schema-bound map if available
        overrideMap,
        // then global override map
        overrideMap === en_default ? void 0 : en_default
        // then global default map
      ].filter((x) => !!x)
    });
    ctx.common.issues.push(issue);
  }
  var ParseStatus = class _ParseStatus {
    constructor() {
      this.value = "valid";
    }
    dirty() {
      if (this.value === "valid")
        this.value = "dirty";
    }
    abort() {
      if (this.value !== "aborted")
        this.value = "aborted";
    }
    static mergeArray(status, results) {
      const arrayValue = [];
      for (const s of results) {
        if (s.status === "aborted")
          return INVALID;
        if (s.status === "dirty")
          status.dirty();
        arrayValue.push(s.value);
      }
      return { status: status.value, value: arrayValue };
    }
    static async mergeObjectAsync(status, pairs) {
      const syncPairs = [];
      for (const pair of pairs) {
        const key = await pair.key;
        const value = await pair.value;
        syncPairs.push({
          key,
          value
        });
      }
      return _ParseStatus.mergeObjectSync(status, syncPairs);
    }
    static mergeObjectSync(status, pairs) {
      const finalObject = {};
      for (const pair of pairs) {
        const { key, value } = pair;
        if (key.status === "aborted")
          return INVALID;
        if (value.status === "aborted")
          return INVALID;
        if (key.status === "dirty")
          status.dirty();
        if (value.status === "dirty")
          status.dirty();
        if (key.value !== "__proto__" && (typeof value.value !== "undefined" || pair.alwaysSet)) {
          finalObject[key.value] = value.value;
        }
      }
      return { status: status.value, value: finalObject };
    }
  };
  var INVALID = Object.freeze({
    status: "aborted"
  });
  var DIRTY = (value) => ({ status: "dirty", value });
  var OK = (value) => ({ status: "valid", value });
  var isAborted = (x) => x.status === "aborted";
  var isDirty = (x) => x.status === "dirty";
  var isValid = (x) => x.status === "valid";
  var isAsync = (x) => typeof Promise !== "undefined" && x instanceof Promise;

  // node_modules/zod/v3/helpers/errorUtil.js
  var errorUtil;
  (function(errorUtil2) {
    errorUtil2.errToObj = (message) => typeof message === "string" ? { message } : message || {};
    errorUtil2.toString = (message) => typeof message === "string" ? message : message?.message;
  })(errorUtil || (errorUtil = {}));

  // node_modules/zod/v3/types.js
  var ParseInputLazyPath = class {
    constructor(parent, value, path, key) {
      this._cachedPath = [];
      this.parent = parent;
      this.data = value;
      this._path = path;
      this._key = key;
    }
    get path() {
      if (!this._cachedPath.length) {
        if (Array.isArray(this._key)) {
          this._cachedPath.push(...this._path, ...this._key);
        } else {
          this._cachedPath.push(...this._path, this._key);
        }
      }
      return this._cachedPath;
    }
  };
  var handleResult = (ctx, result) => {
    if (isValid(result)) {
      return { success: true, data: result.value };
    } else {
      if (!ctx.common.issues.length) {
        throw new Error("Validation failed but no issues detected.");
      }
      return {
        success: false,
        get error() {
          if (this._error)
            return this._error;
          const error = new ZodError(ctx.common.issues);
          this._error = error;
          return this._error;
        }
      };
    }
  };
  function processCreateParams(params) {
    if (!params)
      return {};
    const { errorMap: errorMap2, invalid_type_error, required_error, description } = params;
    if (errorMap2 && (invalid_type_error || required_error)) {
      throw new Error(`Can't use "invalid_type_error" or "required_error" in conjunction with custom error map.`);
    }
    if (errorMap2)
      return { errorMap: errorMap2, description };
    const customMap = (iss, ctx) => {
      const { message } = params;
      if (iss.code === "invalid_enum_value") {
        return { message: message ?? ctx.defaultError };
      }
      if (typeof ctx.data === "undefined") {
        return { message: message ?? required_error ?? ctx.defaultError };
      }
      if (iss.code !== "invalid_type")
        return { message: ctx.defaultError };
      return { message: message ?? invalid_type_error ?? ctx.defaultError };
    };
    return { errorMap: customMap, description };
  }
  var ZodType = class {
    get description() {
      return this._def.description;
    }
    _getType(input) {
      return getParsedType(input.data);
    }
    _getOrReturnCtx(input, ctx) {
      return ctx || {
        common: input.parent.common,
        data: input.data,
        parsedType: getParsedType(input.data),
        schemaErrorMap: this._def.errorMap,
        path: input.path,
        parent: input.parent
      };
    }
    _processInputParams(input) {
      return {
        status: new ParseStatus(),
        ctx: {
          common: input.parent.common,
          data: input.data,
          parsedType: getParsedType(input.data),
          schemaErrorMap: this._def.errorMap,
          path: input.path,
          parent: input.parent
        }
      };
    }
    _parseSync(input) {
      const result = this._parse(input);
      if (isAsync(result)) {
        throw new Error("Synchronous parse encountered promise.");
      }
      return result;
    }
    _parseAsync(input) {
      const result = this._parse(input);
      return Promise.resolve(result);
    }
    parse(data, params) {
      const result = this.safeParse(data, params);
      if (result.success)
        return result.data;
      throw result.error;
    }
    safeParse(data, params) {
      const ctx = {
        common: {
          issues: [],
          async: params?.async ?? false,
          contextualErrorMap: params?.errorMap
        },
        path: params?.path || [],
        schemaErrorMap: this._def.errorMap,
        parent: null,
        data,
        parsedType: getParsedType(data)
      };
      const result = this._parseSync({ data, path: ctx.path, parent: ctx });
      return handleResult(ctx, result);
    }
    "~validate"(data) {
      const ctx = {
        common: {
          issues: [],
          async: !!this["~standard"].async
        },
        path: [],
        schemaErrorMap: this._def.errorMap,
        parent: null,
        data,
        parsedType: getParsedType(data)
      };
      if (!this["~standard"].async) {
        try {
          const result = this._parseSync({ data, path: [], parent: ctx });
          return isValid(result) ? {
            value: result.value
          } : {
            issues: ctx.common.issues
          };
        } catch (err) {
          if (err?.message?.toLowerCase()?.includes("encountered")) {
            this["~standard"].async = true;
          }
          ctx.common = {
            issues: [],
            async: true
          };
        }
      }
      return this._parseAsync({ data, path: [], parent: ctx }).then((result) => isValid(result) ? {
        value: result.value
      } : {
        issues: ctx.common.issues
      });
    }
    async parseAsync(data, params) {
      const result = await this.safeParseAsync(data, params);
      if (result.success)
        return result.data;
      throw result.error;
    }
    async safeParseAsync(data, params) {
      const ctx = {
        common: {
          issues: [],
          contextualErrorMap: params?.errorMap,
          async: true
        },
        path: params?.path || [],
        schemaErrorMap: this._def.errorMap,
        parent: null,
        data,
        parsedType: getParsedType(data)
      };
      const maybeAsyncResult = this._parse({ data, path: ctx.path, parent: ctx });
      const result = await (isAsync(maybeAsyncResult) ? maybeAsyncResult : Promise.resolve(maybeAsyncResult));
      return handleResult(ctx, result);
    }
    refine(check, message) {
      const getIssueProperties = (val) => {
        if (typeof message === "string" || typeof message === "undefined") {
          return { message };
        } else if (typeof message === "function") {
          return message(val);
        } else {
          return message;
        }
      };
      return this._refinement((val, ctx) => {
        const result = check(val);
        const setError = () => ctx.addIssue({
          code: ZodIssueCode.custom,
          ...getIssueProperties(val)
        });
        if (typeof Promise !== "undefined" && result instanceof Promise) {
          return result.then((data) => {
            if (!data) {
              setError();
              return false;
            } else {
              return true;
            }
          });
        }
        if (!result) {
          setError();
          return false;
        } else {
          return true;
        }
      });
    }
    refinement(check, refinementData) {
      return this._refinement((val, ctx) => {
        if (!check(val)) {
          ctx.addIssue(typeof refinementData === "function" ? refinementData(val, ctx) : refinementData);
          return false;
        } else {
          return true;
        }
      });
    }
    _refinement(refinement) {
      return new ZodEffects({
        schema: this,
        typeName: ZodFirstPartyTypeKind.ZodEffects,
        effect: { type: "refinement", refinement }
      });
    }
    superRefine(refinement) {
      return this._refinement(refinement);
    }
    constructor(def) {
      this.spa = this.safeParseAsync;
      this._def = def;
      this.parse = this.parse.bind(this);
      this.safeParse = this.safeParse.bind(this);
      this.parseAsync = this.parseAsync.bind(this);
      this.safeParseAsync = this.safeParseAsync.bind(this);
      this.spa = this.spa.bind(this);
      this.refine = this.refine.bind(this);
      this.refinement = this.refinement.bind(this);
      this.superRefine = this.superRefine.bind(this);
      this.optional = this.optional.bind(this);
      this.nullable = this.nullable.bind(this);
      this.nullish = this.nullish.bind(this);
      this.array = this.array.bind(this);
      this.promise = this.promise.bind(this);
      this.or = this.or.bind(this);
      this.and = this.and.bind(this);
      this.transform = this.transform.bind(this);
      this.brand = this.brand.bind(this);
      this.default = this.default.bind(this);
      this.catch = this.catch.bind(this);
      this.describe = this.describe.bind(this);
      this.pipe = this.pipe.bind(this);
      this.readonly = this.readonly.bind(this);
      this.isNullable = this.isNullable.bind(this);
      this.isOptional = this.isOptional.bind(this);
      this["~standard"] = {
        version: 1,
        vendor: "zod",
        validate: (data) => this["~validate"](data)
      };
    }
    optional() {
      return ZodOptional.create(this, this._def);
    }
    nullable() {
      return ZodNullable.create(this, this._def);
    }
    nullish() {
      return this.nullable().optional();
    }
    array() {
      return ZodArray.create(this);
    }
    promise() {
      return ZodPromise.create(this, this._def);
    }
    or(option) {
      return ZodUnion.create([this, option], this._def);
    }
    and(incoming) {
      return ZodIntersection.create(this, incoming, this._def);
    }
    transform(transform) {
      return new ZodEffects({
        ...processCreateParams(this._def),
        schema: this,
        typeName: ZodFirstPartyTypeKind.ZodEffects,
        effect: { type: "transform", transform }
      });
    }
    default(def) {
      const defaultValueFunc = typeof def === "function" ? def : () => def;
      return new ZodDefault({
        ...processCreateParams(this._def),
        innerType: this,
        defaultValue: defaultValueFunc,
        typeName: ZodFirstPartyTypeKind.ZodDefault
      });
    }
    brand() {
      return new ZodBranded({
        typeName: ZodFirstPartyTypeKind.ZodBranded,
        type: this,
        ...processCreateParams(this._def)
      });
    }
    catch(def) {
      const catchValueFunc = typeof def === "function" ? def : () => def;
      return new ZodCatch({
        ...processCreateParams(this._def),
        innerType: this,
        catchValue: catchValueFunc,
        typeName: ZodFirstPartyTypeKind.ZodCatch
      });
    }
    describe(description) {
      const This = this.constructor;
      return new This({
        ...this._def,
        description
      });
    }
    pipe(target) {
      return ZodPipeline.create(this, target);
    }
    readonly() {
      return ZodReadonly.create(this);
    }
    isOptional() {
      return this.safeParse(void 0).success;
    }
    isNullable() {
      return this.safeParse(null).success;
    }
  };
  var cuidRegex = /^c[^\s-]{8,}$/i;
  var cuid2Regex = /^[0-9a-z]+$/;
  var ulidRegex = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
  var uuidRegex = /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/i;
  var nanoidRegex = /^[a-z0-9_-]{21}$/i;
  var jwtRegex = /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/;
  var durationRegex = /^[-+]?P(?!$)(?:(?:[-+]?\d+Y)|(?:[-+]?\d+[.,]\d+Y$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:(?:[-+]?\d+W)|(?:[-+]?\d+[.,]\d+W$))?(?:(?:[-+]?\d+D)|(?:[-+]?\d+[.,]\d+D$))?(?:T(?=[\d+-])(?:(?:[-+]?\d+H)|(?:[-+]?\d+[.,]\d+H$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:[-+]?\d+(?:[.,]\d+)?S)?)??$/;
  var emailRegex = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i;
  var _emojiRegex = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
  var emojiRegex;
  var ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
  var ipv4CidrRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/(3[0-2]|[12]?[0-9])$/;
  var ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
  var ipv6CidrRegex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
  var base64Regex = /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/;
  var base64urlRegex = /^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$/;
  var dateRegexSource = `((\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-((0[13578]|1[02])-(0[1-9]|[12]\\d|3[01])|(0[469]|11)-(0[1-9]|[12]\\d|30)|(02)-(0[1-9]|1\\d|2[0-8])))`;
  var dateRegex = new RegExp(`^${dateRegexSource}$`);
  function timeRegexSource(args) {
    let secondsRegexSource = `[0-5]\\d`;
    if (args.precision) {
      secondsRegexSource = `${secondsRegexSource}\\.\\d{${args.precision}}`;
    } else if (args.precision == null) {
      secondsRegexSource = `${secondsRegexSource}(\\.\\d+)?`;
    }
    const secondsQuantifier = args.precision ? "+" : "?";
    return `([01]\\d|2[0-3]):[0-5]\\d(:${secondsRegexSource})${secondsQuantifier}`;
  }
  function timeRegex(args) {
    return new RegExp(`^${timeRegexSource(args)}$`);
  }
  function datetimeRegex(args) {
    let regex = `${dateRegexSource}T${timeRegexSource(args)}`;
    const opts = [];
    opts.push(args.local ? `Z?` : `Z`);
    if (args.offset)
      opts.push(`([+-]\\d{2}:?\\d{2})`);
    regex = `${regex}(${opts.join("|")})`;
    return new RegExp(`^${regex}$`);
  }
  function isValidIP(ip, version) {
    if ((version === "v4" || !version) && ipv4Regex.test(ip)) {
      return true;
    }
    if ((version === "v6" || !version) && ipv6Regex.test(ip)) {
      return true;
    }
    return false;
  }
  function isValidJWT(jwt, alg) {
    if (!jwtRegex.test(jwt))
      return false;
    try {
      const [header] = jwt.split(".");
      if (!header)
        return false;
      const base64 = header.replace(/-/g, "+").replace(/_/g, "/").padEnd(header.length + (4 - header.length % 4) % 4, "=");
      const decoded = JSON.parse(atob(base64));
      if (typeof decoded !== "object" || decoded === null)
        return false;
      if ("typ" in decoded && decoded?.typ !== "JWT")
        return false;
      if (!decoded.alg)
        return false;
      if (alg && decoded.alg !== alg)
        return false;
      return true;
    } catch {
      return false;
    }
  }
  function isValidCidr(ip, version) {
    if ((version === "v4" || !version) && ipv4CidrRegex.test(ip)) {
      return true;
    }
    if ((version === "v6" || !version) && ipv6CidrRegex.test(ip)) {
      return true;
    }
    return false;
  }
  var ZodString = class _ZodString extends ZodType {
    _parse(input) {
      if (this._def.coerce) {
        input.data = String(input.data);
      }
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.string) {
        const ctx2 = this._getOrReturnCtx(input);
        addIssueToContext(ctx2, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.string,
          received: ctx2.parsedType
        });
        return INVALID;
      }
      const status = new ParseStatus();
      let ctx = void 0;
      for (const check of this._def.checks) {
        if (check.kind === "min") {
          if (input.data.length < check.value) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              minimum: check.value,
              type: "string",
              inclusive: true,
              exact: false,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "max") {
          if (input.data.length > check.value) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              maximum: check.value,
              type: "string",
              inclusive: true,
              exact: false,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "length") {
          const tooBig = input.data.length > check.value;
          const tooSmall = input.data.length < check.value;
          if (tooBig || tooSmall) {
            ctx = this._getOrReturnCtx(input, ctx);
            if (tooBig) {
              addIssueToContext(ctx, {
                code: ZodIssueCode.too_big,
                maximum: check.value,
                type: "string",
                inclusive: true,
                exact: true,
                message: check.message
              });
            } else if (tooSmall) {
              addIssueToContext(ctx, {
                code: ZodIssueCode.too_small,
                minimum: check.value,
                type: "string",
                inclusive: true,
                exact: true,
                message: check.message
              });
            }
            status.dirty();
          }
        } else if (check.kind === "email") {
          if (!emailRegex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "email",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "emoji") {
          if (!emojiRegex) {
            emojiRegex = new RegExp(_emojiRegex, "u");
          }
          if (!emojiRegex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "emoji",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "uuid") {
          if (!uuidRegex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "uuid",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "nanoid") {
          if (!nanoidRegex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "nanoid",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "cuid") {
          if (!cuidRegex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "cuid",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "cuid2") {
          if (!cuid2Regex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "cuid2",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "ulid") {
          if (!ulidRegex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "ulid",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "url") {
          try {
            new URL(input.data);
          } catch {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "url",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "regex") {
          check.regex.lastIndex = 0;
          const testResult = check.regex.test(input.data);
          if (!testResult) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "regex",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "trim") {
          input.data = input.data.trim();
        } else if (check.kind === "includes") {
          if (!input.data.includes(check.value, check.position)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.invalid_string,
              validation: { includes: check.value, position: check.position },
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "toLowerCase") {
          input.data = input.data.toLowerCase();
        } else if (check.kind === "toUpperCase") {
          input.data = input.data.toUpperCase();
        } else if (check.kind === "startsWith") {
          if (!input.data.startsWith(check.value)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.invalid_string,
              validation: { startsWith: check.value },
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "endsWith") {
          if (!input.data.endsWith(check.value)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.invalid_string,
              validation: { endsWith: check.value },
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "datetime") {
          const regex = datetimeRegex(check);
          if (!regex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.invalid_string,
              validation: "datetime",
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "date") {
          const regex = dateRegex;
          if (!regex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.invalid_string,
              validation: "date",
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "time") {
          const regex = timeRegex(check);
          if (!regex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.invalid_string,
              validation: "time",
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "duration") {
          if (!durationRegex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "duration",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "ip") {
          if (!isValidIP(input.data, check.version)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "ip",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "jwt") {
          if (!isValidJWT(input.data, check.alg)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "jwt",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "cidr") {
          if (!isValidCidr(input.data, check.version)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "cidr",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "base64") {
          if (!base64Regex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "base64",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "base64url") {
          if (!base64urlRegex.test(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              validation: "base64url",
              code: ZodIssueCode.invalid_string,
              message: check.message
            });
            status.dirty();
          }
        } else {
          util.assertNever(check);
        }
      }
      return { status: status.value, value: input.data };
    }
    _regex(regex, validation, message) {
      return this.refinement((data) => regex.test(data), {
        validation,
        code: ZodIssueCode.invalid_string,
        ...errorUtil.errToObj(message)
      });
    }
    _addCheck(check) {
      return new _ZodString({
        ...this._def,
        checks: [...this._def.checks, check]
      });
    }
    email(message) {
      return this._addCheck({ kind: "email", ...errorUtil.errToObj(message) });
    }
    url(message) {
      return this._addCheck({ kind: "url", ...errorUtil.errToObj(message) });
    }
    emoji(message) {
      return this._addCheck({ kind: "emoji", ...errorUtil.errToObj(message) });
    }
    uuid(message) {
      return this._addCheck({ kind: "uuid", ...errorUtil.errToObj(message) });
    }
    nanoid(message) {
      return this._addCheck({ kind: "nanoid", ...errorUtil.errToObj(message) });
    }
    cuid(message) {
      return this._addCheck({ kind: "cuid", ...errorUtil.errToObj(message) });
    }
    cuid2(message) {
      return this._addCheck({ kind: "cuid2", ...errorUtil.errToObj(message) });
    }
    ulid(message) {
      return this._addCheck({ kind: "ulid", ...errorUtil.errToObj(message) });
    }
    base64(message) {
      return this._addCheck({ kind: "base64", ...errorUtil.errToObj(message) });
    }
    base64url(message) {
      return this._addCheck({
        kind: "base64url",
        ...errorUtil.errToObj(message)
      });
    }
    jwt(options) {
      return this._addCheck({ kind: "jwt", ...errorUtil.errToObj(options) });
    }
    ip(options) {
      return this._addCheck({ kind: "ip", ...errorUtil.errToObj(options) });
    }
    cidr(options) {
      return this._addCheck({ kind: "cidr", ...errorUtil.errToObj(options) });
    }
    datetime(options) {
      if (typeof options === "string") {
        return this._addCheck({
          kind: "datetime",
          precision: null,
          offset: false,
          local: false,
          message: options
        });
      }
      return this._addCheck({
        kind: "datetime",
        precision: typeof options?.precision === "undefined" ? null : options?.precision,
        offset: options?.offset ?? false,
        local: options?.local ?? false,
        ...errorUtil.errToObj(options?.message)
      });
    }
    date(message) {
      return this._addCheck({ kind: "date", message });
    }
    time(options) {
      if (typeof options === "string") {
        return this._addCheck({
          kind: "time",
          precision: null,
          message: options
        });
      }
      return this._addCheck({
        kind: "time",
        precision: typeof options?.precision === "undefined" ? null : options?.precision,
        ...errorUtil.errToObj(options?.message)
      });
    }
    duration(message) {
      return this._addCheck({ kind: "duration", ...errorUtil.errToObj(message) });
    }
    regex(regex, message) {
      return this._addCheck({
        kind: "regex",
        regex,
        ...errorUtil.errToObj(message)
      });
    }
    includes(value, options) {
      return this._addCheck({
        kind: "includes",
        value,
        position: options?.position,
        ...errorUtil.errToObj(options?.message)
      });
    }
    startsWith(value, message) {
      return this._addCheck({
        kind: "startsWith",
        value,
        ...errorUtil.errToObj(message)
      });
    }
    endsWith(value, message) {
      return this._addCheck({
        kind: "endsWith",
        value,
        ...errorUtil.errToObj(message)
      });
    }
    min(minLength, message) {
      return this._addCheck({
        kind: "min",
        value: minLength,
        ...errorUtil.errToObj(message)
      });
    }
    max(maxLength, message) {
      return this._addCheck({
        kind: "max",
        value: maxLength,
        ...errorUtil.errToObj(message)
      });
    }
    length(len, message) {
      return this._addCheck({
        kind: "length",
        value: len,
        ...errorUtil.errToObj(message)
      });
    }
    /**
     * Equivalent to `.min(1)`
     */
    nonempty(message) {
      return this.min(1, errorUtil.errToObj(message));
    }
    trim() {
      return new _ZodString({
        ...this._def,
        checks: [...this._def.checks, { kind: "trim" }]
      });
    }
    toLowerCase() {
      return new _ZodString({
        ...this._def,
        checks: [...this._def.checks, { kind: "toLowerCase" }]
      });
    }
    toUpperCase() {
      return new _ZodString({
        ...this._def,
        checks: [...this._def.checks, { kind: "toUpperCase" }]
      });
    }
    get isDatetime() {
      return !!this._def.checks.find((ch) => ch.kind === "datetime");
    }
    get isDate() {
      return !!this._def.checks.find((ch) => ch.kind === "date");
    }
    get isTime() {
      return !!this._def.checks.find((ch) => ch.kind === "time");
    }
    get isDuration() {
      return !!this._def.checks.find((ch) => ch.kind === "duration");
    }
    get isEmail() {
      return !!this._def.checks.find((ch) => ch.kind === "email");
    }
    get isURL() {
      return !!this._def.checks.find((ch) => ch.kind === "url");
    }
    get isEmoji() {
      return !!this._def.checks.find((ch) => ch.kind === "emoji");
    }
    get isUUID() {
      return !!this._def.checks.find((ch) => ch.kind === "uuid");
    }
    get isNANOID() {
      return !!this._def.checks.find((ch) => ch.kind === "nanoid");
    }
    get isCUID() {
      return !!this._def.checks.find((ch) => ch.kind === "cuid");
    }
    get isCUID2() {
      return !!this._def.checks.find((ch) => ch.kind === "cuid2");
    }
    get isULID() {
      return !!this._def.checks.find((ch) => ch.kind === "ulid");
    }
    get isIP() {
      return !!this._def.checks.find((ch) => ch.kind === "ip");
    }
    get isCIDR() {
      return !!this._def.checks.find((ch) => ch.kind === "cidr");
    }
    get isBase64() {
      return !!this._def.checks.find((ch) => ch.kind === "base64");
    }
    get isBase64url() {
      return !!this._def.checks.find((ch) => ch.kind === "base64url");
    }
    get minLength() {
      let min = null;
      for (const ch of this._def.checks) {
        if (ch.kind === "min") {
          if (min === null || ch.value > min)
            min = ch.value;
        }
      }
      return min;
    }
    get maxLength() {
      let max = null;
      for (const ch of this._def.checks) {
        if (ch.kind === "max") {
          if (max === null || ch.value < max)
            max = ch.value;
        }
      }
      return max;
    }
  };
  ZodString.create = (params) => {
    return new ZodString({
      checks: [],
      typeName: ZodFirstPartyTypeKind.ZodString,
      coerce: params?.coerce ?? false,
      ...processCreateParams(params)
    });
  };
  function floatSafeRemainder(val, step) {
    const valDecCount = (val.toString().split(".")[1] || "").length;
    const stepDecCount = (step.toString().split(".")[1] || "").length;
    const decCount = valDecCount > stepDecCount ? valDecCount : stepDecCount;
    const valInt = Number.parseInt(val.toFixed(decCount).replace(".", ""));
    const stepInt = Number.parseInt(step.toFixed(decCount).replace(".", ""));
    return valInt % stepInt / 10 ** decCount;
  }
  var ZodNumber = class _ZodNumber extends ZodType {
    constructor() {
      super(...arguments);
      this.min = this.gte;
      this.max = this.lte;
      this.step = this.multipleOf;
    }
    _parse(input) {
      if (this._def.coerce) {
        input.data = Number(input.data);
      }
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.number) {
        const ctx2 = this._getOrReturnCtx(input);
        addIssueToContext(ctx2, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.number,
          received: ctx2.parsedType
        });
        return INVALID;
      }
      let ctx = void 0;
      const status = new ParseStatus();
      for (const check of this._def.checks) {
        if (check.kind === "int") {
          if (!util.isInteger(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.invalid_type,
              expected: "integer",
              received: "float",
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "min") {
          const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
          if (tooSmall) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              minimum: check.value,
              type: "number",
              inclusive: check.inclusive,
              exact: false,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "max") {
          const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
          if (tooBig) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              maximum: check.value,
              type: "number",
              inclusive: check.inclusive,
              exact: false,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "multipleOf") {
          if (floatSafeRemainder(input.data, check.value) !== 0) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.not_multiple_of,
              multipleOf: check.value,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "finite") {
          if (!Number.isFinite(input.data)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.not_finite,
              message: check.message
            });
            status.dirty();
          }
        } else {
          util.assertNever(check);
        }
      }
      return { status: status.value, value: input.data };
    }
    gte(value, message) {
      return this.setLimit("min", value, true, errorUtil.toString(message));
    }
    gt(value, message) {
      return this.setLimit("min", value, false, errorUtil.toString(message));
    }
    lte(value, message) {
      return this.setLimit("max", value, true, errorUtil.toString(message));
    }
    lt(value, message) {
      return this.setLimit("max", value, false, errorUtil.toString(message));
    }
    setLimit(kind, value, inclusive, message) {
      return new _ZodNumber({
        ...this._def,
        checks: [
          ...this._def.checks,
          {
            kind,
            value,
            inclusive,
            message: errorUtil.toString(message)
          }
        ]
      });
    }
    _addCheck(check) {
      return new _ZodNumber({
        ...this._def,
        checks: [...this._def.checks, check]
      });
    }
    int(message) {
      return this._addCheck({
        kind: "int",
        message: errorUtil.toString(message)
      });
    }
    positive(message) {
      return this._addCheck({
        kind: "min",
        value: 0,
        inclusive: false,
        message: errorUtil.toString(message)
      });
    }
    negative(message) {
      return this._addCheck({
        kind: "max",
        value: 0,
        inclusive: false,
        message: errorUtil.toString(message)
      });
    }
    nonpositive(message) {
      return this._addCheck({
        kind: "max",
        value: 0,
        inclusive: true,
        message: errorUtil.toString(message)
      });
    }
    nonnegative(message) {
      return this._addCheck({
        kind: "min",
        value: 0,
        inclusive: true,
        message: errorUtil.toString(message)
      });
    }
    multipleOf(value, message) {
      return this._addCheck({
        kind: "multipleOf",
        value,
        message: errorUtil.toString(message)
      });
    }
    finite(message) {
      return this._addCheck({
        kind: "finite",
        message: errorUtil.toString(message)
      });
    }
    safe(message) {
      return this._addCheck({
        kind: "min",
        inclusive: true,
        value: Number.MIN_SAFE_INTEGER,
        message: errorUtil.toString(message)
      })._addCheck({
        kind: "max",
        inclusive: true,
        value: Number.MAX_SAFE_INTEGER,
        message: errorUtil.toString(message)
      });
    }
    get minValue() {
      let min = null;
      for (const ch of this._def.checks) {
        if (ch.kind === "min") {
          if (min === null || ch.value > min)
            min = ch.value;
        }
      }
      return min;
    }
    get maxValue() {
      let max = null;
      for (const ch of this._def.checks) {
        if (ch.kind === "max") {
          if (max === null || ch.value < max)
            max = ch.value;
        }
      }
      return max;
    }
    get isInt() {
      return !!this._def.checks.find((ch) => ch.kind === "int" || ch.kind === "multipleOf" && util.isInteger(ch.value));
    }
    get isFinite() {
      let max = null;
      let min = null;
      for (const ch of this._def.checks) {
        if (ch.kind === "finite" || ch.kind === "int" || ch.kind === "multipleOf") {
          return true;
        } else if (ch.kind === "min") {
          if (min === null || ch.value > min)
            min = ch.value;
        } else if (ch.kind === "max") {
          if (max === null || ch.value < max)
            max = ch.value;
        }
      }
      return Number.isFinite(min) && Number.isFinite(max);
    }
  };
  ZodNumber.create = (params) => {
    return new ZodNumber({
      checks: [],
      typeName: ZodFirstPartyTypeKind.ZodNumber,
      coerce: params?.coerce || false,
      ...processCreateParams(params)
    });
  };
  var ZodBigInt = class _ZodBigInt extends ZodType {
    constructor() {
      super(...arguments);
      this.min = this.gte;
      this.max = this.lte;
    }
    _parse(input) {
      if (this._def.coerce) {
        try {
          input.data = BigInt(input.data);
        } catch {
          return this._getInvalidInput(input);
        }
      }
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.bigint) {
        return this._getInvalidInput(input);
      }
      let ctx = void 0;
      const status = new ParseStatus();
      for (const check of this._def.checks) {
        if (check.kind === "min") {
          const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
          if (tooSmall) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              type: "bigint",
              minimum: check.value,
              inclusive: check.inclusive,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "max") {
          const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
          if (tooBig) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              type: "bigint",
              maximum: check.value,
              inclusive: check.inclusive,
              message: check.message
            });
            status.dirty();
          }
        } else if (check.kind === "multipleOf") {
          if (input.data % check.value !== BigInt(0)) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.not_multiple_of,
              multipleOf: check.value,
              message: check.message
            });
            status.dirty();
          }
        } else {
          util.assertNever(check);
        }
      }
      return { status: status.value, value: input.data };
    }
    _getInvalidInput(input) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.bigint,
        received: ctx.parsedType
      });
      return INVALID;
    }
    gte(value, message) {
      return this.setLimit("min", value, true, errorUtil.toString(message));
    }
    gt(value, message) {
      return this.setLimit("min", value, false, errorUtil.toString(message));
    }
    lte(value, message) {
      return this.setLimit("max", value, true, errorUtil.toString(message));
    }
    lt(value, message) {
      return this.setLimit("max", value, false, errorUtil.toString(message));
    }
    setLimit(kind, value, inclusive, message) {
      return new _ZodBigInt({
        ...this._def,
        checks: [
          ...this._def.checks,
          {
            kind,
            value,
            inclusive,
            message: errorUtil.toString(message)
          }
        ]
      });
    }
    _addCheck(check) {
      return new _ZodBigInt({
        ...this._def,
        checks: [...this._def.checks, check]
      });
    }
    positive(message) {
      return this._addCheck({
        kind: "min",
        value: BigInt(0),
        inclusive: false,
        message: errorUtil.toString(message)
      });
    }
    negative(message) {
      return this._addCheck({
        kind: "max",
        value: BigInt(0),
        inclusive: false,
        message: errorUtil.toString(message)
      });
    }
    nonpositive(message) {
      return this._addCheck({
        kind: "max",
        value: BigInt(0),
        inclusive: true,
        message: errorUtil.toString(message)
      });
    }
    nonnegative(message) {
      return this._addCheck({
        kind: "min",
        value: BigInt(0),
        inclusive: true,
        message: errorUtil.toString(message)
      });
    }
    multipleOf(value, message) {
      return this._addCheck({
        kind: "multipleOf",
        value,
        message: errorUtil.toString(message)
      });
    }
    get minValue() {
      let min = null;
      for (const ch of this._def.checks) {
        if (ch.kind === "min") {
          if (min === null || ch.value > min)
            min = ch.value;
        }
      }
      return min;
    }
    get maxValue() {
      let max = null;
      for (const ch of this._def.checks) {
        if (ch.kind === "max") {
          if (max === null || ch.value < max)
            max = ch.value;
        }
      }
      return max;
    }
  };
  ZodBigInt.create = (params) => {
    return new ZodBigInt({
      checks: [],
      typeName: ZodFirstPartyTypeKind.ZodBigInt,
      coerce: params?.coerce ?? false,
      ...processCreateParams(params)
    });
  };
  var ZodBoolean = class extends ZodType {
    _parse(input) {
      if (this._def.coerce) {
        input.data = Boolean(input.data);
      }
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.boolean) {
        const ctx = this._getOrReturnCtx(input);
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.boolean,
          received: ctx.parsedType
        });
        return INVALID;
      }
      return OK(input.data);
    }
  };
  ZodBoolean.create = (params) => {
    return new ZodBoolean({
      typeName: ZodFirstPartyTypeKind.ZodBoolean,
      coerce: params?.coerce || false,
      ...processCreateParams(params)
    });
  };
  var ZodDate = class _ZodDate extends ZodType {
    _parse(input) {
      if (this._def.coerce) {
        input.data = new Date(input.data);
      }
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.date) {
        const ctx2 = this._getOrReturnCtx(input);
        addIssueToContext(ctx2, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.date,
          received: ctx2.parsedType
        });
        return INVALID;
      }
      if (Number.isNaN(input.data.getTime())) {
        const ctx2 = this._getOrReturnCtx(input);
        addIssueToContext(ctx2, {
          code: ZodIssueCode.invalid_date
        });
        return INVALID;
      }
      const status = new ParseStatus();
      let ctx = void 0;
      for (const check of this._def.checks) {
        if (check.kind === "min") {
          if (input.data.getTime() < check.value) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              message: check.message,
              inclusive: true,
              exact: false,
              minimum: check.value,
              type: "date"
            });
            status.dirty();
          }
        } else if (check.kind === "max") {
          if (input.data.getTime() > check.value) {
            ctx = this._getOrReturnCtx(input, ctx);
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              message: check.message,
              inclusive: true,
              exact: false,
              maximum: check.value,
              type: "date"
            });
            status.dirty();
          }
        } else {
          util.assertNever(check);
        }
      }
      return {
        status: status.value,
        value: new Date(input.data.getTime())
      };
    }
    _addCheck(check) {
      return new _ZodDate({
        ...this._def,
        checks: [...this._def.checks, check]
      });
    }
    min(minDate, message) {
      return this._addCheck({
        kind: "min",
        value: minDate.getTime(),
        message: errorUtil.toString(message)
      });
    }
    max(maxDate, message) {
      return this._addCheck({
        kind: "max",
        value: maxDate.getTime(),
        message: errorUtil.toString(message)
      });
    }
    get minDate() {
      let min = null;
      for (const ch of this._def.checks) {
        if (ch.kind === "min") {
          if (min === null || ch.value > min)
            min = ch.value;
        }
      }
      return min != null ? new Date(min) : null;
    }
    get maxDate() {
      let max = null;
      for (const ch of this._def.checks) {
        if (ch.kind === "max") {
          if (max === null || ch.value < max)
            max = ch.value;
        }
      }
      return max != null ? new Date(max) : null;
    }
  };
  ZodDate.create = (params) => {
    return new ZodDate({
      checks: [],
      coerce: params?.coerce || false,
      typeName: ZodFirstPartyTypeKind.ZodDate,
      ...processCreateParams(params)
    });
  };
  var ZodSymbol = class extends ZodType {
    _parse(input) {
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.symbol) {
        const ctx = this._getOrReturnCtx(input);
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.symbol,
          received: ctx.parsedType
        });
        return INVALID;
      }
      return OK(input.data);
    }
  };
  ZodSymbol.create = (params) => {
    return new ZodSymbol({
      typeName: ZodFirstPartyTypeKind.ZodSymbol,
      ...processCreateParams(params)
    });
  };
  var ZodUndefined = class extends ZodType {
    _parse(input) {
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.undefined) {
        const ctx = this._getOrReturnCtx(input);
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.undefined,
          received: ctx.parsedType
        });
        return INVALID;
      }
      return OK(input.data);
    }
  };
  ZodUndefined.create = (params) => {
    return new ZodUndefined({
      typeName: ZodFirstPartyTypeKind.ZodUndefined,
      ...processCreateParams(params)
    });
  };
  var ZodNull = class extends ZodType {
    _parse(input) {
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.null) {
        const ctx = this._getOrReturnCtx(input);
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.null,
          received: ctx.parsedType
        });
        return INVALID;
      }
      return OK(input.data);
    }
  };
  ZodNull.create = (params) => {
    return new ZodNull({
      typeName: ZodFirstPartyTypeKind.ZodNull,
      ...processCreateParams(params)
    });
  };
  var ZodAny = class extends ZodType {
    constructor() {
      super(...arguments);
      this._any = true;
    }
    _parse(input) {
      return OK(input.data);
    }
  };
  ZodAny.create = (params) => {
    return new ZodAny({
      typeName: ZodFirstPartyTypeKind.ZodAny,
      ...processCreateParams(params)
    });
  };
  var ZodUnknown = class extends ZodType {
    constructor() {
      super(...arguments);
      this._unknown = true;
    }
    _parse(input) {
      return OK(input.data);
    }
  };
  ZodUnknown.create = (params) => {
    return new ZodUnknown({
      typeName: ZodFirstPartyTypeKind.ZodUnknown,
      ...processCreateParams(params)
    });
  };
  var ZodNever = class extends ZodType {
    _parse(input) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.never,
        received: ctx.parsedType
      });
      return INVALID;
    }
  };
  ZodNever.create = (params) => {
    return new ZodNever({
      typeName: ZodFirstPartyTypeKind.ZodNever,
      ...processCreateParams(params)
    });
  };
  var ZodVoid = class extends ZodType {
    _parse(input) {
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.undefined) {
        const ctx = this._getOrReturnCtx(input);
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.void,
          received: ctx.parsedType
        });
        return INVALID;
      }
      return OK(input.data);
    }
  };
  ZodVoid.create = (params) => {
    return new ZodVoid({
      typeName: ZodFirstPartyTypeKind.ZodVoid,
      ...processCreateParams(params)
    });
  };
  var ZodArray = class _ZodArray extends ZodType {
    _parse(input) {
      const { ctx, status } = this._processInputParams(input);
      const def = this._def;
      if (ctx.parsedType !== ZodParsedType.array) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.array,
          received: ctx.parsedType
        });
        return INVALID;
      }
      if (def.exactLength !== null) {
        const tooBig = ctx.data.length > def.exactLength.value;
        const tooSmall = ctx.data.length < def.exactLength.value;
        if (tooBig || tooSmall) {
          addIssueToContext(ctx, {
            code: tooBig ? ZodIssueCode.too_big : ZodIssueCode.too_small,
            minimum: tooSmall ? def.exactLength.value : void 0,
            maximum: tooBig ? def.exactLength.value : void 0,
            type: "array",
            inclusive: true,
            exact: true,
            message: def.exactLength.message
          });
          status.dirty();
        }
      }
      if (def.minLength !== null) {
        if (ctx.data.length < def.minLength.value) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: def.minLength.value,
            type: "array",
            inclusive: true,
            exact: false,
            message: def.minLength.message
          });
          status.dirty();
        }
      }
      if (def.maxLength !== null) {
        if (ctx.data.length > def.maxLength.value) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: def.maxLength.value,
            type: "array",
            inclusive: true,
            exact: false,
            message: def.maxLength.message
          });
          status.dirty();
        }
      }
      if (ctx.common.async) {
        return Promise.all([...ctx.data].map((item, i) => {
          return def.type._parseAsync(new ParseInputLazyPath(ctx, item, ctx.path, i));
        })).then((result2) => {
          return ParseStatus.mergeArray(status, result2);
        });
      }
      const result = [...ctx.data].map((item, i) => {
        return def.type._parseSync(new ParseInputLazyPath(ctx, item, ctx.path, i));
      });
      return ParseStatus.mergeArray(status, result);
    }
    get element() {
      return this._def.type;
    }
    min(minLength, message) {
      return new _ZodArray({
        ...this._def,
        minLength: { value: minLength, message: errorUtil.toString(message) }
      });
    }
    max(maxLength, message) {
      return new _ZodArray({
        ...this._def,
        maxLength: { value: maxLength, message: errorUtil.toString(message) }
      });
    }
    length(len, message) {
      return new _ZodArray({
        ...this._def,
        exactLength: { value: len, message: errorUtil.toString(message) }
      });
    }
    nonempty(message) {
      return this.min(1, message);
    }
  };
  ZodArray.create = (schema, params) => {
    return new ZodArray({
      type: schema,
      minLength: null,
      maxLength: null,
      exactLength: null,
      typeName: ZodFirstPartyTypeKind.ZodArray,
      ...processCreateParams(params)
    });
  };
  function deepPartialify(schema) {
    if (schema instanceof ZodObject) {
      const newShape = {};
      for (const key in schema.shape) {
        const fieldSchema = schema.shape[key];
        newShape[key] = ZodOptional.create(deepPartialify(fieldSchema));
      }
      return new ZodObject({
        ...schema._def,
        shape: () => newShape
      });
    } else if (schema instanceof ZodArray) {
      return new ZodArray({
        ...schema._def,
        type: deepPartialify(schema.element)
      });
    } else if (schema instanceof ZodOptional) {
      return ZodOptional.create(deepPartialify(schema.unwrap()));
    } else if (schema instanceof ZodNullable) {
      return ZodNullable.create(deepPartialify(schema.unwrap()));
    } else if (schema instanceof ZodTuple) {
      return ZodTuple.create(schema.items.map((item) => deepPartialify(item)));
    } else {
      return schema;
    }
  }
  var ZodObject = class _ZodObject extends ZodType {
    constructor() {
      super(...arguments);
      this._cached = null;
      this.nonstrict = this.passthrough;
      this.augment = this.extend;
    }
    _getCached() {
      if (this._cached !== null)
        return this._cached;
      const shape = this._def.shape();
      const keys = util.objectKeys(shape);
      this._cached = { shape, keys };
      return this._cached;
    }
    _parse(input) {
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.object) {
        const ctx2 = this._getOrReturnCtx(input);
        addIssueToContext(ctx2, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.object,
          received: ctx2.parsedType
        });
        return INVALID;
      }
      const { status, ctx } = this._processInputParams(input);
      const { shape, keys: shapeKeys } = this._getCached();
      const extraKeys = [];
      if (!(this._def.catchall instanceof ZodNever && this._def.unknownKeys === "strip")) {
        for (const key in ctx.data) {
          if (!shapeKeys.includes(key)) {
            extraKeys.push(key);
          }
        }
      }
      const pairs = [];
      for (const key of shapeKeys) {
        const keyValidator = shape[key];
        const value = ctx.data[key];
        pairs.push({
          key: { status: "valid", value: key },
          value: keyValidator._parse(new ParseInputLazyPath(ctx, value, ctx.path, key)),
          alwaysSet: key in ctx.data
        });
      }
      if (this._def.catchall instanceof ZodNever) {
        const unknownKeys = this._def.unknownKeys;
        if (unknownKeys === "passthrough") {
          for (const key of extraKeys) {
            pairs.push({
              key: { status: "valid", value: key },
              value: { status: "valid", value: ctx.data[key] }
            });
          }
        } else if (unknownKeys === "strict") {
          if (extraKeys.length > 0) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.unrecognized_keys,
              keys: extraKeys
            });
            status.dirty();
          }
        } else if (unknownKeys === "strip") {
        } else {
          throw new Error(`Internal ZodObject error: invalid unknownKeys value.`);
        }
      } else {
        const catchall = this._def.catchall;
        for (const key of extraKeys) {
          const value = ctx.data[key];
          pairs.push({
            key: { status: "valid", value: key },
            value: catchall._parse(
              new ParseInputLazyPath(ctx, value, ctx.path, key)
              //, ctx.child(key), value, getParsedType(value)
            ),
            alwaysSet: key in ctx.data
          });
        }
      }
      if (ctx.common.async) {
        return Promise.resolve().then(async () => {
          const syncPairs = [];
          for (const pair of pairs) {
            const key = await pair.key;
            const value = await pair.value;
            syncPairs.push({
              key,
              value,
              alwaysSet: pair.alwaysSet
            });
          }
          return syncPairs;
        }).then((syncPairs) => {
          return ParseStatus.mergeObjectSync(status, syncPairs);
        });
      } else {
        return ParseStatus.mergeObjectSync(status, pairs);
      }
    }
    get shape() {
      return this._def.shape();
    }
    strict(message) {
      errorUtil.errToObj;
      return new _ZodObject({
        ...this._def,
        unknownKeys: "strict",
        ...message !== void 0 ? {
          errorMap: (issue, ctx) => {
            const defaultError = this._def.errorMap?.(issue, ctx).message ?? ctx.defaultError;
            if (issue.code === "unrecognized_keys")
              return {
                message: errorUtil.errToObj(message).message ?? defaultError
              };
            return {
              message: defaultError
            };
          }
        } : {}
      });
    }
    strip() {
      return new _ZodObject({
        ...this._def,
        unknownKeys: "strip"
      });
    }
    passthrough() {
      return new _ZodObject({
        ...this._def,
        unknownKeys: "passthrough"
      });
    }
    // const AugmentFactory =
    //   <Def extends ZodObjectDef>(def: Def) =>
    //   <Augmentation extends ZodRawShape>(
    //     augmentation: Augmentation
    //   ): ZodObject<
    //     extendShape<ReturnType<Def["shape"]>, Augmentation>,
    //     Def["unknownKeys"],
    //     Def["catchall"]
    //   > => {
    //     return new ZodObject({
    //       ...def,
    //       shape: () => ({
    //         ...def.shape(),
    //         ...augmentation,
    //       }),
    //     }) as any;
    //   };
    extend(augmentation) {
      return new _ZodObject({
        ...this._def,
        shape: () => ({
          ...this._def.shape(),
          ...augmentation
        })
      });
    }
    /**
     * Prior to zod@1.0.12 there was a bug in the
     * inferred type of merged objects. Please
     * upgrade if you are experiencing issues.
     */
    merge(merging) {
      const merged = new _ZodObject({
        unknownKeys: merging._def.unknownKeys,
        catchall: merging._def.catchall,
        shape: () => ({
          ...this._def.shape(),
          ...merging._def.shape()
        }),
        typeName: ZodFirstPartyTypeKind.ZodObject
      });
      return merged;
    }
    // merge<
    //   Incoming extends AnyZodObject,
    //   Augmentation extends Incoming["shape"],
    //   NewOutput extends {
    //     [k in keyof Augmentation | keyof Output]: k extends keyof Augmentation
    //       ? Augmentation[k]["_output"]
    //       : k extends keyof Output
    //       ? Output[k]
    //       : never;
    //   },
    //   NewInput extends {
    //     [k in keyof Augmentation | keyof Input]: k extends keyof Augmentation
    //       ? Augmentation[k]["_input"]
    //       : k extends keyof Input
    //       ? Input[k]
    //       : never;
    //   }
    // >(
    //   merging: Incoming
    // ): ZodObject<
    //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
    //   Incoming["_def"]["unknownKeys"],
    //   Incoming["_def"]["catchall"],
    //   NewOutput,
    //   NewInput
    // > {
    //   const merged: any = new ZodObject({
    //     unknownKeys: merging._def.unknownKeys,
    //     catchall: merging._def.catchall,
    //     shape: () =>
    //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
    //     typeName: ZodFirstPartyTypeKind.ZodObject,
    //   }) as any;
    //   return merged;
    // }
    setKey(key, schema) {
      return this.augment({ [key]: schema });
    }
    // merge<Incoming extends AnyZodObject>(
    //   merging: Incoming
    // ): //ZodObject<T & Incoming["_shape"], UnknownKeys, Catchall> = (merging) => {
    // ZodObject<
    //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
    //   Incoming["_def"]["unknownKeys"],
    //   Incoming["_def"]["catchall"]
    // > {
    //   // const mergedShape = objectUtil.mergeShapes(
    //   //   this._def.shape(),
    //   //   merging._def.shape()
    //   // );
    //   const merged: any = new ZodObject({
    //     unknownKeys: merging._def.unknownKeys,
    //     catchall: merging._def.catchall,
    //     shape: () =>
    //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
    //     typeName: ZodFirstPartyTypeKind.ZodObject,
    //   }) as any;
    //   return merged;
    // }
    catchall(index) {
      return new _ZodObject({
        ...this._def,
        catchall: index
      });
    }
    pick(mask) {
      const shape = {};
      for (const key of util.objectKeys(mask)) {
        if (mask[key] && this.shape[key]) {
          shape[key] = this.shape[key];
        }
      }
      return new _ZodObject({
        ...this._def,
        shape: () => shape
      });
    }
    omit(mask) {
      const shape = {};
      for (const key of util.objectKeys(this.shape)) {
        if (!mask[key]) {
          shape[key] = this.shape[key];
        }
      }
      return new _ZodObject({
        ...this._def,
        shape: () => shape
      });
    }
    /**
     * @deprecated
     */
    deepPartial() {
      return deepPartialify(this);
    }
    partial(mask) {
      const newShape = {};
      for (const key of util.objectKeys(this.shape)) {
        const fieldSchema = this.shape[key];
        if (mask && !mask[key]) {
          newShape[key] = fieldSchema;
        } else {
          newShape[key] = fieldSchema.optional();
        }
      }
      return new _ZodObject({
        ...this._def,
        shape: () => newShape
      });
    }
    required(mask) {
      const newShape = {};
      for (const key of util.objectKeys(this.shape)) {
        if (mask && !mask[key]) {
          newShape[key] = this.shape[key];
        } else {
          const fieldSchema = this.shape[key];
          let newField = fieldSchema;
          while (newField instanceof ZodOptional) {
            newField = newField._def.innerType;
          }
          newShape[key] = newField;
        }
      }
      return new _ZodObject({
        ...this._def,
        shape: () => newShape
      });
    }
    keyof() {
      return createZodEnum(util.objectKeys(this.shape));
    }
  };
  ZodObject.create = (shape, params) => {
    return new ZodObject({
      shape: () => shape,
      unknownKeys: "strip",
      catchall: ZodNever.create(),
      typeName: ZodFirstPartyTypeKind.ZodObject,
      ...processCreateParams(params)
    });
  };
  ZodObject.strictCreate = (shape, params) => {
    return new ZodObject({
      shape: () => shape,
      unknownKeys: "strict",
      catchall: ZodNever.create(),
      typeName: ZodFirstPartyTypeKind.ZodObject,
      ...processCreateParams(params)
    });
  };
  ZodObject.lazycreate = (shape, params) => {
    return new ZodObject({
      shape,
      unknownKeys: "strip",
      catchall: ZodNever.create(),
      typeName: ZodFirstPartyTypeKind.ZodObject,
      ...processCreateParams(params)
    });
  };
  var ZodUnion = class extends ZodType {
    _parse(input) {
      const { ctx } = this._processInputParams(input);
      const options = this._def.options;
      function handleResults(results) {
        for (const result of results) {
          if (result.result.status === "valid") {
            return result.result;
          }
        }
        for (const result of results) {
          if (result.result.status === "dirty") {
            ctx.common.issues.push(...result.ctx.common.issues);
            return result.result;
          }
        }
        const unionErrors = results.map((result) => new ZodError(result.ctx.common.issues));
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_union,
          unionErrors
        });
        return INVALID;
      }
      if (ctx.common.async) {
        return Promise.all(options.map(async (option) => {
          const childCtx = {
            ...ctx,
            common: {
              ...ctx.common,
              issues: []
            },
            parent: null
          };
          return {
            result: await option._parseAsync({
              data: ctx.data,
              path: ctx.path,
              parent: childCtx
            }),
            ctx: childCtx
          };
        })).then(handleResults);
      } else {
        let dirty = void 0;
        const issues = [];
        for (const option of options) {
          const childCtx = {
            ...ctx,
            common: {
              ...ctx.common,
              issues: []
            },
            parent: null
          };
          const result = option._parseSync({
            data: ctx.data,
            path: ctx.path,
            parent: childCtx
          });
          if (result.status === "valid") {
            return result;
          } else if (result.status === "dirty" && !dirty) {
            dirty = { result, ctx: childCtx };
          }
          if (childCtx.common.issues.length) {
            issues.push(childCtx.common.issues);
          }
        }
        if (dirty) {
          ctx.common.issues.push(...dirty.ctx.common.issues);
          return dirty.result;
        }
        const unionErrors = issues.map((issues2) => new ZodError(issues2));
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_union,
          unionErrors
        });
        return INVALID;
      }
    }
    get options() {
      return this._def.options;
    }
  };
  ZodUnion.create = (types, params) => {
    return new ZodUnion({
      options: types,
      typeName: ZodFirstPartyTypeKind.ZodUnion,
      ...processCreateParams(params)
    });
  };
  var getDiscriminator = (type) => {
    if (type instanceof ZodLazy) {
      return getDiscriminator(type.schema);
    } else if (type instanceof ZodEffects) {
      return getDiscriminator(type.innerType());
    } else if (type instanceof ZodLiteral) {
      return [type.value];
    } else if (type instanceof ZodEnum) {
      return type.options;
    } else if (type instanceof ZodNativeEnum) {
      return util.objectValues(type.enum);
    } else if (type instanceof ZodDefault) {
      return getDiscriminator(type._def.innerType);
    } else if (type instanceof ZodUndefined) {
      return [void 0];
    } else if (type instanceof ZodNull) {
      return [null];
    } else if (type instanceof ZodOptional) {
      return [void 0, ...getDiscriminator(type.unwrap())];
    } else if (type instanceof ZodNullable) {
      return [null, ...getDiscriminator(type.unwrap())];
    } else if (type instanceof ZodBranded) {
      return getDiscriminator(type.unwrap());
    } else if (type instanceof ZodReadonly) {
      return getDiscriminator(type.unwrap());
    } else if (type instanceof ZodCatch) {
      return getDiscriminator(type._def.innerType);
    } else {
      return [];
    }
  };
  var ZodDiscriminatedUnion = class _ZodDiscriminatedUnion extends ZodType {
    _parse(input) {
      const { ctx } = this._processInputParams(input);
      if (ctx.parsedType !== ZodParsedType.object) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.object,
          received: ctx.parsedType
        });
        return INVALID;
      }
      const discriminator = this.discriminator;
      const discriminatorValue = ctx.data[discriminator];
      const option = this.optionsMap.get(discriminatorValue);
      if (!option) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_union_discriminator,
          options: Array.from(this.optionsMap.keys()),
          path: [discriminator]
        });
        return INVALID;
      }
      if (ctx.common.async) {
        return option._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
      } else {
        return option._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
      }
    }
    get discriminator() {
      return this._def.discriminator;
    }
    get options() {
      return this._def.options;
    }
    get optionsMap() {
      return this._def.optionsMap;
    }
    /**
     * The constructor of the discriminated union schema. Its behaviour is very similar to that of the normal z.union() constructor.
     * However, it only allows a union of objects, all of which need to share a discriminator property. This property must
     * have a different value for each object in the union.
     * @param discriminator the name of the discriminator property
     * @param types an array of object schemas
     * @param params
     */
    static create(discriminator, options, params) {
      const optionsMap = /* @__PURE__ */ new Map();
      for (const type of options) {
        const discriminatorValues = getDiscriminator(type.shape[discriminator]);
        if (!discriminatorValues.length) {
          throw new Error(`A discriminator value for key \`${discriminator}\` could not be extracted from all schema options`);
        }
        for (const value of discriminatorValues) {
          if (optionsMap.has(value)) {
            throw new Error(`Discriminator property ${String(discriminator)} has duplicate value ${String(value)}`);
          }
          optionsMap.set(value, type);
        }
      }
      return new _ZodDiscriminatedUnion({
        typeName: ZodFirstPartyTypeKind.ZodDiscriminatedUnion,
        discriminator,
        options,
        optionsMap,
        ...processCreateParams(params)
      });
    }
  };
  function mergeValues(a, b) {
    const aType = getParsedType(a);
    const bType = getParsedType(b);
    if (a === b) {
      return { valid: true, data: a };
    } else if (aType === ZodParsedType.object && bType === ZodParsedType.object) {
      const bKeys = util.objectKeys(b);
      const sharedKeys = util.objectKeys(a).filter((key) => bKeys.indexOf(key) !== -1);
      const newObj = { ...a, ...b };
      for (const key of sharedKeys) {
        const sharedValue = mergeValues(a[key], b[key]);
        if (!sharedValue.valid) {
          return { valid: false };
        }
        newObj[key] = sharedValue.data;
      }
      return { valid: true, data: newObj };
    } else if (aType === ZodParsedType.array && bType === ZodParsedType.array) {
      if (a.length !== b.length) {
        return { valid: false };
      }
      const newArray = [];
      for (let index = 0; index < a.length; index++) {
        const itemA = a[index];
        const itemB = b[index];
        const sharedValue = mergeValues(itemA, itemB);
        if (!sharedValue.valid) {
          return { valid: false };
        }
        newArray.push(sharedValue.data);
      }
      return { valid: true, data: newArray };
    } else if (aType === ZodParsedType.date && bType === ZodParsedType.date && +a === +b) {
      return { valid: true, data: a };
    } else {
      return { valid: false };
    }
  }
  var ZodIntersection = class extends ZodType {
    _parse(input) {
      const { status, ctx } = this._processInputParams(input);
      const handleParsed = (parsedLeft, parsedRight) => {
        if (isAborted(parsedLeft) || isAborted(parsedRight)) {
          return INVALID;
        }
        const merged = mergeValues(parsedLeft.value, parsedRight.value);
        if (!merged.valid) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_intersection_types
          });
          return INVALID;
        }
        if (isDirty(parsedLeft) || isDirty(parsedRight)) {
          status.dirty();
        }
        return { status: status.value, value: merged.data };
      };
      if (ctx.common.async) {
        return Promise.all([
          this._def.left._parseAsync({
            data: ctx.data,
            path: ctx.path,
            parent: ctx
          }),
          this._def.right._parseAsync({
            data: ctx.data,
            path: ctx.path,
            parent: ctx
          })
        ]).then(([left, right]) => handleParsed(left, right));
      } else {
        return handleParsed(this._def.left._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        }), this._def.right._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        }));
      }
    }
  };
  ZodIntersection.create = (left, right, params) => {
    return new ZodIntersection({
      left,
      right,
      typeName: ZodFirstPartyTypeKind.ZodIntersection,
      ...processCreateParams(params)
    });
  };
  var ZodTuple = class _ZodTuple extends ZodType {
    _parse(input) {
      const { status, ctx } = this._processInputParams(input);
      if (ctx.parsedType !== ZodParsedType.array) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.array,
          received: ctx.parsedType
        });
        return INVALID;
      }
      if (ctx.data.length < this._def.items.length) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: this._def.items.length,
          inclusive: true,
          exact: false,
          type: "array"
        });
        return INVALID;
      }
      const rest = this._def.rest;
      if (!rest && ctx.data.length > this._def.items.length) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: this._def.items.length,
          inclusive: true,
          exact: false,
          type: "array"
        });
        status.dirty();
      }
      const items = [...ctx.data].map((item, itemIndex) => {
        const schema = this._def.items[itemIndex] || this._def.rest;
        if (!schema)
          return null;
        return schema._parse(new ParseInputLazyPath(ctx, item, ctx.path, itemIndex));
      }).filter((x) => !!x);
      if (ctx.common.async) {
        return Promise.all(items).then((results) => {
          return ParseStatus.mergeArray(status, results);
        });
      } else {
        return ParseStatus.mergeArray(status, items);
      }
    }
    get items() {
      return this._def.items;
    }
    rest(rest) {
      return new _ZodTuple({
        ...this._def,
        rest
      });
    }
  };
  ZodTuple.create = (schemas, params) => {
    if (!Array.isArray(schemas)) {
      throw new Error("You must pass an array of schemas to z.tuple([ ... ])");
    }
    return new ZodTuple({
      items: schemas,
      typeName: ZodFirstPartyTypeKind.ZodTuple,
      rest: null,
      ...processCreateParams(params)
    });
  };
  var ZodRecord = class _ZodRecord extends ZodType {
    get keySchema() {
      return this._def.keyType;
    }
    get valueSchema() {
      return this._def.valueType;
    }
    _parse(input) {
      const { status, ctx } = this._processInputParams(input);
      if (ctx.parsedType !== ZodParsedType.object) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.object,
          received: ctx.parsedType
        });
        return INVALID;
      }
      const pairs = [];
      const keyType = this._def.keyType;
      const valueType = this._def.valueType;
      for (const key in ctx.data) {
        pairs.push({
          key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, key)),
          value: valueType._parse(new ParseInputLazyPath(ctx, ctx.data[key], ctx.path, key)),
          alwaysSet: key in ctx.data
        });
      }
      if (ctx.common.async) {
        return ParseStatus.mergeObjectAsync(status, pairs);
      } else {
        return ParseStatus.mergeObjectSync(status, pairs);
      }
    }
    get element() {
      return this._def.valueType;
    }
    static create(first, second, third) {
      if (second instanceof ZodType) {
        return new _ZodRecord({
          keyType: first,
          valueType: second,
          typeName: ZodFirstPartyTypeKind.ZodRecord,
          ...processCreateParams(third)
        });
      }
      return new _ZodRecord({
        keyType: ZodString.create(),
        valueType: first,
        typeName: ZodFirstPartyTypeKind.ZodRecord,
        ...processCreateParams(second)
      });
    }
  };
  var ZodMap = class extends ZodType {
    get keySchema() {
      return this._def.keyType;
    }
    get valueSchema() {
      return this._def.valueType;
    }
    _parse(input) {
      const { status, ctx } = this._processInputParams(input);
      if (ctx.parsedType !== ZodParsedType.map) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.map,
          received: ctx.parsedType
        });
        return INVALID;
      }
      const keyType = this._def.keyType;
      const valueType = this._def.valueType;
      const pairs = [...ctx.data.entries()].map(([key, value], index) => {
        return {
          key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, [index, "key"])),
          value: valueType._parse(new ParseInputLazyPath(ctx, value, ctx.path, [index, "value"]))
        };
      });
      if (ctx.common.async) {
        const finalMap = /* @__PURE__ */ new Map();
        return Promise.resolve().then(async () => {
          for (const pair of pairs) {
            const key = await pair.key;
            const value = await pair.value;
            if (key.status === "aborted" || value.status === "aborted") {
              return INVALID;
            }
            if (key.status === "dirty" || value.status === "dirty") {
              status.dirty();
            }
            finalMap.set(key.value, value.value);
          }
          return { status: status.value, value: finalMap };
        });
      } else {
        const finalMap = /* @__PURE__ */ new Map();
        for (const pair of pairs) {
          const key = pair.key;
          const value = pair.value;
          if (key.status === "aborted" || value.status === "aborted") {
            return INVALID;
          }
          if (key.status === "dirty" || value.status === "dirty") {
            status.dirty();
          }
          finalMap.set(key.value, value.value);
        }
        return { status: status.value, value: finalMap };
      }
    }
  };
  ZodMap.create = (keyType, valueType, params) => {
    return new ZodMap({
      valueType,
      keyType,
      typeName: ZodFirstPartyTypeKind.ZodMap,
      ...processCreateParams(params)
    });
  };
  var ZodSet = class _ZodSet extends ZodType {
    _parse(input) {
      const { status, ctx } = this._processInputParams(input);
      if (ctx.parsedType !== ZodParsedType.set) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.set,
          received: ctx.parsedType
        });
        return INVALID;
      }
      const def = this._def;
      if (def.minSize !== null) {
        if (ctx.data.size < def.minSize.value) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: def.minSize.value,
            type: "set",
            inclusive: true,
            exact: false,
            message: def.minSize.message
          });
          status.dirty();
        }
      }
      if (def.maxSize !== null) {
        if (ctx.data.size > def.maxSize.value) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: def.maxSize.value,
            type: "set",
            inclusive: true,
            exact: false,
            message: def.maxSize.message
          });
          status.dirty();
        }
      }
      const valueType = this._def.valueType;
      function finalizeSet(elements2) {
        const parsedSet = /* @__PURE__ */ new Set();
        for (const element of elements2) {
          if (element.status === "aborted")
            return INVALID;
          if (element.status === "dirty")
            status.dirty();
          parsedSet.add(element.value);
        }
        return { status: status.value, value: parsedSet };
      }
      const elements = [...ctx.data.values()].map((item, i) => valueType._parse(new ParseInputLazyPath(ctx, item, ctx.path, i)));
      if (ctx.common.async) {
        return Promise.all(elements).then((elements2) => finalizeSet(elements2));
      } else {
        return finalizeSet(elements);
      }
    }
    min(minSize, message) {
      return new _ZodSet({
        ...this._def,
        minSize: { value: minSize, message: errorUtil.toString(message) }
      });
    }
    max(maxSize, message) {
      return new _ZodSet({
        ...this._def,
        maxSize: { value: maxSize, message: errorUtil.toString(message) }
      });
    }
    size(size, message) {
      return this.min(size, message).max(size, message);
    }
    nonempty(message) {
      return this.min(1, message);
    }
  };
  ZodSet.create = (valueType, params) => {
    return new ZodSet({
      valueType,
      minSize: null,
      maxSize: null,
      typeName: ZodFirstPartyTypeKind.ZodSet,
      ...processCreateParams(params)
    });
  };
  var ZodFunction = class _ZodFunction extends ZodType {
    constructor() {
      super(...arguments);
      this.validate = this.implement;
    }
    _parse(input) {
      const { ctx } = this._processInputParams(input);
      if (ctx.parsedType !== ZodParsedType.function) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.function,
          received: ctx.parsedType
        });
        return INVALID;
      }
      function makeArgsIssue(args, error) {
        return makeIssue({
          data: args,
          path: ctx.path,
          errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
          issueData: {
            code: ZodIssueCode.invalid_arguments,
            argumentsError: error
          }
        });
      }
      function makeReturnsIssue(returns, error) {
        return makeIssue({
          data: returns,
          path: ctx.path,
          errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
          issueData: {
            code: ZodIssueCode.invalid_return_type,
            returnTypeError: error
          }
        });
      }
      const params = { errorMap: ctx.common.contextualErrorMap };
      const fn = ctx.data;
      if (this._def.returns instanceof ZodPromise) {
        const me = this;
        return OK(async function(...args) {
          const error = new ZodError([]);
          const parsedArgs = await me._def.args.parseAsync(args, params).catch((e) => {
            error.addIssue(makeArgsIssue(args, e));
            throw error;
          });
          const result = await Reflect.apply(fn, this, parsedArgs);
          const parsedReturns = await me._def.returns._def.type.parseAsync(result, params).catch((e) => {
            error.addIssue(makeReturnsIssue(result, e));
            throw error;
          });
          return parsedReturns;
        });
      } else {
        const me = this;
        return OK(function(...args) {
          const parsedArgs = me._def.args.safeParse(args, params);
          if (!parsedArgs.success) {
            throw new ZodError([makeArgsIssue(args, parsedArgs.error)]);
          }
          const result = Reflect.apply(fn, this, parsedArgs.data);
          const parsedReturns = me._def.returns.safeParse(result, params);
          if (!parsedReturns.success) {
            throw new ZodError([makeReturnsIssue(result, parsedReturns.error)]);
          }
          return parsedReturns.data;
        });
      }
    }
    parameters() {
      return this._def.args;
    }
    returnType() {
      return this._def.returns;
    }
    args(...items) {
      return new _ZodFunction({
        ...this._def,
        args: ZodTuple.create(items).rest(ZodUnknown.create())
      });
    }
    returns(returnType) {
      return new _ZodFunction({
        ...this._def,
        returns: returnType
      });
    }
    implement(func) {
      const validatedFunc = this.parse(func);
      return validatedFunc;
    }
    strictImplement(func) {
      const validatedFunc = this.parse(func);
      return validatedFunc;
    }
    static create(args, returns, params) {
      return new _ZodFunction({
        args: args ? args : ZodTuple.create([]).rest(ZodUnknown.create()),
        returns: returns || ZodUnknown.create(),
        typeName: ZodFirstPartyTypeKind.ZodFunction,
        ...processCreateParams(params)
      });
    }
  };
  var ZodLazy = class extends ZodType {
    get schema() {
      return this._def.getter();
    }
    _parse(input) {
      const { ctx } = this._processInputParams(input);
      const lazySchema = this._def.getter();
      return lazySchema._parse({ data: ctx.data, path: ctx.path, parent: ctx });
    }
  };
  ZodLazy.create = (getter, params) => {
    return new ZodLazy({
      getter,
      typeName: ZodFirstPartyTypeKind.ZodLazy,
      ...processCreateParams(params)
    });
  };
  var ZodLiteral = class extends ZodType {
    _parse(input) {
      if (input.data !== this._def.value) {
        const ctx = this._getOrReturnCtx(input);
        addIssueToContext(ctx, {
          received: ctx.data,
          code: ZodIssueCode.invalid_literal,
          expected: this._def.value
        });
        return INVALID;
      }
      return { status: "valid", value: input.data };
    }
    get value() {
      return this._def.value;
    }
  };
  ZodLiteral.create = (value, params) => {
    return new ZodLiteral({
      value,
      typeName: ZodFirstPartyTypeKind.ZodLiteral,
      ...processCreateParams(params)
    });
  };
  function createZodEnum(values, params) {
    return new ZodEnum({
      values,
      typeName: ZodFirstPartyTypeKind.ZodEnum,
      ...processCreateParams(params)
    });
  }
  var ZodEnum = class _ZodEnum extends ZodType {
    _parse(input) {
      if (typeof input.data !== "string") {
        const ctx = this._getOrReturnCtx(input);
        const expectedValues = this._def.values;
        addIssueToContext(ctx, {
          expected: util.joinValues(expectedValues),
          received: ctx.parsedType,
          code: ZodIssueCode.invalid_type
        });
        return INVALID;
      }
      if (!this._cache) {
        this._cache = new Set(this._def.values);
      }
      if (!this._cache.has(input.data)) {
        const ctx = this._getOrReturnCtx(input);
        const expectedValues = this._def.values;
        addIssueToContext(ctx, {
          received: ctx.data,
          code: ZodIssueCode.invalid_enum_value,
          options: expectedValues
        });
        return INVALID;
      }
      return OK(input.data);
    }
    get options() {
      return this._def.values;
    }
    get enum() {
      const enumValues = {};
      for (const val of this._def.values) {
        enumValues[val] = val;
      }
      return enumValues;
    }
    get Values() {
      const enumValues = {};
      for (const val of this._def.values) {
        enumValues[val] = val;
      }
      return enumValues;
    }
    get Enum() {
      const enumValues = {};
      for (const val of this._def.values) {
        enumValues[val] = val;
      }
      return enumValues;
    }
    extract(values, newDef = this._def) {
      return _ZodEnum.create(values, {
        ...this._def,
        ...newDef
      });
    }
    exclude(values, newDef = this._def) {
      return _ZodEnum.create(this.options.filter((opt) => !values.includes(opt)), {
        ...this._def,
        ...newDef
      });
    }
  };
  ZodEnum.create = createZodEnum;
  var ZodNativeEnum = class extends ZodType {
    _parse(input) {
      const nativeEnumValues = util.getValidEnumValues(this._def.values);
      const ctx = this._getOrReturnCtx(input);
      if (ctx.parsedType !== ZodParsedType.string && ctx.parsedType !== ZodParsedType.number) {
        const expectedValues = util.objectValues(nativeEnumValues);
        addIssueToContext(ctx, {
          expected: util.joinValues(expectedValues),
          received: ctx.parsedType,
          code: ZodIssueCode.invalid_type
        });
        return INVALID;
      }
      if (!this._cache) {
        this._cache = new Set(util.getValidEnumValues(this._def.values));
      }
      if (!this._cache.has(input.data)) {
        const expectedValues = util.objectValues(nativeEnumValues);
        addIssueToContext(ctx, {
          received: ctx.data,
          code: ZodIssueCode.invalid_enum_value,
          options: expectedValues
        });
        return INVALID;
      }
      return OK(input.data);
    }
    get enum() {
      return this._def.values;
    }
  };
  ZodNativeEnum.create = (values, params) => {
    return new ZodNativeEnum({
      values,
      typeName: ZodFirstPartyTypeKind.ZodNativeEnum,
      ...processCreateParams(params)
    });
  };
  var ZodPromise = class extends ZodType {
    unwrap() {
      return this._def.type;
    }
    _parse(input) {
      const { ctx } = this._processInputParams(input);
      if (ctx.parsedType !== ZodParsedType.promise && ctx.common.async === false) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.promise,
          received: ctx.parsedType
        });
        return INVALID;
      }
      const promisified = ctx.parsedType === ZodParsedType.promise ? ctx.data : Promise.resolve(ctx.data);
      return OK(promisified.then((data) => {
        return this._def.type.parseAsync(data, {
          path: ctx.path,
          errorMap: ctx.common.contextualErrorMap
        });
      }));
    }
  };
  ZodPromise.create = (schema, params) => {
    return new ZodPromise({
      type: schema,
      typeName: ZodFirstPartyTypeKind.ZodPromise,
      ...processCreateParams(params)
    });
  };
  var ZodEffects = class extends ZodType {
    innerType() {
      return this._def.schema;
    }
    sourceType() {
      return this._def.schema._def.typeName === ZodFirstPartyTypeKind.ZodEffects ? this._def.schema.sourceType() : this._def.schema;
    }
    _parse(input) {
      const { status, ctx } = this._processInputParams(input);
      const effect = this._def.effect || null;
      const checkCtx = {
        addIssue: (arg) => {
          addIssueToContext(ctx, arg);
          if (arg.fatal) {
            status.abort();
          } else {
            status.dirty();
          }
        },
        get path() {
          return ctx.path;
        }
      };
      checkCtx.addIssue = checkCtx.addIssue.bind(checkCtx);
      if (effect.type === "preprocess") {
        const processed = effect.transform(ctx.data, checkCtx);
        if (ctx.common.async) {
          return Promise.resolve(processed).then(async (processed2) => {
            if (status.value === "aborted")
              return INVALID;
            const result = await this._def.schema._parseAsync({
              data: processed2,
              path: ctx.path,
              parent: ctx
            });
            if (result.status === "aborted")
              return INVALID;
            if (result.status === "dirty")
              return DIRTY(result.value);
            if (status.value === "dirty")
              return DIRTY(result.value);
            return result;
          });
        } else {
          if (status.value === "aborted")
            return INVALID;
          const result = this._def.schema._parseSync({
            data: processed,
            path: ctx.path,
            parent: ctx
          });
          if (result.status === "aborted")
            return INVALID;
          if (result.status === "dirty")
            return DIRTY(result.value);
          if (status.value === "dirty")
            return DIRTY(result.value);
          return result;
        }
      }
      if (effect.type === "refinement") {
        const executeRefinement = (acc) => {
          const result = effect.refinement(acc, checkCtx);
          if (ctx.common.async) {
            return Promise.resolve(result);
          }
          if (result instanceof Promise) {
            throw new Error("Async refinement encountered during synchronous parse operation. Use .parseAsync instead.");
          }
          return acc;
        };
        if (ctx.common.async === false) {
          const inner = this._def.schema._parseSync({
            data: ctx.data,
            path: ctx.path,
            parent: ctx
          });
          if (inner.status === "aborted")
            return INVALID;
          if (inner.status === "dirty")
            status.dirty();
          executeRefinement(inner.value);
          return { status: status.value, value: inner.value };
        } else {
          return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((inner) => {
            if (inner.status === "aborted")
              return INVALID;
            if (inner.status === "dirty")
              status.dirty();
            return executeRefinement(inner.value).then(() => {
              return { status: status.value, value: inner.value };
            });
          });
        }
      }
      if (effect.type === "transform") {
        if (ctx.common.async === false) {
          const base = this._def.schema._parseSync({
            data: ctx.data,
            path: ctx.path,
            parent: ctx
          });
          if (!isValid(base))
            return INVALID;
          const result = effect.transform(base.value, checkCtx);
          if (result instanceof Promise) {
            throw new Error(`Asynchronous transform encountered during synchronous parse operation. Use .parseAsync instead.`);
          }
          return { status: status.value, value: result };
        } else {
          return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((base) => {
            if (!isValid(base))
              return INVALID;
            return Promise.resolve(effect.transform(base.value, checkCtx)).then((result) => ({
              status: status.value,
              value: result
            }));
          });
        }
      }
      util.assertNever(effect);
    }
  };
  ZodEffects.create = (schema, effect, params) => {
    return new ZodEffects({
      schema,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect,
      ...processCreateParams(params)
    });
  };
  ZodEffects.createWithPreprocess = (preprocess, schema, params) => {
    return new ZodEffects({
      schema,
      effect: { type: "preprocess", transform: preprocess },
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      ...processCreateParams(params)
    });
  };
  var ZodOptional = class extends ZodType {
    _parse(input) {
      const parsedType = this._getType(input);
      if (parsedType === ZodParsedType.undefined) {
        return OK(void 0);
      }
      return this._def.innerType._parse(input);
    }
    unwrap() {
      return this._def.innerType;
    }
  };
  ZodOptional.create = (type, params) => {
    return new ZodOptional({
      innerType: type,
      typeName: ZodFirstPartyTypeKind.ZodOptional,
      ...processCreateParams(params)
    });
  };
  var ZodNullable = class extends ZodType {
    _parse(input) {
      const parsedType = this._getType(input);
      if (parsedType === ZodParsedType.null) {
        return OK(null);
      }
      return this._def.innerType._parse(input);
    }
    unwrap() {
      return this._def.innerType;
    }
  };
  ZodNullable.create = (type, params) => {
    return new ZodNullable({
      innerType: type,
      typeName: ZodFirstPartyTypeKind.ZodNullable,
      ...processCreateParams(params)
    });
  };
  var ZodDefault = class extends ZodType {
    _parse(input) {
      const { ctx } = this._processInputParams(input);
      let data = ctx.data;
      if (ctx.parsedType === ZodParsedType.undefined) {
        data = this._def.defaultValue();
      }
      return this._def.innerType._parse({
        data,
        path: ctx.path,
        parent: ctx
      });
    }
    removeDefault() {
      return this._def.innerType;
    }
  };
  ZodDefault.create = (type, params) => {
    return new ZodDefault({
      innerType: type,
      typeName: ZodFirstPartyTypeKind.ZodDefault,
      defaultValue: typeof params.default === "function" ? params.default : () => params.default,
      ...processCreateParams(params)
    });
  };
  var ZodCatch = class extends ZodType {
    _parse(input) {
      const { ctx } = this._processInputParams(input);
      const newCtx = {
        ...ctx,
        common: {
          ...ctx.common,
          issues: []
        }
      };
      const result = this._def.innerType._parse({
        data: newCtx.data,
        path: newCtx.path,
        parent: {
          ...newCtx
        }
      });
      if (isAsync(result)) {
        return result.then((result2) => {
          return {
            status: "valid",
            value: result2.status === "valid" ? result2.value : this._def.catchValue({
              get error() {
                return new ZodError(newCtx.common.issues);
              },
              input: newCtx.data
            })
          };
        });
      } else {
        return {
          status: "valid",
          value: result.status === "valid" ? result.value : this._def.catchValue({
            get error() {
              return new ZodError(newCtx.common.issues);
            },
            input: newCtx.data
          })
        };
      }
    }
    removeCatch() {
      return this._def.innerType;
    }
  };
  ZodCatch.create = (type, params) => {
    return new ZodCatch({
      innerType: type,
      typeName: ZodFirstPartyTypeKind.ZodCatch,
      catchValue: typeof params.catch === "function" ? params.catch : () => params.catch,
      ...processCreateParams(params)
    });
  };
  var ZodNaN = class extends ZodType {
    _parse(input) {
      const parsedType = this._getType(input);
      if (parsedType !== ZodParsedType.nan) {
        const ctx = this._getOrReturnCtx(input);
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.nan,
          received: ctx.parsedType
        });
        return INVALID;
      }
      return { status: "valid", value: input.data };
    }
  };
  ZodNaN.create = (params) => {
    return new ZodNaN({
      typeName: ZodFirstPartyTypeKind.ZodNaN,
      ...processCreateParams(params)
    });
  };
  var BRAND = /* @__PURE__ */ Symbol("zod_brand");
  var ZodBranded = class extends ZodType {
    _parse(input) {
      const { ctx } = this._processInputParams(input);
      const data = ctx.data;
      return this._def.type._parse({
        data,
        path: ctx.path,
        parent: ctx
      });
    }
    unwrap() {
      return this._def.type;
    }
  };
  var ZodPipeline = class _ZodPipeline extends ZodType {
    _parse(input) {
      const { status, ctx } = this._processInputParams(input);
      if (ctx.common.async) {
        const handleAsync = async () => {
          const inResult = await this._def.in._parseAsync({
            data: ctx.data,
            path: ctx.path,
            parent: ctx
          });
          if (inResult.status === "aborted")
            return INVALID;
          if (inResult.status === "dirty") {
            status.dirty();
            return DIRTY(inResult.value);
          } else {
            return this._def.out._parseAsync({
              data: inResult.value,
              path: ctx.path,
              parent: ctx
            });
          }
        };
        return handleAsync();
      } else {
        const inResult = this._def.in._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inResult.status === "aborted")
          return INVALID;
        if (inResult.status === "dirty") {
          status.dirty();
          return {
            status: "dirty",
            value: inResult.value
          };
        } else {
          return this._def.out._parseSync({
            data: inResult.value,
            path: ctx.path,
            parent: ctx
          });
        }
      }
    }
    static create(a, b) {
      return new _ZodPipeline({
        in: a,
        out: b,
        typeName: ZodFirstPartyTypeKind.ZodPipeline
      });
    }
  };
  var ZodReadonly = class extends ZodType {
    _parse(input) {
      const result = this._def.innerType._parse(input);
      const freeze = (data) => {
        if (isValid(data)) {
          data.value = Object.freeze(data.value);
        }
        return data;
      };
      return isAsync(result) ? result.then((data) => freeze(data)) : freeze(result);
    }
    unwrap() {
      return this._def.innerType;
    }
  };
  ZodReadonly.create = (type, params) => {
    return new ZodReadonly({
      innerType: type,
      typeName: ZodFirstPartyTypeKind.ZodReadonly,
      ...processCreateParams(params)
    });
  };
  function cleanParams(params, data) {
    const p = typeof params === "function" ? params(data) : typeof params === "string" ? { message: params } : params;
    const p2 = typeof p === "string" ? { message: p } : p;
    return p2;
  }
  function custom(check, _params = {}, fatal) {
    if (check)
      return ZodAny.create().superRefine((data, ctx) => {
        const r = check(data);
        if (r instanceof Promise) {
          return r.then((r2) => {
            if (!r2) {
              const params = cleanParams(_params, data);
              const _fatal = params.fatal ?? fatal ?? true;
              ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
            }
          });
        }
        if (!r) {
          const params = cleanParams(_params, data);
          const _fatal = params.fatal ?? fatal ?? true;
          ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
        }
        return;
      });
    return ZodAny.create();
  }
  var late = {
    object: ZodObject.lazycreate
  };
  var ZodFirstPartyTypeKind;
  (function(ZodFirstPartyTypeKind2) {
    ZodFirstPartyTypeKind2["ZodString"] = "ZodString";
    ZodFirstPartyTypeKind2["ZodNumber"] = "ZodNumber";
    ZodFirstPartyTypeKind2["ZodNaN"] = "ZodNaN";
    ZodFirstPartyTypeKind2["ZodBigInt"] = "ZodBigInt";
    ZodFirstPartyTypeKind2["ZodBoolean"] = "ZodBoolean";
    ZodFirstPartyTypeKind2["ZodDate"] = "ZodDate";
    ZodFirstPartyTypeKind2["ZodSymbol"] = "ZodSymbol";
    ZodFirstPartyTypeKind2["ZodUndefined"] = "ZodUndefined";
    ZodFirstPartyTypeKind2["ZodNull"] = "ZodNull";
    ZodFirstPartyTypeKind2["ZodAny"] = "ZodAny";
    ZodFirstPartyTypeKind2["ZodUnknown"] = "ZodUnknown";
    ZodFirstPartyTypeKind2["ZodNever"] = "ZodNever";
    ZodFirstPartyTypeKind2["ZodVoid"] = "ZodVoid";
    ZodFirstPartyTypeKind2["ZodArray"] = "ZodArray";
    ZodFirstPartyTypeKind2["ZodObject"] = "ZodObject";
    ZodFirstPartyTypeKind2["ZodUnion"] = "ZodUnion";
    ZodFirstPartyTypeKind2["ZodDiscriminatedUnion"] = "ZodDiscriminatedUnion";
    ZodFirstPartyTypeKind2["ZodIntersection"] = "ZodIntersection";
    ZodFirstPartyTypeKind2["ZodTuple"] = "ZodTuple";
    ZodFirstPartyTypeKind2["ZodRecord"] = "ZodRecord";
    ZodFirstPartyTypeKind2["ZodMap"] = "ZodMap";
    ZodFirstPartyTypeKind2["ZodSet"] = "ZodSet";
    ZodFirstPartyTypeKind2["ZodFunction"] = "ZodFunction";
    ZodFirstPartyTypeKind2["ZodLazy"] = "ZodLazy";
    ZodFirstPartyTypeKind2["ZodLiteral"] = "ZodLiteral";
    ZodFirstPartyTypeKind2["ZodEnum"] = "ZodEnum";
    ZodFirstPartyTypeKind2["ZodEffects"] = "ZodEffects";
    ZodFirstPartyTypeKind2["ZodNativeEnum"] = "ZodNativeEnum";
    ZodFirstPartyTypeKind2["ZodOptional"] = "ZodOptional";
    ZodFirstPartyTypeKind2["ZodNullable"] = "ZodNullable";
    ZodFirstPartyTypeKind2["ZodDefault"] = "ZodDefault";
    ZodFirstPartyTypeKind2["ZodCatch"] = "ZodCatch";
    ZodFirstPartyTypeKind2["ZodPromise"] = "ZodPromise";
    ZodFirstPartyTypeKind2["ZodBranded"] = "ZodBranded";
    ZodFirstPartyTypeKind2["ZodPipeline"] = "ZodPipeline";
    ZodFirstPartyTypeKind2["ZodReadonly"] = "ZodReadonly";
  })(ZodFirstPartyTypeKind || (ZodFirstPartyTypeKind = {}));
  var instanceOfType = (cls, params = {
    message: `Input not instance of ${cls.name}`
  }) => custom((data) => data instanceof cls, params);
  var stringType = ZodString.create;
  var numberType = ZodNumber.create;
  var nanType = ZodNaN.create;
  var bigIntType = ZodBigInt.create;
  var booleanType = ZodBoolean.create;
  var dateType = ZodDate.create;
  var symbolType = ZodSymbol.create;
  var undefinedType = ZodUndefined.create;
  var nullType = ZodNull.create;
  var anyType = ZodAny.create;
  var unknownType = ZodUnknown.create;
  var neverType = ZodNever.create;
  var voidType = ZodVoid.create;
  var arrayType = ZodArray.create;
  var objectType = ZodObject.create;
  var strictObjectType = ZodObject.strictCreate;
  var unionType = ZodUnion.create;
  var discriminatedUnionType = ZodDiscriminatedUnion.create;
  var intersectionType = ZodIntersection.create;
  var tupleType = ZodTuple.create;
  var recordType = ZodRecord.create;
  var mapType = ZodMap.create;
  var setType = ZodSet.create;
  var functionType = ZodFunction.create;
  var lazyType = ZodLazy.create;
  var literalType = ZodLiteral.create;
  var enumType = ZodEnum.create;
  var nativeEnumType = ZodNativeEnum.create;
  var promiseType = ZodPromise.create;
  var effectsType = ZodEffects.create;
  var optionalType = ZodOptional.create;
  var nullableType = ZodNullable.create;
  var preprocessType = ZodEffects.createWithPreprocess;
  var pipelineType = ZodPipeline.create;
  var ostring = () => stringType().optional();
  var onumber = () => numberType().optional();
  var oboolean = () => booleanType().optional();
  var coerce = {
    string: ((arg) => ZodString.create({ ...arg, coerce: true })),
    number: ((arg) => ZodNumber.create({ ...arg, coerce: true })),
    boolean: ((arg) => ZodBoolean.create({
      ...arg,
      coerce: true
    })),
    bigint: ((arg) => ZodBigInt.create({ ...arg, coerce: true })),
    date: ((arg) => ZodDate.create({ ...arg, coerce: true }))
  };
  var NEVER = INVALID;

  // utils/validator.ts
  var NodeTypeSchema = external_exports.enum(["text", "link", "tag", "attachment"]);
  var NodeStyleSchema = external_exports.object({
    color: external_exports.string().optional(),
    backgroundColor: external_exports.string().optional(),
    fontSize: external_exports.number().positive().optional(),
    fontWeight: external_exports.enum(["normal", "bold", "lighter"]).optional(),
    fontFamily: external_exports.string().optional(),
    borderColor: external_exports.string().optional(),
    borderWidth: external_exports.number().nonnegative().optional(),
    borderRadius: external_exports.number().nonnegative().optional(),
    padding: external_exports.number().nonnegative().optional()
  });
  var NodeMetaSchema = external_exports.object({
    tags: external_exports.array(external_exports.string()).optional(),
    link: external_exports.string().url().optional(),
    style: NodeStyleSchema.optional(),
    collapsed: external_exports.boolean().optional(),
    expanded: external_exports.boolean().optional(),
    createdAt: external_exports.number().optional(),
    updatedAt: external_exports.number().optional()
  });
  var NodeSchema = external_exports.lazy(
    () => external_exports.object({
      id: external_exports.string().min(1),
      parentId: external_exports.string().nullable(),
      type: NodeTypeSchema,
      content: external_exports.union([external_exports.string(), external_exports.array(external_exports.any())]),
      // Support both string and TextSpan[]
      meta: NodeMetaSchema,
      children: external_exports.array(NodeSchema).optional()
    })
  );
  var MindMapSchema = external_exports.object({
    id: external_exports.string().min(1),
    root: NodeSchema,
    metadata: external_exports.object({
      title: external_exports.string().min(1),
      description: external_exports.string().optional(),
      createdAt: external_exports.number(),
      updatedAt: external_exports.number(),
      version: external_exports.string(),
      author: external_exports.string().optional(),
      tags: external_exports.array(external_exports.string()).optional()
    })
  });
  function validateNode(node) {
    try {
      NodeSchema.parse(node);
      return { success: true };
    } catch (error) {
      if (error instanceof external_exports.ZodError) {
        return {
          success: false,
          error: error.errors.map((e) => `${e.path.join(".")}: ${e.message}`).join(", ")
        };
      }
      return { success: false, error: "Unknown validation error" };
    }
  }
  function validateMindMap(mindMap) {
    try {
      MindMapSchema.parse(mindMap);
      return { success: true };
    } catch (error) {
      if (error instanceof external_exports.ZodError) {
        return {
          success: false,
          error: error.errors.map((e) => `${e.path.join(".")}: ${e.message}`).join(", ")
        };
      }
      return { success: false, error: "Unknown validation error" };
    }
  }
  function validateNodeType(type) {
    return NodeTypeSchema.safeParse(type).success;
  }
  var MAX_NODE_CONTENT_LENGTH = 1e3;
  function getDisplayWidth(str) {
    let width = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str[i];
      if (/[\u4e00-\u9fa5\u3000-\u303f\uff00-\uffef]/.test(char)) {
        width += 2;
      } else {
        width += 1;
      }
    }
    return width;
  }
  var MAX_DISPLAY_WIDTH = 1e3;
  function validateNodeContent(content) {
    if (typeof content !== "string") {
      return { success: false, error: "Content must be a string" };
    }
    if (content.length === 0) {
      return { success: false, error: "Content cannot be empty" };
    }
    const displayWidth = getDisplayWidth(content);
    if (displayWidth > MAX_DISPLAY_WIDTH) {
      return { success: false, error: "Content is too long" };
    }
    return { success: true };
  }

  // models/NodeModel.ts
  var NodeModel = class {
    /**
     * Create a new node
     * 创建新节点
     */
    static create(type, content, parentId = null, meta = {}) {
      const validation = validateNodeContent(content);
      if (!validation.success) {
        throw new Error(validation.error);
      }
      const now = Date.now();
      return {
        id: generateNodeId(),
        parentId,
        type,
        content,
        meta: {
          ...meta,
          createdAt: meta.createdAt || now,
          updatedAt: now,
          collapsed: meta.collapsed ?? false
        },
        children: []
      };
    }
    /**
     * Update node
     * 更新节点
     */
    static update(node, updates) {
      const updated = { ...node };
      const hasChanges = updates.content !== void 0 || updates.type !== void 0 || updates.meta !== void 0 || updates.parentId !== void 0;
      if (updates.content !== void 0) {
        const contentText = typeof updates.content === "string" ? updates.content : updates.content.map((span) => span.text).join("");
        const validation = validateNodeContent(contentText);
        if (!validation.success) {
          throw new Error(validation.error);
        }
        updated.content = updates.content;
      }
      if (updates.type !== void 0) {
        updated.type = updates.type;
      }
      if (updates.meta !== void 0) {
        updated.meta = {
          ...updated.meta,
          ...updates.meta
        };
      }
      if (updates.parentId !== void 0) {
        updated.parentId = updates.parentId;
      }
      if (hasChanges) {
        updated.meta = {
          ...updated.meta,
          updatedAt: Date.now()
        };
      }
      return updated;
    }
    /**
     * Clone node (deep copy)
     * 克隆节点（深拷贝）
     */
    static clone(node, newId = false) {
      const cloned = {
        ...node,
        id: newId ? generateNodeId() : node.id,
        meta: { ...node.meta },
        children: node.children ? node.children.map((child) => this.clone(child, true)) : []
      };
      if (cloned.children) {
        cloned.children.forEach((child) => {
          child.parentId = cloned.id;
        });
      }
      return cloned;
    }
    /**
     * Check if node has children
     * 检查节点是否有子节点
     */
    static hasChildren(node) {
      return !!(node.children && node.children.length > 0);
    }
    /**
     * Check if node is collapsed
     * 检查节点是否折叠
     */
    static isCollapsed(node) {
      return node.meta.collapsed === true;
    }
    /**
     * Toggle node collapse state
     * 切换节点折叠状态
     */
    static toggleCollapse(node) {
      return this.update(node, {
        meta: {
          ...node.meta,
          collapsed: !node.meta.collapsed
        }
      });
    }
  };

  // engine/MindMapEngine.ts
  var MindMapEngine = class {
    constructor(root) {
      this.root = null;
      this.nodeMap = /* @__PURE__ */ new Map();
      if (root) {
        this.setRoot(root);
      }
    }
    rebuildNodeMap() {
      this.nodeMap.clear();
      if (this.root) {
        this.traverseAndMap(this.root);
      }
    }
    traverseAndMap(node) {
      this.nodeMap.set(node.id, node);
      if (node.children) {
        node.children.forEach((child) => {
          if (child.parentId !== node.id) {
            child.parentId = node.id;
          }
          this.traverseAndMap(child);
        });
      }
    }
    addNode(parentId, type, content) {
      if (!this.root && parentId !== null) {
        throw new Error("Root not initialized");
      }
      const newNode = NodeModel.create(type, content, parentId || "");
      if (parentId === null) {
        if (!this.root) {
          this.root = newNode;
        } else {
          newNode.parentId = this.root.id;
          this.root.children = this.root.children || [];
          this.root.children.push(newNode);
        }
      } else {
        const parent = this.nodeMap.get(parentId);
        if (!parent) throw new Error(`Parent ${parentId} not found`);
        parent.children = parent.children || [];
        parent.children.push(newNode);
        if (parent.meta.collapsed) {
          parent.meta.collapsed = false;
        }
      }
      this.nodeMap.set(newNode.id, newNode);
      return newNode;
    }
    removeNode(nodeId) {
      if (!this.root || nodeId === this.root.id) return false;
      const node = this.nodeMap.get(nodeId);
      if (!node || !node.parentId) return false;
      const parent = this.nodeMap.get(node.parentId);
      if (!parent || !parent.children) return false;
      parent.children = parent.children.filter((c) => c.id !== nodeId);
      const cleanMap = (n) => {
        this.nodeMap.delete(n.id);
        n.children?.forEach(cleanMap);
      };
      cleanMap(node);
      return true;
    }
    updateNode(nodeId, updates) {
      const node = this.nodeMap.get(nodeId);
      if (!node) return false;
      if (updates.meta) {
        node.meta = { ...node.meta, ...updates.meta };
      }
      if (updates.content !== void 0) node.content = updates.content;
      if (updates.type !== void 0) node.type = updates.type;
      return true;
    }
    moveNode(nodeId, newParentId, index) {
      const node = this.nodeMap.get(nodeId);
      const newParent = newParentId ? this.nodeMap.get(newParentId) : null;
      if (!node || !this.root || node.id === this.root.id) return false;
      if (newParentId && !newParent) return false;
      let temp = newParent;
      while (temp) {
        if (temp.id === node.id) return false;
        temp = temp.parentId ? this.nodeMap.get(temp.parentId) || null : null;
      }
      const oldParent = node.parentId ? this.nodeMap.get(node.parentId) : null;
      if (oldParent && oldParent.children) {
        oldParent.children = oldParent.children.filter((c) => c.id !== nodeId);
      }
      const targetParent = newParent || this.root;
      node.parentId = targetParent.id;
      targetParent.children = targetParent.children || [];
      if (typeof index === "number" && index >= 0 && index <= targetParent.children.length) {
        targetParent.children.splice(index, 0, node);
      } else {
        targetParent.children.push(node);
      }
      return true;
    }
    getNode(nodeId) {
      return this.nodeMap.get(nodeId) || null;
    }
    setRoot(root) {
      this.root = root;
      this.rebuildNodeMap();
    }
    getRoot() {
      return this.root;
    }
    // 辅助方法：展开/折叠
    toggleCollapse(nodeId) {
      const node = this.getNode(nodeId);
      if (!node) return false;
      node.meta.collapsed = !node.meta.collapsed;
      return true;
    }
    toJSON() {
      return JSON.stringify(this.root, null, 2);
    }
    fromJSON(json) {
      try {
        const root = JSON.parse(json);
        this.setRoot(root);
        return true;
      } catch (e) {
        console.error("Invalid JSON", e);
        return false;
      }
    }
    // 缺失的接口实现
    findNodes(predicate) {
      const res = [];
      this.nodeMap.forEach((node) => {
        if (predicate(node)) res.push(node);
      });
      return res;
    }
    getChildren(nodeId) {
      return this.getNode(nodeId)?.children || [];
    }
    getDescendants(nodeId) {
      const node = this.getNode(nodeId);
      if (!node) return [];
      const res = [];
      const traverse = (n) => {
        n.children?.forEach((c) => {
          res.push(c);
          traverse(c);
        });
      };
      traverse(node);
      return res;
    }
    getAncestors(nodeId) {
      const res = [];
      let curr = this.getNode(nodeId);
      while (curr && curr.parentId) {
        const parent = this.getNode(curr.parentId);
        if (parent) {
          res.push(parent);
          curr = parent;
        } else {
          break;
        }
      }
      return res.reverse();
    }
    expandAll() {
      this.nodeMap.forEach((n) => {
        if (n.meta.collapsed) n.meta.collapsed = false;
      });
    }
    collapseAll() {
      if (!this.root) return;
      this.nodeMap.forEach((n) => {
        if (n.id !== this.root?.id && n.children && n.children.length > 0) {
          n.meta.collapsed = true;
        }
      });
    }
  };

  // utils/mindMapRenderer.ts
  var MindMapRenderer = class {
    constructor() {
      this.layoutEngine = new LayoutEngine();
      this.renderEngine = new RenderEngine();
    }
    /**
     * Render mind map from JSON string
     * 从 JSON 字符串渲染脑图
     *
     * @param data JSON string or object
     * @param options Render options
     * @returns Render result with SVG string
     */
    renderFromJSON(data, options = {}) {
      try {
        const parsedData = typeof data === "string" ? JSON.parse(data) : data;
        const mindMap = this.normalizeToMindMap(parsedData, options.validate ?? true);
        if (!mindMap) {
          return {
            success: false,
            error: "Invalid JSON structure. Expected MindMap or Node object."
          };
        }
        return this.renderFromMindMap(mindMap, options);
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : "Failed to parse JSON"
        };
      }
    }
    /**
     * Render mind map from MindMap object
     * 从 MindMap 对象渲染脑图
     *
     * @param mindMap MindMap object
     * @param options Render options
     * @returns Render result with SVG string
     */
    renderFromMindMap(mindMap, options = {}) {
      try {
        if (options.validate !== false) {
          const validation = validateMindMap(mindMap);
          if (!validation.success) {
            return {
              success: false,
              error: validation.error || "Invalid mind map structure"
            };
          }
        }
        const layoutOptions = options.layoutOptions || {
          layoutDirection: "left-right",
          spacing: {
            horizontal: 60,
            vertical: 30
          }
        };
        const nodesWithPosition = this.layoutEngine.layout(mindMap.root, layoutOptions);
        const connections = this.layoutEngine.calculateConnections(nodesWithPosition, {
          layoutDirection: layoutOptions.layoutDirection,
          spacing: layoutOptions.spacing,
          nodeSize: layoutOptions.nodeSize,
          nodeVisualStyle: layoutOptions.nodeVisualStyle
        });
        const svg = this.renderEngine.renderToSVG(nodesWithPosition, connections, {
          backgroundColor: options.backgroundColor || "#ffffff",
          scale: options.scale || 1,
          padding: options.padding || 20,
          showConnections: options.showConnections !== false,
          highlightNodeIds: options.highlightNodeIds,
          selectedNodeIds: options.selectedNodeIds
        });
        return {
          success: true,
          svg,
          nodes: nodesWithPosition,
          connections
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : "Failed to render mind map"
        };
      }
    }
    /**
     * Render mind map from Node object
     * 从 Node 对象渲染脑图
     *
     * @param rootNode Root node object
     * @param options Render options
     * @returns Render result with SVG string
     */
    renderFromNode(rootNode, options = {}) {
      const mindMap = {
        id: generateMindMapId(),
        root: rootNode,
        metadata: {
          title: typeof rootNode.content === "string" ? rootNode.content : rootNode.content.map((span) => span.text).join(""),
          createdAt: Date.now(),
          updatedAt: Date.now(),
          version: "1.0.0"
        }
      };
      return this.renderFromMindMap(mindMap, options);
    }
    /**
     * Normalize data to MindMap format
     * 将数据标准化为 MindMap 格式
     */
    normalizeToMindMap(data, validate = true) {
      if (data.root && data.metadata) {
        const mindMap = data;
        this.ensureParentIds(mindMap.root, null);
        if (validate) {
          const validation = validateMindMap(mindMap);
          if (!validation.success) {
            return null;
          }
        }
        return mindMap;
      }
      if (data.content !== void 0 || data.children !== void 0 || data.text !== void 0) {
        const nodeData = {
          ...data,
          content: data.content || data.text || ""
        };
        const rootNode = this.normalizeNode(nodeData, null);
        const contentText = typeof rootNode.content === "string" ? rootNode.content : rootNode.content.map((span) => span.text).join("");
        return {
          id: generateMindMapId(),
          root: rootNode,
          metadata: {
            title: contentText || "Mind Map",
            createdAt: Date.now(),
            updatedAt: Date.now(),
            version: "1.0.0"
          }
        };
      }
      if (typeof data === "string" || data.text && !data.id) {
        const rootNode = {
          id: `node_${Date.now()}`,
          parentId: null,
          type: "text",
          content: typeof data === "string" ? data : data.text,
          meta: {},
          children: this.normalizeChildren(data.children || [])
        };
        return {
          id: generateMindMapId(),
          root: rootNode,
          metadata: {
            title: typeof data === "string" ? data : data.text || "Mind Map",
            createdAt: Date.now(),
            updatedAt: Date.now(),
            version: "1.0.0"
          }
        };
      }
      return null;
    }
    /**
     * Normalize node data
     * 标准化节点数据
     */
    normalizeNode(data, parentId = null) {
      const nodeId = data.id || `node_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const node = {
        id: nodeId,
        parentId: data.parentId ?? parentId ?? null,
        type: data.type || "text",
        content: data.content || "",
        meta: data.meta || {},
        children: this.normalizeChildren(data.children, nodeId)
      };
      return node;
    }
    /**
     * Normalize children array
     * 标准化子节点数组
     */
    normalizeChildren(children, parentId = null) {
      if (!Array.isArray(children)) {
        return [];
      }
      return children.map((child, index) => {
        if (typeof child === "string") {
          const nodeId2 = `node_${Date.now()}_${index}_${Math.random().toString(36).substr(2, 9)}`;
          return {
            id: nodeId2,
            parentId,
            type: "text",
            content: child,
            meta: {},
            children: []
          };
        }
        if (typeof child === "object" && child !== null) {
          if (child.content !== void 0 || child.text !== void 0) {
            const normalized = this.normalizeNode(
              {
                ...child,
                content: child.content || child.text || ""
              },
              parentId
            );
            return normalized;
          }
        }
        const nodeId = `node_${Date.now()}_${index}_${Math.random().toString(36).substr(2, 9)}`;
        return {
          id: nodeId,
          parentId,
          type: "text",
          content: "",
          meta: {},
          children: []
        };
      });
    }
    /**
     * Ensure parentId is set correctly for all nodes in the tree
     * 确保树中所有节点的 parentId 正确设置
     */
    ensureParentIds(node, parentId) {
      node.parentId = parentId;
      if (node.children) {
        node.children.forEach((child) => {
          this.ensureParentIds(child, node.id);
        });
      }
    }
  };
  function renderMindMapFromJSON(containerOrData, dataOrOptions, maybeOptions = {}) {
    const isHTMLElement = typeof HTMLElement !== "undefined" && containerOrData instanceof HTMLElement;
    const hasDocument = typeof document !== "undefined";
    const optionKeys = [
      "layoutOptions",
      "backgroundColor",
      "padding",
      "scale",
      "showConnections",
      "highlightNodeIds",
      "selectedNodeIds",
      "branchPalette",
      "collapsible",
      "validate"
    ];
    const dataKeys = ["content", "children", "root", "metadata", "text"];
    const isOptionsObject = (value) => !!value && typeof value === "object" && optionKeys.some((key) => key in value) && !dataKeys.some((key) => key in value);
    const canSelect = typeof containerOrData === "string" && hasDocument && (() => {
      try {
        return !!document.querySelector(containerOrData);
      } catch {
        return false;
      }
    })();
    const hasThirdArg = arguments.length >= 3;
    const isMountCall = isHTMLElement || typeof containerOrData === "string" && (hasThirdArg && !isOptionsObject(dataOrOptions) || canSelect);
    if (!isMountCall) {
      const renderer = new MindMapRenderer();
      const result = renderer.renderFromJSON(containerOrData, dataOrOptions || {});
      if (!result.success) {
        throw new Error(result.error || "Failed to render mind map");
      }
      return result.svg || "";
    }
    const container = containerOrData;
    const data = dataOrOptions;
    const options = maybeOptions;
    const el = typeof container === "string" ? document.querySelector(container) : container;
    if (!el) {
      throw new Error("Container element not found");
    }
    let currentData = typeof data === "string" ? JSON.parse(data) : data;
    let currentOptions = { ...options };
    const toggleNodeCollapse = (node, targetId) => {
      if (node.id === targetId) {
        node.meta = node.meta || {};
        node.meta.collapsed = !node.meta.collapsed;
        return true;
      }
      if (!node.children) return false;
      return node.children.some((child) => toggleNodeCollapse(child, targetId));
    };
    const render = () => {
      const renderer = new MindMapRenderer();
      const result = renderer.renderFromJSON(currentData, currentOptions);
      if (!result.success) {
        throw new Error(result.error || "Failed to render mind map");
      }
      el.innerHTML = result.svg || "";
    };
    const handleClick = (event) => {
      if (currentOptions.collapsible === false) return;
      const target = event.target;
      if (!target || typeof target.closest !== "function") return;
      const button = target.closest(".collapse-btn");
      if (!button) return;
      const nodeId = button.getAttribute("data-id");
      if (!nodeId) return;
      toggleNodeCollapse(currentData, nodeId);
      render();
    };
    el.addEventListener("click", handleClick);
    render();
    return {
      unmount: () => {
        el.removeEventListener("click", handleClick);
        el.innerHTML = "";
      },
      update: (nextData, nextOptions) => {
        if (nextData !== void 0) {
          currentData = typeof nextData === "string" ? JSON.parse(nextData) : nextData;
        }
        if (nextOptions) {
          currentOptions = { ...currentOptions, ...nextOptions };
        }
        render();
      }
    };
  }
  return __toCommonJS(index_exports);
})();
//# sourceMappingURL=mindstage-sdk.js.map

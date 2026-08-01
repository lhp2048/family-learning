# family-learning

家庭学习知识树原型：思维导图 / 知识脉络 / 知识树。

## 启动

```bash
cd family-learning
./service.sh start   # 或按脚本内说明启动静态预览
```

打开终端提示的本地地址（通常为 `index.html`）。

## 测试

```bash
node --test storyline-layout.test.js
node --test fishbone-view.test.js
```

## 文档

- 设计：`docs/specs/`
- 实现计划：`docs/plans/`

由 `.superpowers/brainstorm/learning-prototype` 迁出，与 `family-*` 兄弟项目平级。

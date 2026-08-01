# family-learning · 课程入库 + 进度 + 家庭成员（一期）

日期：2026-08-01  
范围：`family-learning` 后端数据层、REST API、前端最小接入  
状态：已批准（方案 A）

## 背景

现有产品为知识树可视化原型：课程与树结构写在前端 `web/courses-data.js`，无持久化、无成员、无进度。工程侧已具备 FastAPI 本地服务骨架。一期目标：把「课 / 人 / 学到哪」落到本机数据库，并让主界面可用。

## 目标

1. **课程入库**：空库时种子现有 `COURSES`；之后以 SQLite 为唯一数据源。  
2. **家庭成员**：本机多档案，无登录密码；角色 `parent | student`。  
3. **学习进度**：按成员 × 课程 × 节点；状态 + 掌握度 + `last_studied_at`；支持「继续学」。

## 已确认决策

| 项 | 选择 |
| --- | --- |
| 成员使用方式 | **本机多档案**，前端选当前学习者（localStorage） |
| 课程入库 | **空库自动种子**，之后以 DB 为准 |
| 进度粒度 | **节点级** + status/mastery + **last_studied_at** |
| 技术栈 | FastAPI + SQLAlchemy asyncio + SQLite（对齐 mediacenter） |
| 前端 | 主界面最小改造：接 API，保留三种视图 |

## 数据模型

数据库文件：`data/family_learning.db`（gitignore）。

### members
| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | TEXT PK | uuid |
| name | TEXT | 显示名 |
| role | TEXT | `parent` \| `student` |
| avatar | TEXT nullable | 可选 emoji/色标 |
| created_at | TEXT ISO | |
| updated_at | TEXT ISO | |

种子：若无成员，创建「家长」(parent)、「学生」(student)。

### courses
| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | TEXT PK | 稳定 id（种子沿用原 course.id） |
| title | TEXT | |
| subject | TEXT nullable | 学科标签 |
| source_text | TEXT nullable | 可编辑源码（若有） |
| meta_json | TEXT | 额外元数据 JSON |
| created_at / updated_at | TEXT | |

### nodes
| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | TEXT PK | 全局唯一（建议 `courseId:nodeId` 或原 id 保证唯一） |
| course_id | TEXT FK | |
| parent_id | TEXT nullable | |
| title | TEXT | |
| description | TEXT | |
| sort_order | INT | 同级排序 |
| child_groups_json | TEXT | `[{relation, childIds}]`，保留 sequence/parallel |
| created_at / updated_at | TEXT | |

索引：`(course_id)`、`(course_id, parent_id)`。

### progress
| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | TEXT PK | uuid |
| member_id | TEXT FK | |
| course_id | TEXT FK | |
| node_id | TEXT FK | |
| status | TEXT | `unset` \| `learning` \| `done` |
| mastery | INT | 0–100，默认 0 |
| last_studied_at | TEXT nullable ISO | 有学习动作时更新 |
| updated_at | TEXT | |

唯一约束：`(member_id, course_id, node_id)`。

## API（`/api/v1`）

### Members
- `GET /members` → 列表  
- `POST /members` `{name, role, avatar?}`  
- `PATCH /members/{id}`  
- `DELETE /members/{id}`（级联删除其 progress）

### Courses
- `GET /courses` → 摘要列表（id, title, subject, node_count?）  
- `GET /courses/{id}` → 课程 + 扁平 nodes（含 child_groups），供前端组树  
- `POST /courses` → 新建/导入（body 含 title + nodes 或 source）  
- `PUT /courses/{id}` → 整树替换（编辑源码保存时）  
- `DELETE /courses/{id}`（级联 nodes + 相关 progress）

### Progress
- `GET /members/{memberId}/progress?course_id=` → 该课全部进度行  
- `PUT /members/{memberId}/progress/{nodeId}`  
  body: `{course_id, status?, mastery?}`；服务端更新 `last_studied_at=now`（当 status/mastery 有实质学习含义时）  
- `GET /members/{memberId}/continue` → 最近 `last_studied_at` 非空的节点（可带 course 摘要）

### 其它
- 保留 `/health`、`/ping`  
- 错误：404 / 422 JSON `{detail}`

## 种子逻辑

应用 lifespan / `init_db` 后：

1. 若 `courses` 表为空 → 从打包进后端的种子模块（由现有 `COURSES` 导出的 Python/JSON 快照，或启动时读 `web/courses-data` 的静态导出文件）写入 courses + nodes。  
2. 若 `members` 为空 → 插入默认家长/学生。  
3. 非空库**不再**覆盖用户数据。

实现偏好：构建时或仓库内提供 `app/seed/courses.json`（从当前 COURSES 生成），避免运行时 exec 前端 JS。

## 前端最小接入

- 启动：拉 `GET /members`、`GET /courses`；`localStorage.currentMemberId`  
- 顶栏：成员下拉 +「管理成员」简易面板  
- 换课/组树：`GET /courses/{id}` 替代内存 `COURSES`  
- 选中节点：显示/更新进度（进行中、完成、掌握度）  
- 「继续学」：调 continue API，选中对应节点并切课  

三种视图（思维导图 / 知识脉络 / 知识树）继续用扁平树数据，**不**在一期重写布局引擎。

## 依赖增补

`pyproject.toml`：`sqlalchemy>=2`、`aiosqlite`（与 mediacenter 同级）。

## 成功标准

1. 全新 `data/` 启动后有种子课程与默认成员。  
2. API 可 CRUD 成员；可为节点写进度并在重启后保留。  
3. 主界面可切换成员、加载库内课程、标记进度、「继续学」可用。  
4. 单测：种子、进度唯一约束、continue 排序（pytest 或现有风格）。

## 非目标（一期不做）

- 登录密码 / PIN / 多家庭云同步  
- 作业、测评、班级  
- 资源上传与播放闭环  
- 权限审计、多设备冲突合并  

## 风险

- 节点 id 在多种课程间冲突 → 入库时规范化为全局唯一。  
- 前端仍可能本地改 source：保存必须走 `PUT /courses/{id}`，否则刷新丢失。  
- Desktop TCC 不影响 API；仅影响 launchd，与本期无关。

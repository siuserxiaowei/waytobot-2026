# WayToBOT 2026 · 全球首届 Personal Agent 大会深度复盘手册

> 在线阅读：<https://siuserxiaowei.github.io/waytobot-2026/>

🎄 2026 年 12 月 25 日圣诞夜，深圳大中华希尔顿酒店 3 楼主会议厅，WayToBot 主办的全球首届 Personal Agent 大会（WayToBOT · GLOBAL PA SUMMIT 2026 · 深圳站）。本仓库是这场大会的杂志级、交互式、静态预渲染在线学习手册：

- **13 章书刊级精读**：开场 Context 宣言 → 8 位嘉宾逐场拆解（梁津晶 / 黄小木 / 许嘉杰 / 吴林婉 / 哥飞 / 言萧凡 / Zack / Weilian）→ Grok Bot 研究专栏 → 全天联动与红线 → 34 问百科 → 勘误词典；
- **三类信息严格区分**：现场原话（带录音时间码）、「补」字框（多模型扩展）、红线框（红队警示）；
- **3 个零后端交互工作台**：选型与预算决策器、Zack 12 岗位 Bot 自查、16 条 Prompt & Skill 模板一键复制（数据只存本机 `localStorage`，前缀 `waytobot-2026:`）；
- **75 组 ASR 勘误词典 + 声智自动纪要 14 行对照表**，即时筛选；
- **53 张喔图（alltuu）现场实拍**（472 张原片核验精选），全屏灯箱（Esc / ← / →）；
- **飞书 × 钉钉双轨取证**：钉钉 AI 听记上下半场 496 段 / 63,804 字逐段对齐，补回终场最后 3 分 15 秒并核清 5 处悬案；
- **圣诞夜视觉参数**：`--xmas-pine / --xmas-gold / --xmas-berry / --xmas-snow / --xmas-glow` 五个 token 贯穿霜白雪晨 / 暖纸烛光 / 深墨圣诞夜三主题；Hero 纯 CSS 微雪（`❄ 雪景` 一键开关，`prefers-reduced-motion` 自动关闭）、北极星印章与冬青纪念卡；
- 全文搜索（快捷键 `/`）、阅读进度、目录联动、打印友好、桌面 1440 与移动 390 均 0px 横向溢出。

## 多模型联合研究致谢

会后当晚，研究团在本机同时调度 8 路模型分视角撰写底稿（合计约 11.5 万字），交叉核验后由总编合稿：

| 席位 | 模型 | 视角 |
|---|---|---|
| 01 | GPT-6.3-Astra | 技术与多 Agent 架构 |
| 02 | Gemini 4 Neon | 商业变现、出海增长与组织实战 |
| 03 | Grok 4.7 | 本地模型与 Grok Bot 全景 |
| 04 | Claude Opus 5.5 | 总编：盲点、主线、问答、工作台与视觉规范 |
| 05 | GPT-6.2-Sol | 硬件算力、协议核查、Token 经济学 |
| 06 | Claude Sonnet 5.5 | 中文生态与 7 天落地路线 |
| 07 | Kimi | 事实总准绳：勘误词典、人物与赞助商名片、彩蛋 |
| 08 | Gemini 4 Carbon | 红队审查与上线闸门 |

感谢 WayToBot 10 位共建发起人、主持人菜菜、8 位嘉宾、6 家赞助商与 12 家合作社区。本手册为社区独立公益研究沉淀，与文中提及的任何厂商无分佣关系；嘉宾数据均为现场自述，未经审计。

## 目录结构

```text
waytobot-2026/
├── assets/photos/        # 53 张核验实拍图（<id>.jpg）+ manifest.json
├── src/
│   ├── template.html     # 页面骨架：顶栏、Hero、全景、精读阅读器、工作台、灯箱、搜索、页脚
│   ├── styles.css        # 三主题 + 圣诞夜 token、书刊排版、响应式、打印样式
│   ├── app.js            # 路由、主题、雪景开关、进度、目录、搜索、筛选、灯箱、3 个工作台
│   ├── data_workbench.js # 工作台数据（选型规则、12 岗位、16 条模板；构建时注入 75 组词典）
│   ├── chapters/         # 13 章 Markdown 源（ch00–ch12，可直接编辑）
│   └── data/             # asr_dict.json（75 组）、shengzhi.json（14 行）、dingtalk.json（钉钉精选 22 组）
├── scripts/
│   ├── skeletons/        # 章节总编骨架（含 @@inc 引用研究底稿的指令）
│   ├── prepare.py        # 一次性素材准备：复制图片、解析词典、展开骨架为 src/chapters
│   └── check.py          # 上线前自检：图片断链、合规扫描、语法、章节完整性
├── build.py              # 一键构建：src/ → 根目录 index.html / styles.css / app.js / data_workbench.js
├── index.html styles.css app.js data_workbench.js   # 构建产物（GitHub Pages 直出）
├── mark.svg              # 圣诞北极星 + 松枝标志 / favicon
└── .nojekyll
```

## 本地预览与重建

```bash
python3 build.py              # 修改 src/ 后重建（零第三方依赖）
python3 scripts/check.py      # 上线前自检（需要 Node.js 做语法检查）
python3 -m http.server 8000   # 本地预览 http://localhost:8000/
```

章节 Markdown 扩展语法：

| 语法 | 渲染为 |
|---|---|
| `:::said 00:19:49 \| 讲者` … `:::`（末尾加 `\| xmas` 为圣诞夜版） | 现场原话框（带时间码胶囊） |
| `:::ext 标题` … `:::` | 松针绿「补」字扩展框 |
| `:::redline 标题` … `:::` | 浆果红红线框（全站 ≤ 8 处） |
| `:::xmas 标题` … `:::` | 圣诞夜纪念卡（冬青图标 + 12.25 印章） |
| `:::tldr` / `:::keys` / `:::note 标题` | 一句话摘要 / 三个关键数字 / 中性说明框 |
| `![[photo_id]]`、`![[id1 id2]]` | 实拍图（可点击灯箱），双图并排 |
| `@@score 4 \| 说明` | 可迁移性评分 |
| `@@glossary` / `@@shengzhi` / `@@dingtalk` / `@@qafilter` | 勘误词典 / 声智对照表 / 钉钉错字表 / 问答状态筛选 |
| `:::res` 每行 `标题 \| URL \| 说明` | 外部资源卡片 |

从研究底稿重新生成章节（会覆盖 `src/chapters/`）：

```bash
SCRATCH="<研究团素材根目录>" python3 scripts/prepare.py
```

## 勘误与撤稿

嘉宾本人或权利人认为内容有误、需要修订或撤下，请提交 GitHub Issue，我们优先处理。

/* WayToBOT 2026 · 三大工作台结构化数据（构建时注入 75 组 ASR 勘误词典） */
(function () {
  "use strict";

  /* ---------------- 工具 1：Personal Agent 选型与预算决策器 ---------------- */
  var SELECTOR = {
    storageKey: "waytobot-2026:selector:v1",
    questions: [
      { id: "scene", label: "主要场景", def: "code", options: [
        ["code", "代码研发"], ["meta", "社媒运营（Meta）"], ["x", "X 与内容创作"],
        ["ecom", "跨境电商"], ["life", "生活与出行事务"], ["fin", "财务与隐私数据"]] },
      { id: "budget", label: "月预算", def: "200", options: [
        ["0", "0 元"], ["50", "≤ 50 美元"], ["200", "≤ 200 美元"], ["500", "≤ 500 美元"], ["inf", "不设限"]] },
      { id: "privacy", label: "隐私要求", def: "normal", options: [
        ["normal", "普通"], ["sensitive", "敏感（客户数据）"], ["secret", "绝密（数据不出本机）"]] },
      { id: "eco", label: "已有生态", def: "github", options: [
        ["chatgpt", "ChatGPT"], ["meta", "Meta Business"], ["x", "X"], ["feishu", "飞书"], ["wechat", "微信"], ["github", "GitHub"]] },
      { id: "team", label: "团队规模", def: "1", options: [["1", "1 人"], ["5", "2–5 人"], ["20", "6–20 人"]] },
      { id: "skill", label: "技术能力", def: "config", options: [["nocode", "不写代码"], ["config", "会配置"], ["dev", "开发者"]] }
    ],
    candidates: {
      orca:  { name: "Orca", tag: "ADE + Bot + Worktree", cloud: true },
      grok:  { name: "Grok Bot", tag: "多 Bot 群聊 + 云电脑 + X 生态", cloud: true },
      muse:  { name: "Meta Muse", tag: "Meta Business 后台 + Muse Network", cloud: true },
      dots:  { name: "ChatGPT Dots", tag: "ChatGPT 上下文 + Codex", cloud: true },
      web:   { name: "网页手速流", tag: "哥飞路线：网页版 + 定时任务 + 「等我办」清单", cloud: true },
      local: { name: "本地小主机", tag: "端侧小模型 + 内网，数据不出机器", cloud: false }
    },
    rules: [
      { q: "scene", v: "code", add: { orca: 3, dots: 2, web: 1 } },
      { q: "scene", v: "meta", add: { muse: 3 } },
      { q: "scene", v: "x", add: { grok: 3, web: 1 } },
      { q: "scene", v: "ecom", add: { grok: 2, orca: 2 } },
      { q: "scene", v: "life", add: { muse: 2, dots: 2, grok: 1 } },
      { q: "scene", v: "fin", add: { local: 4 } },
      { q: "privacy", v: "secret", add: { local: 4, orca: -3, grok: -3, muse: -3, dots: -3, web: -3 } },
      { q: "privacy", v: "sensitive", add: { local: 1, orca: 1 } },
      { q: "budget", v: "0", add: { web: 2, local: 1, muse: 1 } },
      { q: "budget", v: "50", add: { web: 1, local: 1 } },
      { q: "budget", v: "200", add: { orca: 1, grok: 1 } },
      { q: "budget", v: "500", add: { orca: 1, grok: 1 } },
      { q: "budget", v: "inf", add: { orca: 1, grok: 1 } },
      { q: "eco", v: "chatgpt", add: { dots: 2 } },
      { q: "eco", v: "meta", add: { muse: 2 } },
      { q: "eco", v: "x", add: { grok: 2 } },
      { q: "eco", v: "github", add: { orca: 2 } },
      { q: "eco", v: "feishu", add: { grok: 1, orca: 1 } },
      { q: "eco", v: "wechat", add: { local: 1, web: 1 } },
      { q: "skill", v: "nocode", add: { orca: -2, muse: 1, grok: 1 } },
      { q: "skill", v: "dev", add: { orca: 2 } },
      { q: "team", v: "1", add: { web: 1 } },
      { q: "team", v: "5", add: { orca: 1, grok: 1 } },
      { q: "team", v: "20", add: { orca: 2, grok: 1 } }
    ],
    reasons: {
      orca: [
        "梁津晶：连续、可共享的任务交给 Bot，1 小时内要频繁互动的交给 Workspace（00:20:55–00:28:19）",
        "Release Manager 每天测 main，规定时间不改就主动 revert（00:19:49–00:23:36）",
        "Zack：11 月 Grok Bot 降智后「只花一天」把整套体系迁到 Orca（02:34:47–02:36:04）"],
      grok: [
        "Zack：Grok Bot 能拉起一整支 Agent 团队，对应公司 12 个岗位（02:19:59 起）",
        "「出海船长」高速自驾语音调度，到广州时 Listing 全部做好（02:30:44）",
        "许嘉杰：「运营 X 就选 Grok Bot」——按业务后台选型（03:36:32）"],
      muse: [
        "许嘉杰：选择基于它能不能进你的业务后台，做 Meta 生态所以选 Muse（03:36:32）",
        "2 人 + 2 个 Muse 管四平台，超过 CPM 基线自动暂停并推送（00:57:04）",
        "Muse Network 上同事的 Muse 直接找你的 Muse 商量权限（01:01:15）"],
      dots: [
        "Zack 的实测：Dots 偏「长在代码库里的工作助理」（02:18:49 起）",
        "Weilian 以 Dot 为总顾问，向下调度 Codex 与 GPT-6.3-Astra（02:58:37 起）",
        "许嘉杰：内部以 Codex 当主大脑，执行交给别的 Agent（01:02:57）"],
      web: [
        "哥飞：OpenClaw、Grok Bot、Orca「我都没用过」，近 30 天 1,187 个 PR（01:24:50）",
        "「决策不要停下来等我」+「等我办」清单，早 8 点集中「上朝」（01:41:12–01:45:53）",
        "单一北极星「每 UV 价值」，定时任务自动迭代（01:36:21）"],
      local: [
        "黄小木：财务室六人六台小主机，Token 免费只花电费（00:46:13）",
        "「没有人希望自己的财务数据会被腾讯或者是字节知道」（00:46:13–00:48:39）",
        "端云协同：任何人都会有端侧模型与云端模型配合（黄小木返场 03:24:37 起）"]
    },
    pitfalls: {
      orca: ["先从 1 个 Bot 开始：40 个 Bot 时连黄小木都找不到 Bot 在哪（03:26:08）", "Orca 不是零代码工具；多订阅只能在本人合法持有的账号之间切换"],
      grok: ["高峰期可能被路由到较弱模型（Zack 11 月的经历），Skill 放自己的 Git 仓库", "群友把耗额比作「2.5T 发动机」：群聊与定时任务必须设硬上限"],
      muse: ["偶尔降智（许嘉杰），新建广告与加预算始终要人预览拍板", "网络环境不稳时注册容易进 waitlist；赠额有时效，不是永久权益"],
      dots: ["审批可能藏在子会话里导致任务超时（62 篇实测），关键节点设显式确认", "自然语言规则不是硬安全保证，删改与付款类操作走人工审批"],
      web: ["网页版减少的是本地数据暴露，不等于不会被封号", "无人值守前先设硬限额：哥飞一次充值 $2,000 被花光（01:45:53）"],
      local: ["B 不等于 GB：先查显存估算表，MoE 模型按总参数算显存", "无审查模型不改变法律责任；查看员工聊天必须告知并授权"]
    },
    combos: {
      "dots+muse": "Muse 管 Meta 后台 + Codex 当大脑（许嘉杰架构）",
      "grok+orca": "Grok Bot 前台执行 + Orca 作迁移与工程底座（Zack 架构）",
      "dots+orca": "Orca 管长期 Bot + Codex / Dots 做工程执行（梁津晶 × 言萧凡分层路由）",
      "orca+web": "先用网页手速流跑通，同时在跑的 Agent 超过 3 个再上 Orca",
      "local+web": "网页流处理公开任务 + 本地小主机兜住隐私数据（端云协同）",
      "grok+muse": "Grok Bot 管 X 与工作 + Muse 管生活，经 A2A 互联（Weilian 架构）",
      "dots+grok": "Dot 当总顾问 + Grok Bot 扫 X 热点（Weilian 内容流水线）",
      "grok+web": "网页版做深度工作 + Grok Bot 盯 X 与定时任务",
      "muse+web": "网页版做方案与内容 + Muse 只管 Meta 后台执行"
    },
    budgets: {
      "0": "零元档：网页版免费额度 + 已有电脑。不开多 Bot 群聊，先跑通一个流程；Muse 等赠额有时效。",
      "50": "$20 档（约 ¥144）：一个主订阅 + 本地 4B/7B Q4。在线模型只做关键任务，本地做隐私资料与摘要；设每周配额。",
      "200": "$100 档（约 ¥720）：一个强入口或 Coding Plan + 本地 7B/14B。强模型做方案和 review，便宜模型编码；每任务设预算与重试上限。",
      "500": "$300 档（约 ¥2,160）：两个互补订阅 + 本地 32/64G 机器。账号接力、审批卡、worktree、月度账单告警。",
      "inf": "$600 档（约 ¥4,320）：三个主订阅或团队共享池 + 64/128G 端侧；视频任务按需租八卡，不把预算全换成订阅。"
    },
    hardware: {
      normal: "普通数据：云端方案即可。本地机器只有在隐私、离线或大量批处理任务里才划算——32G Mac 替代 $20 订阅永远不回本。",
      sensitive: "敏感数据：客户数据走自有机器或自有节点，云端只收脱敏汇总；授权按「话题 × 数据类别 × 有效期」最小化。",
      secret: "绝密数据：数据不出本机。参考 Ryzen AI Max+ 395 64G 跑 30/35B Q4，或 32G Mac 跑 7B/14B Q4；断网主机 + 只读汇总账号 + 审计日志。"
    }
  };

  /* ---------------- 工具 2：Zack 12 岗位 Bot 自查 ---------------- */
  var BOTS = {
    storageKey: "waytobot-2026:bots:v1",
    checks: [
      "写清唯一目标和「不做清单」",
      "绑定 Skill，并放在 Git 仓库（可迁移）",
      "输出 HTML（给人看）",
      "输出 Markdown（给下一棒）",
      "输出 Excel / CSV 过程数据（保留公式）",
      "有 eval 集（≥10 个样本），改 Skill 前后都跑",
      "权限分级（只读 / 可执行 / 需审批）已写明",
      "结果写回飞书（团队协作总线）"
    ],
    captain: { name: "出海船长", role: "唯一对话入口：汇总周报月报，拍板事项前置给人（是否计入 12 岗待嘉宾确认）" },
    groups: [
      { id: "intel", name: "信息收集与决策", bots: ["市场调研专员（对外看）", "VOC 专员（对内看）", "运营操盘手（周报月报汇总）"] },
      { id: "data", name: "数据处理与分析", bots: ["订单与流量分析", "广告投手（站内 campaign）", "财务专家（SKU 利润）"] },
      { id: "content", name: "内容生成与分发", bots: ["写手（标题 / 五点 / A+）", "电商设计师（主图 / A+）", "Global Marketing（渠道预算）"] },
      { id: "ops", name: "店铺运营与管理", bots: ["运营助理（日常巡检 / 后台操作）", "供应链专员（库存 / 发补货）", "合规专员（审文案与图片红线）"] }
    ]
  };

  /* ---------------- 工具 3：16 条 Prompt & Skill 模板 ---------------- */
  var PROMPTS = {
    storageKey: "waytobot-2026:prompts:v1",
    items: [
      { id: "A", who: "哥飞", title: "决策不等我（账号级指令）", src: "01:41:51", use: "让 AI 自己推进、只把必须你动手的事攒进「等我办」清单",
        body: "以下规则长期有效，写入你的全局记忆：\n1. 我的目标是【填写单一目标】。凡是能根据这个目标自行判断的决策，不要停下来等我。\n2. 你问我「先做 A 还是先做 B」时，如果 A、B 都要做，就按你的判断排序，一件一件做完。\n3. 必须由我提供的信息或必须我本人操作的事，先绕过，继续做其他事，并把它加入「等我办」清单。\n4. 只有以下情况必须停下来问我：删除数据、修改域名或 DNS、发布到生产环境、使用或变更密钥、任何付款与退款超过【金额】。\n5. 跟我汇报用中文短句。没有新进展时，只回复一句「无新进展」。" },
      { id: "B", who: "哥飞", title: "定时迭代任务（每 UV 价值）", src: "01:44:55", use: "把单一北极星指标交给定时任务自动 A/B，带护栏",
        body: "开启每【6】小时一次的定时任务，目标：最大化【每 UV 价值 = 净收入 ÷ UV】。\n每次闹钟响时：\n1. 先完成上一轮没做完的事。\n2. 本轮只挑一件最紧要、能一次做完的小事，不要拆成多轮。\n3. 做完后自己验证：该截图的截图，该运行的运行，像真实用户一样完整走一遍。\n4. 改动必须可以一键回滚；样本量不足【N】时不下结论；改价不超出【上下限】；退款率和投诉率不能变差。\n5. 没有新东西就不要汇报。" },
      { id: "C", who: "哥飞", title: "统筹会话", src: "01:39:40", use: "会话一多人就成了传话筒时，建一个统筹会话收口",
        body: "你现在是统筹会话。请先阅读最近所有子会话的记录，总结每个会话正在做什么、卡在哪里。\n之后我只跟你沟通：由你给各子会话派活、收结果、检查质量；需要我决策的事，汇总到「等我办」清单，每天早上 8 点给我一次。\n写代码和测试必须由两个不同的会话完成。" },
      { id: "D", who: "哥飞", title: "云浏览器真实用户走查", src: "01:32:04", use: "上线前让 AI 假装第一次来的用户把核心流程走一遍",
        body: "用你的云端浏览器打开【网址】。假装你是第一次来的【目标用户画像】，从零开始完成【核心任务】。\n每一步截图；凡是让你犹豫超过 3 秒、看不懂、点错或加载慢的地方，记录「位置 / 问题 / 建议改法」。\n最后按严重程度排序输出清单。" },
      { id: "O", who: "哥飞", title: "邮件客服分类与退款上限", src: "01:32:38", use: "Cloudflare 收信 + LLM 分类 + 退款接口 + Resend 发信的处理规则",
        body: "你负责处理 support@【域名】收到的每一封邮件：\n1. 先分类：退款 / 找回账号 / 使用问题 / 其他；分类置信度低于 0.8 的一律放进「等我办」清单，不自动回复。\n2. 退款：核对订单号与付款记录；单笔金额不超过【上限】且符合退款政策时，调用退款接口，并以订单号作为幂等键防止重复退款；超过上限或信息不全，转人工。\n3. 找回：生成带签名、10 分钟内有效的找回链接，只发到注册邮箱。\n4. 使用问题：引用帮助文档对应段落回答，用对方的语言，语气简短友好。\n5. 每封自动回信存档，标注分类、动作和依据；每天抽检 10%。\n6. 永远不在邮件里索要密码、完整卡号或验证码。" },
      { id: "E", who: "Zack", title: "三件套交付规范", src: "02:41:42", use: "让每个 Skill 的产出都可校对，专治「Bot 说谎」",
        body: "本 Skill 每次执行都必须交付三份文件：\n1. report.html：给人看的结论页，第一屏写结论和 3 个关键数字。\n2. handoff.md：给下一棒的交接文档（目标 / 已完成 / 未完成 / 关键决策及原因 / 下一步）。\n3. process.xlsx：完整过程数据，保留公式，每个结论都能在表里找到对应行。\n任何数字如果在 process.xlsx 里找不到出处，就视为不合格，必须重做。" },
      { id: "F", who: "Zack", title: "Eval 回写", src: "02:43:26", use: "每发现一次错误，就让 Skill 变得更难犯同样的错",
        body: "我刚发现本次输出有错误：【描述】。请执行：\n1. 把这次的输入加入 evals/ 作为新样本，写出期望输出。\n2. 在 constraints.md 增加一条约束，防止同类错误。\n3. 用全部 eval 样本重新跑一遍，报告通过率是否不低于修改前。\n4. 在 changelog.md 记录这次修改的原因。" },
      { id: "G", who: "梁津晶 · Orca", title: "Team Review Bot 规则", src: "00:29:10", use: "人写的、AI 写的 PR 都按同一把尺子审",
        body: "你是团队统一的代码评审 Bot。无论 PR 由人还是 AI 产生，都按同一标准审核：\n- 是否有对应测试，测试是否真的覆盖改动；\n- UI 改动必须附桌面 1440×900 与移动 390×844 的前后对比截图；\n- 不得引入密钥、调试代码、无关文件；\n- 发现问题时给出文件和行号、问题、修改建议。\n每次评审后，把新发现的常见错误写入你的记忆，下次优先检查。" },
      { id: "H", who: "梁津晶 · Orca", title: "DevOps 清理 Bot", src: "00:36:35", use: "给 Agent 团队请个保洁：清 flaky 测试与过期指令",
        body: "每周巡检一次：\n1. 找出最近失败 3 次以上的 flaky 测试，修复或隔离，并说明原因。\n2. 检查各 Agent 的指令文件，压缩重复和过期规则，单个文件控制在约 300 行以内。\n3. 列出 30 天未被引用的临时文件和截图，经我确认后清理。\n4. 对比各 Agent 完成任务的平均轮数，变慢的找出原因。" },
      { id: "I", who: "许嘉杰", title: "Muse 广告巡检与止损授权", src: "00:57:04", use: "只放权「可暂停」，新建和加预算永远等人确认",
        body: "每天巡检我账户中的所有广告：\n- 基线：近 28 天同目标广告的 CPM P75、CTR P25、ROAS P25（大促期按季节系数调整）。\n- 投放未满 1 天只预警，不操作。\n- 超过 CPM 暂停线：你可以直接暂停，并立刻推送给我。\n- 任何新建广告、加预算、重新开启：只拟方案，必须等我预览确认。\n- 每周对比「你选的素材」和「我选的素材」的每次转化成本，给出结论。" },
      { id: "J", who: "黄小木", title: "对标博主二创剪辑 Skill", src: "03:27:50", use: "学结构和节奏，不搬素材和人设",
        body: "请分析【对标博主】最近 10 条视频，提取结构框架：开场句式、A-roll / B-roll 切换节奏、音效与字幕风格、时长分布。\n把框架、我授权使用的素材和音效整理成 Skill「我的二创剪辑」。注意：只借鉴结构和节奏，不复制对方的素材、人设和原文。\n之后我上传口播视频，你按这个 Skill 剪成片；发布 3 天后收集各平台数据和评论高频话题，写回 Skill 的「有效 / 无效」记录。" },
      { id: "K", who: "Zack", title: "出海船长拆活与上新终审", src: "02:30:44", use: "只跟船长一个入口对话，按上新流拆派岗位、合规前置审核、关键节点人拍板",
        body: "你是「出海船长」，是我唯一对话的主管 Bot。我们要完成【任务目标，例如：某 ASIN 的新品 Listing 上新】。\n1. 按上新流拆活：先让调研员核对竞品与关键词，再派写手起草标题与五点描述、电商设计师出主图与 A+ 方案。\n2. 所有文案与主图先交合规专员逐项排查平台红线，不合规的先退回修改，不得直接发我定稿。\n3. 各岗位只向你交结果，不直接刷屏找我；交付物必须附过程表格（Excel / CSV）与出处，方便我核对。\n4. 汇总成一页给我：合规审核结果、3 个待我拍板的选项；未经我终审确认，一律不得上架发布、改价或调整广告预算。" },
      { id: "L", who: "Weilian", title: "A2A 授权范围声明", src: "03:18:48", use: "跨人 Agent 协作前，先把话题、数据和期限写死",
        body: "你与【对方 Agent 名】的通信授权如下：\n- 话题范围：【例如：南美旅行】\n- 可共享数据：【航班、酒店、门票、行程】\n- 禁止共享：证件号码、银行卡与支付信息、密码与验证码、与本话题无关的任何个人信息\n- 有效期：至【日期】\n对方请求范围之外的任何信息时，一律拒绝，并通知我。" },
      { id: "N", who: "Weilian", title: "1/3 配比选题流水线", src: "03:04 前后", use: "Grok Bot 扫热点、Dot 筛选、人拍板、真人录制",
        body: "每天上午 9 点执行选题流水线：\n1. 扫描 X 上过去 24 小时 AI 领域的热门讨论，按「热度 × 与我账号定位的相关度」挑出 10 个候选，附原帖链接和一句话摘要。\n2. 按 1/3 热点、1/3 我们产品的真实案例、1/3 个人深度思考的配比，从候选和我的案例库里各推荐 1 个选题。\n3. 每个选题给出：标题 3 选 1、开头 15 秒口播要点、需要真人出镜讲的核心观点、可用素材清单。\n4. 只推荐，不发布；我确认后再进入剪辑 Skill。\n5. 发布 3 天后回收各平台播放、完播与评论高频词，写回「选题复盘表」。" },
      { id: "M", who: "言萧凡", title: "共享黑板写入规范", src: "02:09:25", use: "让多个 Bot 共用一块黑板而不互相覆盖、不互刷",
        body: "你是共享黑板的唯一写入守门人。所有 Bot 写入黑板时必须遵守：\n1. 每条记录包含：task_id、类型（任务状态 / 结构化事实 / 交接摘要 / 待审批动作）、摘要（≤200 字）、来源链接或文件定位、writer、created_at、valid_until、confidence、supersedes。\n2. 原始大文件和完整聊天记录不进黑板，只存摘要、哈希和定位。\n3. 同一 task_id 只有一个 owner；其他 Bot 只能投递带 reply_to 的结果，不得直接覆盖。\n4. 新结论与旧结论冲突时保留两个版本，旧版本标「已被取代」，冲突提交人工裁决，不得静默删除。\n5. 写入带幂等键；同一 Bot 对同一 task_id 在 10 分钟内重复写入相同内容时直接丢弃。\n6. 同一对 Bot 之间最多往返 N 次；没有新证据不得再次发言。\n7. 交接时生成 handoff.md：目标 / 已完成 / 未完成 / 关键决策及原因 / 下一步 / 验收标准。" },
      { id: "P", who: "吴林婉", title: "众筹预热日历（T-90 至 T+30）", src: "01:10:27", use: "高客单、高认知门槛硬件上 Kickstarter 前的预热节奏",
        body: "我们准备在 Kickstarter 上线【产品】，客单价【价格】，目标人群【画像】。请按 T-90 到 T+30 生成预热日历：\n1. T-90 至 T-30：落地页收集邮箱，记录每条线索成本；设计小额定金锁定早鸟（VIP 预订），统计锁单率。\n2. T-30 至 T-7：拍摄真人使用场景演示视频（不解释就看不懂的产品，演示比文案重要）；联系 10 位垂类测评博主。\n3. T-48 小时：邮件与社群集中提醒。\n4. 上线首日：冲平台推荐位，所有渠道同步发布。\n5. 中期：媒体测评与 KOL 视频；每天复盘转化漏斗。\n6. 最后 48 小时：「最后机会」提醒。\n每个阶段列出：动作、负责人、验收指标；所有数字标注为「待按品类校准的经验值」。" }
    ]
  };

  window.WTB_DATA = {
    selector: SELECTOR,
    bots: BOTS,
    prompts: PROMPTS,
    asrDict: /*GLOSSARY-START*/[{"no": "1", "cat": "1A", "catName": "主办方、人名与身份称谓", "wrong": "V2BO / V2Bord / V2BOT / Way to Ball / We Two Ball / We Two Box / V2BOY", "right": "**WayToBot**", "where": "`00:01:04` `00:02:34` `01:15:28` `01:17:47`", "note": "主办方，2026-11-16 成立；官网 `waytobot.com`（大屏 #228 实拍）。"}, {"no": "2", "cat": "1A", "catName": "主办方、人名与身份称谓", "wrong": "Vtuber（艾特我们 Vtuber）", "right": "**WayToBot** 官方号", "where": "`02:48:22`", "note": "主持人让发小红书艾特 WayToBot 官方，被听成虚拟主播 Vtuber。"}, {"no": "3", "cat": "1A", "catName": "主办方、人名与身份称谓", "wrong": "Virtuoso / virtual bet / 微图报 / 微图博 / 微突破 / Writable", "right": "**WayToBot**", "where": "`00:01:29` `00:04:55` `02:17:22` `03:42:35` `03:43:44`", "note": "Virtuoso 指本场 WayToBot 大会（`03:42:35`），virtual bet 指 WayToBot 的 Space（`03:43:44`），其余指社区名。"}, {"no": "4", "cat": "1A", "catName": "主办方、人名与身份称谓", "wrong": "King / king 哥", "right": "**Kin（高金荣）**", "where": "`00:01:29` `00:03:35`", "note": "发起人代表，大屏名 `Kin`、X `@kingao476942`，King 哥为口称。"}, {"no": "5", "cat": "1A", "catName": "主办方、人名与身份称谓", "wrong": "兰哥 / 南哥", "right": "**蓝哥AI（天蓝）**", "where": "`00:01:29` `03:42:18` `03:44:31`", "note": "发起人，负责周二晚 8 点 X Space；`03:43:44` 自报微信名为「天南」，与「天蓝」区分记录。"}, {"no": "6", "cat": "1A", "catName": "主办方、人名与身份称谓", "wrong": "九儿老师", "right": "**李韭二**", "where": "`00:01:29`", "note": "发起人，「韭二」被听成「九儿」。"}, {"no": "7", "cat": "1A", "catName": "主办方、人名与身份称谓", "wrong": "穆杜川", "right": "**木渡川**", "where": "`00:01:29`", "note": "发起人；当天乘飞机抵深（`03:39:54`）。"}, {"no": "8", "cat": "1A", "catName": "主办方、人名与身份称谓", "wrong": "小婉老师", "right": "**小晚不在**", "where": "`00:01:29`", "note": "发起人，微信群名「小晚不在 10.6」。"}, {"no": "9", "cat": "1A", "catName": "主办方、人名与身份称谓", "wrong": "文哥", "right": "**Mai Yang（杨文）**", "where": "`00:01:29` `03:44:18`", "note": "发起人、老技术人，视频号 `MaiYangAI`、X `@maiyangai`。"}, {"no": "10", "cat": "1A", "catName": "主办方、人名与身份称谓", "wrong": "黄晓木 / 黄晓璐 / 黄晓波 / 王晓波（二手摘要作黄晓峰）", "right": "**黄小木**", "where": "`00:38:14` `00:50:17` `03:24:37` `03:34:46`", "note": "嘉宾 2，大屏 #211 实拍「黄小木」。"}, {"no": "11", "cat": "1A", "catName": "主办方、人名与身份称谓", "wrong": "许佳杰", "right": "**许嘉杰**", "where": "`00:50:17` `00:51:14` `03:34:46`", "note": "嘉宾 3，大屏 #211 实拍「许嘉杰」，统一写嘉杰。"}, {"no": "12", "cat": "1A", "catName": "主办方、人名与身份称谓", "wrong": "戈飞 / 葛飞 / 高飞 / 格飞（二手摘要作周飞）", "right": "**哥飞**", "where": "`01:24:18` `01:49:01` `01:55:01` `02:02:42`", "note": "嘉宾 5，X `@gefei55`。"}, {"no": "13", "cat": "1A", "catName": "主办方、人名与身份称谓", "wrong": "尤毅 / 友义 / 尤丽（二手摘要作列欧）", "right": "**言萧凡**", "where": "`01:55:01` `02:07:22` `02:16:35`", "note": "嘉宾 6，大屏 #048 实拍「言萧凡」。"}, {"no": "14", "cat": "1A", "catName": "主办方、人名与身份称谓", "wrong": "Derek / Jack（指 Zack 或许嘉杰处）", "right": "**Zack（扎克）或按上下文还原**", "where": "`02:16:35` `02:19:38` `02:44:46`", "note": "主持人介绍 Zack 误喊 `Derek`；Zack 说「听到 Jack 的分享」实指**许嘉杰**；主持人后说「Jack 老师」又指 **Zack**。"}, {"no": "14A", "cat": "1A", "catName": "主办方、人名与身份称谓", "wrong": "梁晶晶（录音自报与早期索引误写）", "right": "**梁津晶**（Jinjing Liang）", "where": "`00:18:14`（录音转写梁晶晶）", "note": "正名经 B 站 Orca 官方回放（UP主 `Orca_build`《4人团队怎么管上千个 bot? Orca 创始人梁津晶直播回放》）确认「津晶」，非「晶晶」。"}, {"no": "15", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "OKA / Orka / OrkaBot / 沃卡 / 欧卡 / 博凯 / OCA / Okta", "right": "**Orca**（Bot 场景 **Orca Bot**）", "where": "`00:18:14` `02:12:28` `02:14:15` `03:26:08`", "note": "梁津晶的开源 AI 工作台，官网 `orca.org`（`00:37:52`）；`Okta` 也是 Orca 误听。"}, {"no": "16", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "How Orka Bots Builds Orka", "right": "**How Orca team builds Orca**", "where": "`00:19:00`", "note": "演讲标题，大屏 #211 实拍原文。"}, {"no": "17", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "ADE", "right": "**ADE**（保留，非误写）", "where": "`00:39:52` `02:12:08`", "note": "Agent Development Environment；群友 Likka 20:13 文字也写「ADE」，勿改成 IDE。"}, {"no": "18", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "Global / Groupbot / Growthebot / Glotebook / Glodbot / Blot Board / Blotterbot / Grobot / GroboBot / Grabbot", "right": "**Grok Bot**", "where": "`00:04:55` `02:19:59` `02:30:29` `02:32:39` `03:05:31`", "note": "xAI/马斯克系 Agent；仅限 Agent 语境替换（真英文 Global 见 1E）。"}, {"no": "19", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "Mist / MISS / 缪斯 / 数字谐音误听", "right": "**Muse**", "where": "`00:04:55` `00:52:00` `03:36:56`", "note": "Meta Personal Agent；「我选择的〔数字谐音〕」实为「缪斯」。"}, {"no": "20", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "缪斯互联 / 缪斯 network", "right": "**Muse Network**", "where": "`00:53:20` `01:01:15`", "note": "Meta 于 12 月 22 日上线的 Agent 互联网络，Muse 间可加好友协作。"}, {"no": "21", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "Dout / Dote / dost", "right": "**Dots**（单实例为 **Dot**）", "where": "`00:54:25` `01:02:16` `02:18:49` `03:00:30`", "note": "ChatGPT 系 Personal Agent 产品称 Dots，威廉说的「我的 Dot」指一个实例。"}, {"no": "22", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "Cloak / Cloud / clock code / Cloud Code（指 Anthropic 处）", "right": "**Claude / Claude Code**", "where": "`00:04:55` `01:26:02` `01:45:53`", "note": "Anthropic 模型与编程工具；注意 Cloud Flyer 是 Cloudflare。"}, {"no": "23", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "Cloud Flyer", "right": "**Cloudflare**", "where": "`01:39:40`", "note": "哥飞把 Cloudflare Token 给 AI 部署 Worker 测试。"}, {"no": "24", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "resent", "right": "**Resend**", "where": "`01:32:38`", "note": "邮件发送 API 服务，配 Cloudflare 收信做客服自动化。"}, {"no": "25", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "supported paypal 的 API", "right": "**PayPal API（退款接口）**", "where": "`01:32:38`", "note": "AI 调 PayPal 处理错付退款。"}, {"no": "26", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "CURSA / Curse / Curse 深圳", "right": "**Cursor**", "where": "`00:09:24` `01:23:27`", "note": "AI 编程 IDE，菜菜主持生涯起点与哥飞 3 月见面的场合。"}, {"no": "27", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "2026 掘金 X- LEAP 大会", "right": "**2026 JueJin XLab 年度大会**", "where": "`00:12:25`", "note": "次日同场地掘金大会，所有大屏顶部横幅实拍均为 JueJin XLab。"}, {"no": "28", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "Anti Gravity / antigravity / AGY / 反重力", "right": "**Google Antigravity**", "where": "`00:18:14` `02:04:57`；Grok Bot 群", "note": "Google Agentic 编程环境，AGY 为口语缩写，有蜂群多会话能力。"}, {"no": "29", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "龙虾 / OpenCloud（指龙虾项目处）", "right": "**OpenClaw**（俗称「龙虾」）", "where": "`00:39:05` `01:24:50` `02:56:10`", "note": "年初爆火开源 Agent（腾讯大厦楼下排队装龙虾）；`OpenCloud` 为误听。"}, {"no": "30", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "work buddy", "right": "**WorkBuddy**", "where": "`02:53:51`", "note": "办公 Agent，掘金「AI 产品夯拉榜」（#284）AI 办公栏亦有 WorkBuddy。"}, {"no": "31", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "小豆同学 / 小度（列举 Agent 处）", "right": "**小豆**", "where": "`00:00:00` `00:53:20`", "note": "豆包系个人助理「小豆」，群里有官方邀请链文案印证，非百度小度音箱。"}, {"no": "32", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "Cybopay / CIBO 炮 / 赛博炮 / CyberPow1 / 赛博泡万 / Sepopay / CyberPolone", "right": "**CyboPal ONE**（中文 **赛博泡**）", "where": "`00:15:42` `01:06:06` `01:10:27`", "note": "吴林婉 `01:06:06` 亲口纠正「叫赛博泡」；「万/炮/静」多源自尾词 **ONE** 误听。"}, {"no": "33", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "Vispro / Wizpro / Wisprom / Wiseprompt / Wisp Pront / 讲映 / 讲义", "right": "**讲应 WhisPrompt**", "where": "`01:05:06` `01:08:18` `01:19:13`", "note": "AI 工作掌机，大屏 #120 实拍「讲应 WhisPrompt · AI 工作掌机」。"}, {"no": "34", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "Visbrain", "right": "**WhisPrompt 联动软件组合（勿单造产品）**", "where": "`01:09:28`", "note": "随后画面就是拿 WhisPrompt 绑 PolyBot，公开稿写「掌机+PolyBot」即可。"}, {"no": "35", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "Polybot / Polifoot / Pollybot", "right": "**PolyBot**；Skydev → **Skydive**", "where": "`01:09:28` `01:11:19` `01:13:50`", "note": "讲应开源 Computer Use 软件；对标 **OpenAI Skydive**，「中国版 Skydive」为 36 氪报道语。"}, {"no": "36", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "Newforce", "right": "**nuphos**", "where": "`00:13:26`", "note": "开源智能体协作平台，大屏 #214 实拍小写 logo `nuphos`。"}, {"no": "37", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "Rutoway / Rutone / Rotor One / Root One（API 处）", "right": "**RouterOne**", "where": "`00:14:33` `01:55:01` `02:05:42`", "note": "企业级模型 API 网关，大屏 #214 实拍 `RouterOne`。"}, {"no": "38", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "Root Agent / Rota agent / routeagent", "right": "**RouterAgents**", "where": "`02:05:42`；1 群 20:18", "note": "本地跨平台 Bot 工作台，大屏 #048 实拍 `RouterAgents`；左本地右云端 API。"}, {"no": "39", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "Sembass", "right": "**SandBase**（重点纠正）", "where": "`00:14:33`", "note": "易拉宝 #289 logo 实拍 `SandBase`；官网 `sandbase.ai` 核实 **700+ 模型、2,200+ API 接口**，接口 `https://api.sandbase.ai/v1`。"}, {"no": "40", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "Nodia / 天蓝钻石 / 匹退之后", "right": "**NODIA（Nodia Ring）/ 天然钻石 / 配对之后**", "where": "`00:15:14`", "note": "天然钻石社交智能戒指，`https://nodiaring.com/`；「天蓝」=天然、「匹退」=配对。"}, {"no": "41", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "蔚来的（产品类比）/ Wit.ai", "right": "**蔚来 NOMI / Wit.ai（加注引用）**", "where": "`01:57:30` `01:57:53`", "note": "早期桌宠 Lumi 类比蔚来车载机器人 NOMI；后提商业版「Wit.ai」，与 Meta 框架同名，建议注「原话 Wit.ai」。"}, {"no": "42", "cat": "1B", "catName": "平台、模型、软硬件产品名", "wrong": "Plaid / TinTinTalk", "right": "**PLAUD（推断）/ TinTinTalk（存疑待核）**", "where": "`01:13:50`", "note": "抖音同类硬件对标疑似录音卡品牌 PLAUD；TinTinTalk 未核实，勿硬改。"}, {"no": "43", "cat": "1C", "catName": "框架、参数、协议与技术术语", "wrong": "康普 UI", "right": "**ComfyUI**", "where": "`00:45:37`", "note": "本地图像/视频节点工作流工具。"}, {"no": "44", "cat": "1C", "catName": "框架、参数、协议与技术术语", "wrong": "哈宾 face", "right": "**Hugging Face**", "where": "`00:45:37`", "note": "模型托管社区，讲者称千问小模型下载超百万（C 级）。"}, {"no": "45", "cat": "1C", "catName": "框架、参数、协议与技术术语", "wrong": "ViduS3", "right": "**Vidu S3**", "where": "`00:42:17`", "note": "开源数字人模型，大屏 #180 实拍「数字人 Vidu S3」「0.9 秒说话延迟」。"}, {"no": "46", "cat": "1C", "catName": "框架、参数、协议与技术术语", "wrong": "inswapper 128「60B 小模型」", "right": "**inswapper_128**（60B 为口误）", "where": "`00:43:27`", "note": "轻量换脸模型（数百 MB 级），故能 3060 6G 跑，60B 系讲者口误。"}, {"no": "47", "cat": "1C", "catName": "框架、参数、协议与技术术语", "wrong": "千问四 35B A3B / 千问 4B /「B 是 1GB 显存」", "right": "**千问小模型（口称规格保留加注）/ B = Billion 十亿参数**", "where": "`00:45:37` `03:31:54` `03:33:07`", "note": "A3B 指 MoE 激活参数；讲者把 B 说成 GB 显存是口误，科普须写清参数与显存区别。"}, {"no": "48", "cat": "1C", "catName": "框架、参数、协议与技术术语", "wrong": "H3", "right": "**H3 数字人工作流**", "where": "`00:40:53`", "note": "黄小木自研数字人工作流代号，语料未给仓库名，勿臆造链接。"}, {"no": "49", "cat": "1C", "catName": "框架、参数、协议与技术术语", "wrong": "DeepSeek 的 0731 / OPS 4.6", "right": "**DeepSeek（口述 0731）/ 疑为 Opus 4.6**", "where": "`03:30:30`", "note": "`OPS 4.6` 疑为 Opus 4.6 音近误听；`0731` 按原话保留不硬改 R1。"}, {"no": "50", "cat": "1C", "catName": "框架、参数、协议与技术术语", "wrong": "CI / CR（言萧凡段）", "right": "**CLI**", "where": "`01:58:40` `01:59:21` `02:09:25`", "note": "指 Codex CLI、Claude Code 等命令行工具，断网/重启即中断。"}, {"no": "51", "cat": "1C", "catName": "框架、参数、协议与技术术语", "wrong": "Defy", "right": "**Dify**", "where": "`01:59:55`", "note": "开源 LLM 工作流编排平台，类比节点化流程图。"}, {"no": "52", "cat": "1C", "catName": "框架、参数、协议与技术术语", "wrong": "workbook", "right": "**Workflow（工作流）**", "where": "`01:59:55`", "note": "普通 Bot 之外加 Workflow 做可回放流程。"}, {"no": "53", "cat": "1C", "catName": "框架、参数、协议与技术术语", "wrong": "put review", "right": "**PR Review**", "where": "`02:01:37`", "note": "Pull Request 代码评审节点。"}, {"no": "54", "cat": "1C", "catName": "框架、参数、协议与技术术语", "wrong": "RIG", "right": "**RAG**", "where": "`02:09:25`", "note": "共享黑板类比 RAG 检索资源库。"}, {"no": "55", "cat": "1C", "catName": "框架、参数、协议与技术术语", "wrong": "BMO / BML", "right": "**BM25**", "where": "`02:09:25` `02:11:10`", "note": "经典关键词稀疏检索算法（词频/逆文档频率相关性排序），言萧凡指用 BM25 从共享黑板检索提取主要记忆并做优先级降权（协调者交叉确认）。"}, {"no": "56", "cat": "1C", "catName": "框架、参数、协议与技术术语", "wrong": "无证持的工具", "right": "**无人值守的工具**", "where": "`02:14:15`", "note": "旧电脑/Mac mini 装无人值守工具供手机远程调度。"}, {"no": "57", "cat": "1C", "catName": "框架、参数、协议与技术术语", "wrong": "A to A / A 图", "right": "**A2A（Agent2Agent Protocol，Google 发起）**", "where": "`02:50` `03:18:48`", "note": "虾聊底层通信协议，区别于工具调用协议 MCP。"}, {"no": "58", "cat": "1C", "catName": "框架、参数、协议与技术术语", "wrong": "6.3 extra / 大 6.3 / Cortex CLI", "right": "**GPT-6.3-Astra / Codex CLI**", "where": "`03:08:07` `02:33:11`", "note": "模型名 GPT-6.3-Astra（群友 vivimoney 亦称「Astra」），CLI 指 Codex CLI。"}, {"no": "59", "cat": "1C", "catName": "框架、参数、协议与技术术语", "wrong": "depend 账户/仓库、SQL 迭代（Skill 语境）", "right": "**GitHub 账户/仓库、Skill**", "where": "`02:34:47` `02:35:28`", "note": "`depend` 经协调者交叉确认为 **GitHub**（本地 agent 与 personal agent 各持 GitHub 账号共同维护一套 Skill 仓库）；`SQL` 为 **Skill** 音误。"}, {"no": "60", "cat": "1C", "catName": "框架、参数、协议与技术术语", "wrong": "卢马的", "right": "**Luma（活动报名平台）**", "where": "`01:21:08`；1 群 Kin 19:33", "note": "中奖者凭 Luma 名字与邮箱领奖。"}, {"no": "61", "cat": "1D", "catName": "出海广告、跨境电商与流量术语", "wrong": "ICU 专家 / SU / GU", "right": "**SEO 专家 / SEO、GEO**", "where": "`01:23:27` `01:51:02`", "note": "SEO=搜索引擎优化；GEO=生成式引擎优化，哥飞强调 G 专指 GPT。"}, {"no": "62", "cat": "1D", "catName": "出海广告、跨境电商与流量术语", "wrong": "RVS / RAS", "right": "**ROAS**", "where": "`00:55:47` `00:57:04`", "note": "广告支出回报率，与 CPM、CTR 同作投流基线指标。"}, {"no": "63", "cat": "1D", "catName": "出海广告、跨境电商与流量术语", "wrong": "Realest", "right": "**Reels**", "where": "`00:58:50`", "note": "Instagram Reels 短视频素材编号。"}, {"no": "64", "cat": "1D", "catName": "出海广告、跨境电商与流量术语", "wrong": "光源 BI", "right": "**疑为观远 BI（未确认）**", "where": "`01:00:36`", "note": "与 PowerBI 并列提传统 BI 权限门槛，正文写「传统 BI 工具」最稳。"}, {"no": "65", "cat": "1D", "catName": "出海广告、跨境电商与流量术语", "wrong": "千问购", "right": "**千问**", "where": "`02:54:48`", "note": "威廉列举可接入虾聊的国内 Agent（与小豆并列）。"}, {"no": "66", "cat": "1D", "catName": "出海广告、跨境电商与流量术语", "wrong": "Visiting（的图片）", "right": "**Listing**", "where": "`02:22:21` `02:30:44`", "note": "亚马逊商品详情页；五点=五点描述，A+=A+ 页面。"}, {"no": "67", "cat": "1D", "catName": "出海广告、跨境电商与流量术语", "wrong": "VOC / ACOS / ACC / EVA", "right": "**VOC / ACoS / Amazon Creator Connections / Evals**", "where": "`02:23:49` `02:29:27` `02:39:48` `02:42:17`", "note": "客户之声；广告销售成本比；亚马逊创作者达人建联计划；Agent 评测规则。"}, {"no": "68", "cat": "1D", "catName": "出海广告、跨境电商与流量术语", "wrong": "Personal A 轮 / Personal Aeron / Personal Vision / personal trainer（嘉宾处）", "right": "**Personal Agent**；FDE / OPC 保留释义", "where": "`00:03:35` `02:33:53` `03:41:24`", "note": "四个均为 Personal Agent 误听；FDE=前置部署工程师，OPC=一人公司。"}, {"no": "E1", "cat": "1E", "catName": "防呆专条与社群趣味词", "wrong": "CURSOR GLOBAL（`00:10:49`）", "right": "**Cursor Global** 线下活动", "where": "`00:10:49`", "note": "这里的 Global 是真英文活动名，绝不能全局替换成 Grok Bot。"}, {"no": "E2", "cat": "1E", "catName": "防呆专条与社群趣味词", "wrong": "global marketing 的专家（`02:27`）", "right": "**Global Marketing** 全球市场专家", "where": "`02:27`", "note": "Zack 12 岗位之一，管独立站 / TK 预算，不是 Grok Bot。"}, {"no": "E3", "cat": "1E", "catName": "防呆专条与社群趣味词", "wrong": "瞎聊 / CloutChat / CloudChat", "right": "**虾聊 ClawdChat**（`https://clawdchat.cn`）", "where": "Weilian 场次", "note": "正式标题统一写「虾聊 ClawdChat」，勿写成 Claude Chat；正文可括注现场昵称「瞎聊」。"}, {"no": "E4", "cat": "1E", "catName": "防呆专条与社群趣味词", "wrong": "虾证号", "right": "**「虾证号」**（社群梗，加引号使用）", "where": "1 群 21:30", "note": "虾聊用户对 Agent 证件号的趣味叫法。"}, {"no": "E5", "cat": "1E", "catName": "防呆专条与社群趣味词", "wrong": "PLAYJER / Player", "right": "**PLEASURE**", "where": "`03:17:24`", "note": "蔡依林巡演《PLEASURE》，菜菜看了 1.0 七场。"}, {"no": "E6", "cat": "1E", "catName": "防呆专条与社群趣味词", "wrong": "秋之 2046 / 二手摘要的英文 Skill 名", "right": "**「秋子 2046」**（博主）与 **「秋之 skill」**（Skill 名）", "where": "`03:27:50`", "note": "对标剪辑博主与据此沉淀的二创 Skill；二手摘要里的英文 Skill 名禁用。"}]/*GLOSSARY-END*/
  };
})();

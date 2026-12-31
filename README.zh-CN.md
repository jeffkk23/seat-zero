<div align="center">

<img src="public/favicon.svg" width="56" height="56" alt="Seat Zero" />

# Seat Zero `v2.0` · 零号席位

**别再单窗问 AI“现在能不能买英伟达”——那只会得到一台礼貌的回音壁。**<br />
**升级 4 阶段物理隔离投资蜂群：独立红队现场打假 ＋ 防瘫痪四档价格阶梯 ＋ 真实行情贝叶斯棒球卡打分。**

纯本地优先 · 零第三方硬依赖 · 12 工具 MCP 复用现有订阅（$0 额外 API 费） · 私人持仓与策略永不出本机。

[English](README.md) · [简体中文](README.zh-CN.md) · [更新日志](CHANGELOG.md) · 姊妹项目：[Agent Ledger](https://github.com/jeffkk23/agent-ledger) · [Agent Office](https://github.com/jeffkk23/agent-office)

[![直击红队抓假现场](https://img.shields.io/badge/免安装试玩-直击红队抓假现场-10b981?style=flat-square)](https://jeffkk23.github.io/seat-zero/?lang=zh&page=swarm)
[![版本](https://img.shields.io/badge/版本-v2.0.0-0f172a?style=flat-square)](CHANGELOG.md)
[![CI](https://github.com/jeffkk23/seat-zero/actions/workflows/ci.yml/badge.svg)](https://github.com/jeffkk23/seat-zero/actions/workflows/ci.yml)
[![零硬依赖](https://img.shields.io/badge/零硬依赖-Node.js_18%20%7C%2020%20%7C%2022-0b1220?style=flat-square)](#30-秒快速上手)
[![MCP 12 工具](https://img.shields.io/badge/MCP_直连-12_个全闭环工具-1d4ed8?style=flat-square)](#方式-c直连-claude-code--cursor--codex0-额外-api-费)
[![开源协议: MIT](https://img.shields.io/badge/开源协议-MIT-334155?style=flat-square)](LICENSE)

<br />

<a href="https://jeffkk23.github.io/seat-zero/?lang=zh&page=swarm">
  <img src="assets/preview-swarm-zh.png" alt="Seat Zero v2.0 — 4 阶段隔离投资蜂群与红队现场抓假" width="100%" />
</a>

**[▶ 免安装直达现场：看 R 号红队当场抓出 P0 估值造假 →](https://jeffkk23.github.io/seat-zero/?lang=zh&page=swarm)** &nbsp;·&nbsp; [打开完整投资总览](https://jeffkk23.github.io/seat-zero/?lang=zh)

*无需安装、无需 API Key，浏览器顶部一键切换 3 位典型投资者剧本，完整体验 4 阶段蜂群、红队打假、四档价格阶梯与贝叶斯棒球卡。*

</div>

---

## 为什么绝大多数 AI 投资工具越用越坑？

> **单窗问大模型“该不该买 NVDA”，你得到的只是顺着你心意说话的回音室；就算在同一个聊天框里让它分饰 5 个角色，大家依然共用同一套盲区、同一堆编出来的估值倍数，而且猜错了拍屁股就忘。**

市面上常见多 Agent 炒股项目逃不过四个死穴：

1. **假装多角色（同脑回音室）**：一个上下文里自言自语演 5 个专家，彼此偷看答案、互相附和，根本没有真交锋。
2. **一本正经编财报**：模型随手报个过时 PE 或乱算自由现金流，没人替你抓 P0 级事实硬伤。
3. **红队风控矫枉过正（空仓瘫痪症）**：加了保守派之后，每个成长股都被喊“太贵别买”，结果手里永远攥着 75% 现金干瞪眼，连个可执行买点都给不出。
4. **只管嘴炮不追责**：30 天、90 天后到底谁说准了、谁坑了人全无记录；更可怕的是**“75% 胜率悖论”**——明明跟着纪律做单胜率高达 75%，却因为一两笔听消息/卖飞追高的冲动单把整年利润全吐回去。

---

## Seat Zero v2.0 的硬核解法：4 阶段隔离投资蜂群

Seat Zero **不是**算命荐股机器人，也刻意**永不接入实盘下单 API**。它是一套本地优先的**个人投资决策治理引擎**，用严格 4 阶段流程把情绪、幻觉和瘫痪一起锁死：

```text
Phase 0 · 确定性事实底座 + 行为体检 + 贝叶斯动态权重
  ├── 硬事实数据包（实时行情、20/50/200 日均线、相对量能 RVOL、SEC EDGAR 扣 SBC 真实自由现金流）
  ├── 5 项个人行为防坑红灯（30 天卖飞追高 FOMO、深套 -40% 沉没成本、睡不着觉超仓预警）
  └── 动态实战权重（标的物种分权矩阵 × 顾问贝叶斯战绩乘数）
            │
            ▼
Phase 1 · 真·盲评物理隔离（1..N 号专家并发独立发言）
  ├── 价值守门 · 宏观周期 · 动量波段 · 不对称赔率 · 科技复利 ＋ 无限扩招自定义席位（#6、#7…）
  └── 各位专家互不可见彼此观点 —— 彻底粉碎回音室，保留真实分歧
            │
            ▼
Phase 2 · R 号独立红队打假官（事实核查 ＋ 1 轮硬熔断）
  ├── 专抓 P0 级数据幻觉 / 算术自相矛盾 / 无视 HIGH 级行为红灯
  ├── 提示 P1 级盲区与集体一致风险（不阻塞流程，直接呈送总指挥）
  └── 熔断铁律：MAX_REVISION_ROUNDS = 1（仅针对 P0 定向补证 1 轮，绝不陷入无休止烧 Token 扯皮）
            │
            ▼
Phase 3 · 0 号总指挥（15 年后的自己）三句拍板 ＋ 防瘫痪四档价格阶梯
  ├── 极简 3 句话定调：买（含仓位）/ 观望 / 不买 / 卖 ＋ 最硬的 1–2 个真相 ＋ 唯一可执行下一步
  └── 强制输出四档价格阶梯，专治红队唱空后的“空仓瘫痪”：
      [1] 甜点买区  ·  [2] 催化加仓触发线  ·  [3] 硬证伪止损线  ·  [4] 闲置现金机会成本
```

---

## v2.0 核心升级亮点

### 1. 真实行情判定的「顾问贝叶斯棒球卡」
每个顾问都从**5 次复盘实习期锁定（`1.00x`）**起步——防止某人靠一次蒙对就篡权接管投委会。满 5 次真实行情到期验真（`T+30` / `T+90`）后，系统结合方向准确率、**救命勋章**（提前拦下大坑）和**事实罚分**（被 R 号红队抓出 P0 幻觉），自动算出实时**贝叶斯表现乘数（`0.50x–1.50x`）**：

- 🏆 **金牌主力（`≥ 1.25x`）** — 在擅长赛道的有效发言权自动上调
- ✅ **稳健在线（`0.85x–1.24x`）** — 正常发挥、校准良好
- ⚠️ **黄牌观察（`0.70x–0.84x`）** — 近期失准，话语权自动收缩
- 🔴 **坐冷板凳（`< 0.70x`）** — 连续翻车，提示你体检或重写它的 Prompt

同时**零否决权铁律绝不松动**：哪怕 1 号价值守门人拿了 `1.50x` 金牌，在“高成长 AI 科技股”席位上否决权依然死锁 `0.0%`（只做财务/稀释排雷提示，绝不乱砍复利牛股）。

### 2. 无限扩招 `1..N` 私人专属席位
除默认 5 位经典流派顾问 ＋ 0 号总指挥 ＋ R 号红队外，你随时可以在网页端或 MCP 招募 **6 号、7 号、8 号……**（如“半导体供应链专家”、“港股红利派”、“期权波动率风控”或你最钦佩的导师方法论）。全部自定义 Prompt 独立落在 `SEAT_ZERO_DATA_DIR/advisors/custom/`，权重自动最大余数归一化到 `100.0%`，且物理隔离绝不误传 Git。

### 3. 事后归因体检：一针捅破「75% 胜率悖论」
每笔交易打上真实决策来源标签（`投委会纪律单` / `独立判断` / `听消息小道` / `卖飞追高 FOMO`）。系统自动拆账对比各来源的真实胜率与盈亏贡献——让你一眼看穿：**明明按投委会纪律做单胜率超过 75%，却被两笔手痒跟风的 FOMO/消息单一把干回解放前。**

---

## 一眼看懂升级跨度

| 核心能力 | 单窗直接问 AI | Seat Zero `v1.1` | **Seat Zero `v2.0`** |
|---|---|---|---|
| **防回音室隔离机制** | 无（同上下文自说自话） | 两阶段 5 顾问盲评 | **4 阶段物理隔离蜂群（支持 `1..N` 无限扩招）** |
| **反幻觉与财务打假** | 无（礼貌顺着你说） | 需人工自行核价核财报 | **R 号独立红队打假 ＋ P0 最多 1 轮硬熔断** |
| **防空仓瘫痪抓手** | 泛泛而谈“逢低分批” | 纯文字三句话拍板 | **强制输出防瘫痪四档价格阶梯（买区/催化/止损/现金成本）** |
| **事后追责与权重进化** | 聊完即忘、零记账 | 静态胜率统计 | **贝叶斯棒球卡（`0.50x–1.50x` ＋ 5 局实习锁）** |
| **个人行为漏钱诊断** | 无 | 买前 5 项行为红灯 | **买前 5 项红灯 ＋ 事后「75% 胜率悖论」来源归因** |
| **AI 编码助手闭环** | 手动复制粘贴 | 9 个 MCP 工具 | **12 个 MCP 工具（新增蜂群预检 / 棒球卡 / 席位扩招）** |

---

## 中文界面全览

| 贝叶斯顾问棒球卡与动态实战权重 | 真实行情追踪、红队批注与四档阶梯 |
|---|---|
| ![顾问棒球卡](assets/preview-scorecards-zh.png) | ![决策追踪与复盘](assets/preview-debates-zh.png) |

<details open>
<summary><strong>投资组合总览、弹药分层与「75% 胜率悖论」事后归因</strong></summary>
<br />

![中文总览驾驶舱](assets/preview-overview-zh.png)

</details>

---

## 30 秒快速上手

### 方式 A：免安装浏览器直玩（推荐先看红队抓假）
- **[直击 R 号红队当场抓出 P0 造假 →](https://jeffkk23.github.io/seat-zero/?lang=zh&page=swarm)**
- **[打开完整中文总览驾驶舱 →](https://jeffkk23.github.io/seat-zero/?lang=zh)**

顶部一键切换 3 套剧本：**硅谷工程师·卖飞 FOMO 追高党（$268K）**、**深套怕结算党（$92K）**、**现金过剩保守派（$420K）**。

### 方式 B：本机 10 秒跑起来（Node.js 18+ · 零依赖无需 `npm install`）

```bash
git clone https://github.com/jeffkk23/seat-zero.git
cd seat-zero

# 1) 纯内存演示模式（不改动硬盘任何文件）
npm run demo

# 2) 启动你自己的私有决策舱（支持盈透 / 嘉信 / 通用 CSV 一键导入）
export SEAT_ZERO_DATA_DIR="$HOME/.seat-zero-private"
npm start
```

### 方式 C：直连 Claude Code / Cursor / Codex（$0 额外 API 费）

把下面配置贴进你的 MCP 设置，并把 [`skills/seat-zero/SKILL.md`](skills/seat-zero/SKILL.md) 放进 Agent 的 Skills 目录。直接复用你已有的订阅跑完整 4 阶段隔离蜂群，**零额外 API 账单**：

```json
{
  "mcpServers": {
    "seat-zero": {
      "command": "node",
      "args": ["/你的绝对路径/seat-zero/mcp-server.js"],
      "env": {
        "SEAT_ZERO_DATA_DIR": "/你的私有数据目录"
      }
    }
  }
}
```

> 网页端同样支持直连本机 **Ollama / LM Studio** 或任意 HTTPS OpenAI 兼容接口。

---

## 硬核技术规格（按需展开）

<details>
<summary><strong>12 个内置 MCP 工具全清单（JSON-RPC 2.0 stdio）</strong></summary>

| # | 工具名 | 核心职责 |
|---|---|---|
| 1 | `get_portfolio_summary` | 拉取多市场实时估值、现金弹药分层、风险仓位、事后来源归因、投委会胜率与顾问棒球卡 |
| 2 | `get_advisors` | 读取 0 号总指挥、1..N 号专家席位、R 号红队、四类标的权重矩阵与贝叶斯实战权重 |
| 3 | `get_fact_pack` | 获取实时报价、52 周回撤、20/50/200 日均线、20 日相对量能、趋势状态、已有持仓及可选 SEC 财报 |
| 4 | `get_sec_fundamentals` | 纯 Node 直查美国 SEC EDGAR XBRL 审计年报（营收、经营现金流、CapEx、FCF、SBC 稀释、真实自由现金流与现金） |
| 5 | `check_behavioral_guardrails` | 对照你真实交易记录跑 5 项行为体检（30 天卖飞 FOMO、深套 -40% 沉没成本、单票超仓睡不好与历史教训） |
| 6 | `run_swarm_preflight` | 一键打包 Phase 0–3 蜂群底座（事实包＋行为体检＋顾问含红队＋有效权重＋基准红队与四档价格阶梯） |
| 7 | `log_committee_decision` | 持久化完整 4 阶段蜂群裁决、`red_team` 红队审计、四档 `price_ladder` 与 `1..N` 席位观点 |
| 8 | `grade_committee_decision` | 按真实行情给历史决策打分（对/错/中性，含逐席 `direction`/`lifesaver`/`fact_penalty`）并刷新棒球卡 |
| 9 | `get_advisor_scorecards` | 计算所有席位贝叶斯棒球卡（`n/5` 实习进度、`0.50x–1.50x` 乘数与星级）及四类赛道有效权重 |
| 10 | `manage_advisor_seat` | 列出 / 新增扩招（自动分配 `#6`、`#7`…）/ 修改 / 重置 / 删除自定义席位（内置 `#0–#5` 与 R 号禁止删除） |
| 11 | `record_trade` | 写入多币种买入/部分卖出/清仓流水，强制绑定 `decision_source` 归因标签并自动时间戳备份 |
| 12 | `add_knowhow` | 沉淀或升级你的个人投资 Know-How 原则库（`seed` → `validated` → `core` → `revised`） |

</details>

<details>
<summary><strong>本地 HTTP API 完整路由表</strong></summary>

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/api/health` | 服务版本号（`2.0.0`）、演示/私有模式、数据目录及可选 `.xlsx` 状态 |
| `GET` | `/api/dashboard` | 完整面板数据（含实时估值、弹药分层、投委会历史、事后归因与棒球卡，`?force=1` 强刷行情） |
| `GET` | `/api/scorecards` | 贝叶斯顾问棒球卡、四类赛道实战有效权重与事后归因统计 |
| `GET` | `/api/advisors` | 读取全量席位（`#0`、`#1..#N`、`R`）、基准矩阵与实时棒球卡 |
| `POST` | `/api/advisors` | 保存自定义提示词或扩招新专家席位（`#6`、`#7`…） |
| `POST` | `/api/advisors/reset` | 将被修改过的内置席位一键还原为默认模板 |
| `DELETE` / `POST` | `/api/advisors/:id` · `/api/advisors/delete` | 删除自定义扩招席位（内置席位受保护拒绝删除） |
| `GET` | `/api/fact-pack` | 获取标的确定性硬事实数据包（`?symbol=NVDA&sec=1`） |
| `GET` | `/api/sec-facts` | 直查美股 SEC EDGAR XBRL 审计年报（`?symbol=NVDA`） |
| `GET` | `/api/guardrails` | 跑 5 项个人行为金融预检（`?symbol=NVDA&amount_usd=15000`） |
| `POST` | `/api/committee/run` | 执行 4 阶段隔离蜂群（接真实大模型或离线确定性预检）并可选自动落盘 |
| `POST` | `/api/committee` | 写入由外部宿主 Agent（如 MCP）编排完成的蜂群决策记录 |
| `POST` | `/api/committee/review` | 对历史决策复盘打分（支持 `seat_grades` 逐席明细）并重算贝叶斯棒球卡 |
| `POST` | `/api/trade` · `/api/cashflow` | 记录多币种交易（含 `decision_source`）与出入金流水 |
| `POST` / `GET` | `/api/import/csv` · `/api/import/template` | 一键导入盈透/嘉信/通用 CSV 持仓及下载标准模板 |
| `POST` | `/api/position/rules` | 调整单票赛道分类、止损止盈线、复盘到期日或决策来源标签 |
| `POST` | `/api/knowhow` · `/api/knowhow/delete` | 维护个人 Know-How 经验法则库 |
| `GET` | `/api/presets` · `POST` `/api/preset/load` | 查询或切换内置 3 套演示剧本 |
| `GET` | `/api/export` | 导出 UTF-8 CSV 全量账本包（若安装了可选依赖 `xlsx` 则导出 6 表 Excel） |

</details>

<details>
<summary><strong>贝叶斯乘数数学公式与精确 100.0% 归一化</strong></summary>

每次真实行情复盘对参会顾问按三项客观指标记分：

- **方向得分（`direction`）**：`-2` 到 `+2`（方向判断准确度与强弱）
- **救命勋章（`lifesaver`）**：`+1`（关键时刻拦下高概率大坑）
- **事实罚分（`fact_penalty`）**：`-1`（被 R 号红队或事后验真抓出 P0 级事实幻觉）

设某顾问累计参评 `n` 局，总分 `S = Σ(direction + lifesaver + fact_penalty)`：

1. **5 局实习期锁定**：当 `n < 5` 时，乘数严格锁定为 `M = 1.00`（`probation` 档），彻底杜绝一两笔运气单带偏整个投委会。
2. **贝叶斯收缩乘数（`n ≥ 5`，先验强度 `PRIOR_N = 5`）**：
   ```text
   bayesian_avg = S / (n + 5)
   M = clamp(0.50, 1.50, round(1.00 + 0.35 × bayesian_avg, 2))
   ```
3. **四档评级映射**：
   - `M ≥ 1.25` → 🏆 **金牌主力（Gold）**
   - `0.85 ≤ M < 1.25` → ✅ **稳健在线（Active）**
   - `0.70 ≤ M < 0.85` → ⚠️ **黄牌观察（Yellow）**
   - `M < 0.70` → 🔴 **坐冷板凳（Benched）**
4. **最大余数法精确归一化**：
   - 任意赛道 `d` 上，每位专家席位 `i` 的未归一化权重为 `raw_i = base_weight(d, i) × M_i`。
   - 凡 `base_weight = 0` 的禁否决席位永久锁死 **`0.0%`**。
   - 其余正权重席位按 `0.1%` 步长执行最大余数法分配，无论你扩招到多少位自定义顾问，有效权重之和严格等于 **`100.0%`**。

</details>

<details>
<summary><strong>SEC EDGAR XBRL 真实自由现金流与可选本地双模型 10-K 扫雷器</strong></summary>

- **内置纯 Node SEC XBRL 客户端**（`lib/quotes.js`）：零依赖直连美国证监会官方 `companyfacts` 接口，拉取多年审计**营收、经营现金流、CapEx、自由现金流、股权激励（SBC）、扣除 SBC 后的真实自由现金流（`Real FCF = FCF − SBC`）及现金与短期投资**——让顾问无法拿“美化后的非 GAAP 现金流”糊弄你。
- **可选本地 10-K/20-F 原文反幻觉扫描器**（[`modules/sec-radar/`](modules/sec-radar/README.md)）：纯 Python 标准库，拉取年报原始文本摘录 ＋ 本地双模型空头对质 ＋ Python 原文引文子串硬核验，适合本地显卡或 Mac Studio 进阶玩家。

</details>

---

## 安全、隐私与工程底线

- **零第三方硬依赖** — 原生支持 Node.js `18` / `20` / `22`（CI 矩阵全绿通过）。
- **44 项对抗与回归自动化测试全覆盖（`npm test`）** — 覆盖多币种加解密防串台、贝叶斯实习锁与精确 `100.0%` 归一化、4 阶段隔离蜂群与 `MAX_REVISION_ROUNDS = 1` 硬熔断、`1..N` 自定义席位防路径穿越、75% 胜率悖论归因、12 工具 MCP JSON-RPC 合规、并发写入串行锁、CSRF/SSRF 防护及私有目录零泄露红线。
- **物理级公私隔离** — 每次写盘前自动原子时间戳备份；私人持仓与自定义 Prompt 全量留在 `SEAT_ZERO_DATA_DIR`，永不污染开源仓库。
- **坚持人在回路（Human-in-the-Loop）** — Seat Zero 刻意**永不接入任何券商自动下单 API**。

---

## 免责声明

本项目为开源个人投资决策治理与复盘工具（[MIT 协议](LICENSE)），**不构成任何投资建议**。一切交易决策及盈亏风险均由使用者本人承担。

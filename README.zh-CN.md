<div align="center">

<img src="public/favicon.svg" width="56" height="56" alt="Seat Zero" />

# Seat Zero · 零号席位｜个人 AI 投资决策驾驶舱 & 行为防坑 MCP

**让「15 年后的自己（0 号总指挥）」＋ 5 位真正隔离辩论的互斥 AI 顾问替你把关，直连 Claude Code / Cursor / Codex 零额外 API 费，并按真实行情自动追责打分。**

GitHub 上绝大多数 AI 炒股项目都在让 5 个 Agent 预测明天涨停——既烧 API 钱，又猜完不认账。<br />
**Seat Zero 反过来做：** 纯本地、瑞士私行极简风的个人投资决策治理舱 ＋ **9 工具行为防坑 MCP 中间件**——专治卖飞 FOMO 追高、深套怕结算和仓位睡不着觉；采用**真·两阶段隔离辩论**（5 位顾问互不可见独立发言 → 0 号总指挥按动态权重终裁）；每次拍板自动追踪决策后真实行情涨跌，到期亮灯打分验真。

**零第三方硬依赖（仅需 Node.js 18+） · 9 工具 MCP 闭环 · CSV 一键导入 · 私人提示词 100% 物理隔离。**

[English](README.md) · [简体中文](README.zh-CN.md) · 姊妹项目：[Agent Ledger](https://github.com/jeffkk23/agent-ledger) · [Agent Office](https://github.com/jeffkk23/agent-office)

[![零安装在线预览](https://img.shields.io/badge/免安装在线试玩-立即体验_Live_Demo-10b981?style=flat-square)](https://jeffkk23.github.io/seat-zero/)
[![CI](https://github.com/jeffkk23/seat-zero/actions/workflows/ci.yml/badge.svg)](https://github.com/jeffkk23/seat-zero/actions/workflows/ci.yml)
[![零依赖](https://img.shields.io/badge/零硬依赖-仅需_Node.js_18%2B-0b1220?style=flat-square)](#10-秒快速上手)
[![MCP 9 工具](https://img.shields.io/badge/MCP_直连-9_个完整闭环工具-1d4ed8?style=flat-square)](#零额外-api-费9-工具-mcp-直连)
[![License: MIT](https://img.shields.io/badge/开源协议-MIT-334155?style=flat-square)](LICENSE)

<br />

<img src="assets/preview-overview-zh.png" alt="Seat Zero 瑞士私行极简中文总览驾驶舱" width="100%" />

</div>

---

## 为什么做 Seat Zero

市面上几乎所有多 Agent 炒股开源项目都逃不过三个硬伤：

1. **单脑回音室 ＋ 和稀泥**：让一个模型在单次对话里自言自语演 5 个角色，或者把保守价值派和激进波段派简单取平均，最后要么满嘴废话，要么风控一票否决“啥成长股都喊别买”。
2. **不管人的心理死穴**：散户亏钱很少是因为少看了一份研报，真正致命的是**卖飞后心痒追高（FOMO）**、**短线套牢后悄悄洗脑成“长线价值投资”（怕结算）**、以及**仓位重到半夜刷盘睡不着**。
3. **只管嘴炮不追责，还狂烧 API 钱**：跑一次几十轮调用烧掉好几美金，猜错了拍拍屁股就忘，根本不知道哪个顾问真准、哪个在瞎扯。

**Seat Zero（v1.1.0）的核心解法：**

- **真·两阶段隔离辩论 ＋ 动态分权矩阵**：接真实大模型时，1–5 号互斥顾问**并发盲审（互不可见彼此观点）**，彻底打破同源回音室；随后由 0 号总指挥按标的物种分配否决权（例：买高成长 AI 科技股时，1 号保守价值派 **0% 否决权**，只作财务排雷提示），跑完 5 项个人行为体检后，只给 **极简 3 句话拍板**。
- **$0 额外 API 成本（9 工具全闭环 MCP）**：直接复用你已订阅的 **Claude Code / Cursor / Codex / Antigravity**——自动拉全球多市场行情（美股 / 港股 `.HK` / A 股 `.SS/.SZ` / 加密）、直查 **SEC EDGAR XBRL 扣减 SBC 真实自由现金流**、扫描你真实交易记录拦截卖飞 FOMO 与超仓红灯、落盘决策并事后打分。
- **决策后行情自动追踪 ＋ 到期催复盘**：每条历史决策自动对比当前现价算出 **`决策后涨跌 %`**，到达 30/90 天复盘窗口自动亮出 **`到期催复盘`** 徽章，按规范 `seat_id` 实时刷新 **总指挥胜率** 与 **最准顾问排行榜**（中英切换零分裂）。
- **30 秒上手（CSV 一键导入 ＋ 私有提示词物理隔离）**：支持盈透 / 嘉信 / 通用 CSV 一键导入持仓；网页端支持一键替换私有顾问 Prompt 与「3 分钟定制 0 号总指挥」，全部落在 `SEAT_ZERO_DATA_DIR/advisors/custom/`，打包脚本物理锁死绝不泄露任何私密内容。

---

## 中文界面预览

| 决策后自动行情追踪与事后追责 | 可自定义提示词的 1+5 顾问驾驶舱 |
|---|---|
| ![投资讨论与追责](assets/preview-debates-zh.png) | ![顾问驾驶舱](assets/preview-advisors-zh.png) |

---

## 10 秒快速上手

### 方式 1：免安装离线试玩（内置 3 套中英双语模拟剧本）

直接点开 **[在线互动 Demo](https://jeffkk23.github.io/seat-zero/)**（或本地打开 [`docs/index.html`](docs/index.html)），顶部一键切换 3 套剧本——**硅谷工程师·卖飞 FOMO 追高党（$268K）**、**深套怕结算党（$92K）**、**现金过剩保守派（$420K）**，零安装体验行为预检、CSV 导入、编辑提示词与复盘打分全流程。

### 方式 2：本机一键启动（仅需 Node.js >= 18，无需 `npm install`）

```bash
git clone https://github.com/jeffkk23/seat-zero.git
cd seat-zero

# 纯内存演示模式（不改硬盘任何文件）
node server.js --demo

# 或挂载你自己的私有数据目录（公私物理隔离）
SEAT_ZERO_DATA_DIR="$HOME/.seat-zero-private" node server.js --port 8795
```

---

## 零额外 API 费：9 工具 MCP 直连

把下面配置贴进 Claude Code / Cursor / Codex 的 MCP 设置，并安装 [`skills/seat-zero/SKILL.md`](skills/seat-zero/SKILL.md)：

```json
{
  "mcpServers": {
    "seat-zero": {
      "command": "node",
      "args": ["/你的路径/seat-zero/mcp-server.js"],
      "env": {
        "SEAT_ZERO_DATA_DIR": "/你的私有数据路径"
      }
    }
  }
}
```

内置 9 个完整闭环工具：`get_portfolio_summary`（含实时行情）、`get_advisors`、`get_fact_pack`、`get_sec_fundamentals`（纯 Node 直查 SEC XBRL 真实自由现金流）、`check_behavioral_guardrails`（5 项行为红灯体检）、`log_committee_decision`、`grade_committee_decision`、`record_trade`、`add_knowhow`。

---

## 架构与安全保障

- **20 项破坏式自动化测试全覆盖**（`npm test`）：覆盖加密多币种防串台、部分卖出精确盈亏、余额不足买单与超额卖出硬拦截、并发写入串行锁零丢数、出入金锁定汇率、无期初本金防假暴赚、港/A/美股多市场映射、两阶段真隔离 6 次 LLM 调用验真、JSON-RPC 2.0 通知静默合规、CSRF/SSRF 拦截、以及私有提示词打包零泄露红线。
- **可选进阶 SEC 10-K 原文反幻觉扫描器**：[`modules/sec-radar/sec_radar_engine.py`](modules/sec-radar/sec_radar_engine.py)（纯 Python 标准库，拉取 SEC 10-K/20-F 真实文本摘录 ＋ 本地双模型空头对质 ＋ Python 原文引文子串硬核验）。

---

## 免责声明

本项目为开源个人决策治理与复盘工具（MIT 协议），**不构成任何投资建议**，且刻意**永不接入实盘自动下单 API**。一切交易判断与盈亏责任均由使用者本人承担。

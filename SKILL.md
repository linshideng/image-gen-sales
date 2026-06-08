---
name: image-gen-sales
description: "面向美团销售、BD、KA 和销售管理者的通用制图/图片生成 Skill。凡是与销售、BD、KA、经营管理相关的制图需求均可使用，包括但不限于：销售漏斗、区域作战地图/商圈热力图、商机阶段门控、Account Plan、客户旅程、客户分层/象限图、战略屋、业务主流程、鱼骨归因、经营看板、指标因果链、商家谈判图、利润测算图、组品定价分析图、BD拜访材料、招商方案图、团购说服图、销售汇报配图、经营分析图等。触发词：销售漏斗、商圈热力图、区域作战地图、阶段门控、商机推进、Account Plan、大客户作战路线图、客户旅程图、客户分层图、象限图、战略屋、业务作战地图、鱼骨图、归因图、经营看板、数据看板、指标因果链、Metrics DAG、销售作战图、BD作战图、商家谈判图、谈商图、利润测算图、组品定价图、招商方案图、BD拜访材料、商家说服图、团购方案图、经营分析图。不适用于：餐饮营销物料（营销海报、KT板、展架、易拉宝、台卡、传单、朋友圈海报、短视频封面、小程序Banner、美食头图、五连图）、柱状/折线/饼图等精确数据图表、需要零文字错误的正式图、UI/前端页面设计。"
Tips：该 Skill 核心能力基于 image-gen-pro（from：xuguodong04），重点针对销售场景做了改造。

metadata:
  skillhub.creator: "wanghao55"
  skillhub.updater: "wanghao55"
  skillhub.version: "V2"
  skillhub.source: "ssh://git@git.sankuai.com/nibfe/skills-collection.git"
  skillhub.skill_id: "83688"
  skillhub.high_sensitive: "false"
---

# 销售经营生图（image-gen-sales）

> **IRON LAW：每次出图后必须用 image reader 看图质检。**
> 原因：强结构图和含文字图片容易出现错字、幽灵文字、箭头错误或框线错乱，未质检不能交付。

把销售经营文案、销售复盘材料或管理思路变成一张图。后端使用既有内部代理 `POST /v1/responses`，模型 `gpt-5.5`，生图工具 `image_generation`。

## 核心工作流

一个入口脚本 `scripts/imagegen.mjs`，两种模式：

```bash
# 两阶段（默认）——先让 gpt-5.5 按场景扩写成精确英文提示词，再生图
node scripts/imagegen.mjs --task "解释 RAG 的检索增强流程" --scene tech-flow -o output/rag.png

# 单阶段——已有成熟提示词时直接生图
node scripts/imagegen.mjs --prompt "warm off-white poster, ..." --scene cover -o output/cover.png
```

执行步骤：

1. **定场景**：根据用户意图选 `--scene`。技术类可选 `architecture` / `tech-flow` / `product-flow`；销售经营类可选 `sales-funnel` / `geo-battle-map` / `stage-gate` / `account-plan` / `customer-journey` / `segmentation` / `strategy-house` / `business-process` / `fishbone` / `business-dashboard` / `metrics-dag` / `merchant-negotiation` / `profit-model` / `pricing-analysis` / `sales-proposal`。拿不准就不传，走通用预设。判定细则见 `references/scenes.md`。
2. **跑脚本**：优先两阶段（`--task`）。脚本自动套尺寸、背景倾向、系统提示词。扩写提示词保存为 `{name}.prompt.txt` 供复盘。
3. **看结构化输出**：stdout JSON 会包含 `success`、`output`、`backend`、`model`、`scene`、`size`、`final_prompt`、`needs_text_check`、`high_risk` 等字段。
4. **质检**：用 image reader 打开产物逐字核对（文字、框线、构图、风格）。详见 `references/quality-check.md`。
5. **不满意就重生成或改提示词**：同提示词重跑常常就对了；或按 quality-check 改提示词。

### 产物路径约定

- 默认输出目录是 `output/`，该目录不入库。
- 不传 `-o/--output` 时，脚本自动生成 `output/<scene>-<timestamp>.png`。
- 传裸文件名（如 `-o funnel.png`）时，脚本自动改为 `output/funnel.png`。
- 只有明确要放到其他目录时，才传带目录的路径（如 `-o reports/funnel.png` 或绝对路径）。

### 交付前检查清单

- [ ] 已用 image reader 看图，文字逐字正确
- [ ] 强结构图已确认框线/箭头方向
- [ ] 若降级了，已告知用户原因和效果差异
- [ ] 产物路径正确、文件存在

## 场景速查

| 场景 | 用途 | 默认尺寸 | 强结构 |
|---|---|---:|---|
| `logo` | LOGO / 图标 | 1024x1024 | 否 |
| `cover` | 封面图 / 海报 | 1824x1024 | 否 |
| `infographic` | 信息图 | 1536x1024 | 否 |
| `concept` | 概念图 / 知识讲解图 | 1024x1024 | 否 |
| `architecture` | 技术架构图 | 1536x1024 | 是 |
| `tech-flow` | 技术流程图 | 1024x1536 | 是 |
| `product-flow` | 产品流程图 | 1536x1024 | 是 |
| `sales-funnel` | 销售漏斗图 | 1536x1024 | 是 |
| `geo-battle-map` | 区域作战地图 / 商圈热力图 | 1536x1024 | 是 |
| `stage-gate` | 商机推进漏斗 / 阶段门控 | 1536x1024 | 是 |
| `account-plan` | Account Plan 一页图 | 1536x1024 | 是 |
| `customer-journey` | 客户旅程图 | 1536x1024 | 是 |
| `segmentation` | 客户分层图 / 象限图 | 1536x1024 | 是 |
| `strategy-house` | 业务作战地图 / 战略屋 | 1536x1024 | 是 |
| `business-process` | 高阶业务主流程图 | 1536x1024 | 是 |
| `fishbone` | 因果 / 归因鱼骨图 | 1536x1024 | 是 |
| `business-dashboard` | 数据看板 / 经营分析图 | 1536x1024 | 是 |
| `metrics-dag` | 经营仪表盘逻辑图 / 指标因果链 | 1536x1024 | 是 |
| `merchant-negotiation` | 商家谈判图 / 谈商图 | 1536x1024 | 是 |
| `profit-model` | 利润测算图 | 1536x1024 | 是 |
| `pricing-analysis` | 组品定价分析图 | 1536x1024 | 是 |
| `sales-proposal` | 招商方案图 / BD拜访材料 / 团购说服图 | 1536x1024 | 是 |
| `claude-cover` | Claude.com 风格封面 / 信息卡片 | 1824x1024 | 是 |

`--list-scenes` 可随时查最新列表。尺寸可 `--size WxH` 覆盖（自动归一到被 16 整除，范围 1024-4096）。

**方向规则**：默认横版。只有目标明确是手机阅读（公众号/抖音/小红书/朋友圈）才用纵版。

## 强结构图注意

技术架构图/流程图、销售经营作战图这类强结构图默认也用 `image_generation` 生成，优点是图好看、风格统一。但扩散式生图不保证文字逐字正确。

判断口诀：**要好看 → image_generation；要文字一个不能错 → Mermaid/drawio。**

## Gotchas

- 中文多字标签仍可能出现字形错误，强结构图尽量用 2-4 字短标签。
- 销售经营图不要套工程图逻辑。优先表达“人、钱、资源、决策、商机、指标”的流动和卡点。
- 内部代理可能超时或限流；脚本失败时会保存 `.prompt.txt`，可稍后重试。
- 扩写阶段对抽象概念效果好，对“精确复制用户给的文字列表”不如直接单阶段传 `--prompt` 可靠。
- 小于 `1024x1024` 的尺寸会被自动放大到代理支持的下限；`--size 1600x900` 会被自动纠正为 `1600x1024`。
- `--background transparent` 作为旧参数兼容保留；Responses 模式下透明背景主要靠 prompt 约束，脚本会自动尝试用 `scripts/remove-bg.py` 去除浅色/棋盘格背景。

## 代理配置

当前脚本内置既有代理配置：

- 代理基础 URL：`http://10.15.212.158:8080/v1`
- 端点：`POST /v1/responses`
- 模型：`gpt-5.5`
- 图像工具：`{"type":"image_generation","action":"generate"}`

Skill 侧只持有代理路由 token；上游 API Key 保留在代理服务中，不在本仓库配置。

## 视觉风格体系（HTML 兜底方案）

HTML+SVG 截图方案支持 6 种预设风格 + 1 通用兜底，通过 `--style` 参数切换：

| 风格 key | 名称 | 适用场景 | 适合打印 |
|---|---|---|---|
| `consulting` | 咨询智库风 | B2B大客户/高层汇报（麦肯锡/BCG风） | ✅ |
| `bauhaus` | 包豪斯几何风 | 设计敏感型客户（康定斯基/Dieter Rams） | ✅ |
| `dark-tech` | SaaS深色科技风 | 技术产品/开发者/IT决策者（Vercel/Linear/Stripe） | ❌ |
| `sketch` | 手绘故事板风 | 关系型销售/破冰/培训（Design Sprint/XPLANE） | ✅ |
| `zen-oriental` | 极简东方风 | 金融/保险/高端服务业（原研哉/故宫文创） | ✅ |
| `data-dashboard` | 动态数据风 | 销售漏斗/业绩复盘/数据驱动管理（Tableau/Notion） | ✅ |
| `generic` | 通用明亮风 | 中性场景、通用打印 | ✅ |

**默认风格：`consulting`**（明亮、清晰、适合打印和高层汇报）

用法示例：

```bash
# 使用默认 consulting 风格
node scripts/html-gen.mjs --task "11月经营分析" --scene business-dashboard -o output/business-dashboard.png

# 指定包豪斯几何风
node scripts/html-gen.mjs --task "11月经营分析" --scene business-dashboard --style bauhaus -o output/business-dashboard-bauhaus.png

# 列出所有可用风格
node scripts/html-gen.mjs --list-styles
```

**风格选择建议**：
- 不确定时不传 `--style`，默认 consulting 足够专业
- 汇报/经营分析 → `consulting` 或 `data-dashboard`
- 技术方案讲解 → `dark-tech` 或 `bauhaus`
- 培训/破冰/轻松场合 → `sketch`
- 金融/高端客户 → `zen-oriental`

## 失败兜底

```
Responses 代理调用失败？
  ├─ 强结构图 → HTML+SVG 截图（html-gen.mjs）→ 失败则保存 .prompt.txt
  └─ 非结构图 → 保存 .prompt.txt，稍后重试或改用其它生图工具
```

- **HTML+SVG 截图**：`node scripts/html-gen.mjs --task "..." --scene xxx --style consulting -o output/result.png`。文字 100% 正确，布局可控，适合信息图/架构图/流程图。
- **保存提示词**：`.prompt.txt` + exit code 2，便于人工复盘或换工具重试。

## 参考文件

- `references/scenes.md`：场景的判定与表达要点
- `references/visual-prompt-playbook.md`：提示词方法论与博客视觉风
- `references/quality-check.md`：质检清单、重生成策略
- `references/setup-and-keys.md`：代理配置说明
- `scripts/imagegen.mjs`：入口脚本（两阶段 / 单阶段）
- `scripts/html-gen.mjs`：HTML+SVG 兜底入口
- `scripts/scene-presets.mjs`：场景预设（尺寸/背景/系统提示词）
- `scripts/lib.mjs`：共享工具（代理请求 / 文本解析 / 生图落盘）

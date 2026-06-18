# image-gen-sales

销售经营图生成工具：把销售复盘、BD 作战、KA 管理、经营分析等文案或成熟提示词变成 PNG 图片。
支持 **OpenAI GPT Image 2** 和 **Seedance 2.0** 多后端。

## 概述

面向电商销售、BD、KA 和销售管理者，覆盖销售漏斗、区域作战地图/商圈热力图、商机阶段门控、Account Plan、客户旅程、客户分层/象限图、战略屋、业务主流程、鱼骨归因、经营看板、指标因果链、商家谈判、利润测算、组品定价、招商/团购说服等销售经营图。

默认两阶段生成：

1. 用大模型（OpenAI GPT 系列）扩写英文视觉提示词。
2. 用后端生图 API（GPT Image 2 / Seedance 2.0）生成 PNG。

## 项目结构

```text
.
├── SKILL.md
├── README.md
├── scripts/
│   ├── imagegen.mjs             # 主入口脚本（两阶段/单阶段生图）
│   ├── lib.mjs                  # 共享库（多后端请求、文本/图片解析、落盘）
│   ├── scene-presets.mjs        # 场景预设（尺寸/背景/系统提示词/负约束）
│   ├── html-gen.mjs             # HTML+SVG 兜底入口
│   ├── html-templates.mjs       # HTML 模板提示词
│   ├── html-to-png.mjs          # HTML → PNG 截图
│   └── remove-bg.py             # 去背景工具（Python）
├── references/
│   ├── scenes.md
│   ├── visual-prompt-playbook.md
│   ├── quality-check.md
│   └── setup-and-keys.md        # 多后端配置说明
├── tests/
│   ├── html-templates.test.mjs
│   ├── lib-responses.test.mjs
│   └── scene-presets.test.mjs
└── output/                       # 生成产物目录（.gitignore 已忽略）
```

## 快速开始

前置条件：

- Node.js 18+
- 至少配置一个后端 API Key

```bash
# 配置 OpenAI（默认）
export OPENAI_API_KEY="sk-..."
export IMAGE_BACKEND="openai"

# 两阶段：销售经营内容扩写提示词 + 生图
node scripts/imagegen.mjs --task "画一个销售商机推进阶段门控图" --scene stage-gate -o output/stage-gate.png

# 单阶段：已有成熟提示词，直接生图
node scripts/imagegen.mjs --prompt "A sales funnel diagram..." --scene sales-funnel -o output/funnel.png

# 查看所有场景
node scripts/imagegen.mjs --list-scenes
```

### Seedance 2.0 配置

```bash
export SEEDANCE_API_KEY="your-seedance-key"
export SEEDANCE_BASE_URL="https://api.seedance.ai/v1"  # 按实际地址调整
export IMAGE_BACKEND="seedance"
```

## 产物目录

生成产物统一放在 `output/`，该目录已被 `.gitignore` 排除。

- 不传 `-o/--output`：脚本自动生成 `output/<scene>-<timestamp>.png`。
- 传裸文件名，如 `-o funnel.png`：脚本会自动改为 `output/funnel.png`。
- 传带目录路径，如 `-o reports/funnel.png` 或 `-o /tmp/funnel.png`：按显式路径输出。

## 关键设计

- **多后端架构**：通过 `IMAGE_BACKEND` 环境变量选择后端（openai/seedance），各后端独立配置 API Key 和 Base URL。
- **两阶段生成**：用户输入 → 大模型扩写提示词 → 生图 API 出图。扩写结果保存为 `{name}.prompt.txt`。
- **场景化预设**：每个场景独立定义尺寸、背景倾向、系统提示词、负约束。尺寸会归一到后端支持的范围。
- **失败兜底**：API 失败时保存 `.prompt.txt`；强结构图可改走 `html-gen.mjs` 生成 HTML 后截图。
- **质检优先**：强结构图必须核对文字、箭头、框线和阅读顺序。

## 运行测试

```bash
node --test tests/*.test.mjs
node scripts/imagegen.mjs --list-scenes
node scripts/html-gen.mjs --check
```

## 作者

linshideng (wangxiaohai03)

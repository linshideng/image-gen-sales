#!/usr/bin/env node
/**
 * 销售经营生图入口（gpt-5.5 Responses image_generation via internal proxy）
 *
 * 两种工作模式：
 *
 * 1) 单阶段（已有成熟提示词时）：直接把提示词喂给 Responses image_generation。
 *      node imagegen.mjs --prompt "a warm off-white poster ..." -o output/cover.png --size 1824x1024
 *      node imagegen.mjs --prompt-file prompt.txt -o output/cover.png --scene cover
 *
 * 2) 两阶段（输入是粗糙意图/一句文案/一段文档时）：
 *    先用 gpt-5.5 按场景把意图扩写成精确英文提示词，再生图。
 *      node imagegen.mjs --task "解释 RAG 的检索增强流程" -o output/rag.png --scene tech-flow
 *      node imagegen.mjs --task-file brief.md -o output/brief.png --scene infographic
 *
 * --scene 决定默认尺寸、默认背景、以及两阶段时给 gpt-5.5 的系统提示词。
 *   可选：logo | cover | infographic | concept | architecture | tech-flow | product-flow | claude-cover
 *   不传 --scene 时用通用预设。
 *
 * 环境变量（可选覆盖）：
 *   IMAGE_TIMEOUT
 */

import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import {
  log, normalizeSize, generateImage, writeFallbackPrompt, generateText, RESPONSES_MODEL, resolveOutputPath,
} from './lib.mjs';
import { getScene, listScenes, GENERIC_SYSTEM_PROMPT } from './scene-presets.mjs';

function parseArgs(argv) {
  const args = {
    prompt: '', promptFile: '',
    task: '', taskFile: '',
    output: '', scene: '', size: '',
    quality: 'high', background: '',
    context: '',
    timeout: parseInt(process.env.IMAGE_TIMEOUT || '600', 10),
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    switch (a) {
      case '--prompt': args.prompt = argv[++i] || ''; break;
      case '--prompt-file': args.promptFile = argv[++i] || ''; break;
      case '--task': args.task = argv[++i] || ''; break;
      case '--task-file': args.taskFile = argv[++i] || ''; break;
      case '--output': case '-o': args.output = argv[++i] || ''; break;
      case '--scene': args.scene = argv[++i] || ''; break;
      case '--size': args.size = argv[++i] || ''; break;
      case '--quality': args.quality = argv[++i] || 'auto'; break;
      case '--background': args.background = argv[++i] || ''; break;
      case '--context': args.context = argv[++i] || ''; break;
      case '--timeout': args.timeout = parseInt(argv[++i] || '180', 10); break;
      case '--list-scenes': printScenes(); process.exit(0); break;
      case '--help': case '-h': printHelp(); process.exit(0); break;
      default: break;
    }
  }
  return args;
}

function printScenes() {
  console.log('可用场景 (--scene):\n');
  for (const s of listScenes()) {
    const risk = s.highRisk ? '  ⚠️ 强结构图，文字精度要求高' : '';
    console.log(`  ${s.key.padEnd(14)} ${s.label.padEnd(16)} 默认 ${s.defaultSize}${risk}`);
  }
}

function printHelp() {
  console.log(`
销售经营生图入口 (gpt-5.5 Responses image_generation via internal proxy)

单阶段（已有提示词）:
  node imagegen.mjs --prompt "提示词" -o output/result.png [--scene cover] [--size 1824x1024]
  node imagegen.mjs --prompt-file prompt.txt -o output/result.png

两阶段（gpt-5.5 扩写提示词 → 生图）:
  node imagegen.mjs --task "意图描述" -o output/result.png --scene infographic
  node imagegen.mjs --task-file brief.md -o output/result.png --scene architecture

选项:
  --prompt / --prompt-file   直接使用的提示词（走单阶段）
  --task / --task-file       粗糙意图/文档（走两阶段，先 gpt-5.5 扩写）
  --output, -o               输出 PNG 路径（可选；裸文件名会自动放入 output/）
  --scene                    场景预设，决定默认尺寸/背景/系统提示词
  --size <WxH>               覆盖默认尺寸（如 1600x900，会自动归一到 1600x1024）
  --quality <high|low|auto>  质量（默认 high）
  --background <auto|white|transparent>  兼容旧参数；Responses 模式下主要由提示词控制背景
  --context <text>           两阶段时追加给 gpt-5.5 的额外上下文
  --timeout <seconds>        超时（默认 180）
  --list-scenes              列出所有场景
  --help, -h                 帮助

失败兜底: API 失败时自动保存 {name}.prompt.txt，exit code = 2。
`);
}

function readMaybeFile(inline, file) {
  if (file) {
    if (!fs.existsSync(file)) { log(`❌ 文件不存在: ${file}`); process.exit(1); }
    return fs.readFileSync(file, 'utf-8').trim();
  }
  // 支持 --task path/to.md 自动识别文件
  if (inline && inline.endsWith('.md') && fs.existsSync(inline)) {
    return fs.readFileSync(inline, 'utf-8').trim();
  }
  return inline.trim();
}

function cleanModelText(content) {
  content = content.trim();
  if (content.startsWith('```')) {
    content = content.replace(/^```\w*\n?/, '').replace(/\n?```$/, '').trim();
  }
  if (content.startsWith('"') && content.endsWith('"')) content = content.slice(1, -1);
  return content;
}

function removeLightBackground(outputPath) {
  const scriptPath = path.join(path.dirname(new URL(import.meta.url).pathname), 'remove-bg.py');
  try {
    execFileSync('python3', [scriptPath, outputPath, outputPath, '200'], { stdio: 'pipe' });
    log(`   透明背景后处理完成: ${outputPath}`);
    return true;
  } catch (err) {
    log(`⚠️  透明背景后处理失败，保留原图: ${err.message || String(err)}`);
    return false;
  }
}

/** 检测文本中是否含有 CJK 字符（中/日/韩），用于决定是否注入中文保留规则 */
function hasCJK(text) {
  return /[\u4e00-\u9fff\u3400-\u4dbf]/.test(text);
}

/** 根据 WxH 尺寸字符串判断方向 */
function getOrientation(size) {
  const m = /^(\d+)x(\d+)$/.exec(size || '');
  if (!m) return 'unknown';
  const w = Number(m[1]), h = Number(m[2]);
  if (w > h) return 'landscape';
  if (h > w) return 'portrait';
  return 'square';
}

/**
 * 组装最终系统提示词：在场景 systemPrompt 基础上动态注入：
 * 1. 画布尺寸与方向信息（让模型合理分配空间）
 * 2. 中文标签保留规则（当输入含中文时）
 */
function buildExpandSystemPrompt(scene, size, task) {
  let base = scene?.systemPrompt || GENERIC_SYSTEM_PROMPT;

  // 注入画布信息
  const orientation = getOrientation(size);
  const orientationHint = {
    landscape: 'IMPORTANT: The target canvas is LANDSCAPE (wider than tall)',
    portrait: 'IMPORTANT: The target canvas is PORTRAIT (taller than wide)',
    square: 'IMPORTANT: The target canvas is SQUARE',
    unknown: '',
  }[orientation];
  if (orientationHint) {
    base += `\n\n${orientationHint} at ${size} pixels. Design your layout accordingly — ` +
      (orientation === 'landscape'
        ? 'prefer horizontal flow, side-by-side columns, and wide visual hierarchy.'
        : orientation === 'portrait'
          ? 'prefer vertical flow, stacked sections, and tall visual hierarchy.'
          : 'balance all directions equally.');
  }

  // 中文保留规则：当用户输入含中文时，要求模型在 prompt 中保留中文标签原文
  if (hasCJK(task)) {
    base += '\n\n' +
      'LANGUAGE RULE: The user input contains Chinese text. ' +
      'When specifying text labels, headings, or captions to render in the image, ' +
      'KEEP THEM IN CHINESE as provided — do NOT translate Chinese terms/labels into English. ' +
      'You may write the rest of the prompt structure in English, but all visible text strings ' +
      'that will appear in the final image must remain in their original Chinese form.';
  }

  return base;
}

/** 返回 { prompt, usage } */
async function expandPromptWithResponses(task, scene, timeoutMs, size) {
  const systemPrompt = buildExpandSystemPrompt(scene, size, task);
  log(`阶段 1: 扩写提示词 (${RESPONSES_MODEL})${scene ? ` · 场景=${scene.label}` : ''}`);
  const { content, usage } = await generateText({
    systemPrompt,
    userText: task,
    timeoutMs: Math.min(timeoutMs, 120000),
  });
  const prompt = cleanModelText(content);
  log(`✅ 提示词生成完成 (${prompt.length} 字符): ${prompt.slice(0, 100)}...`);
  return { prompt, usage };
}

async function main() {
  const args = parseArgs(process.argv);

  const scene = getScene(args.scene);
  if (args.scene && !scene) {
    log(`❌ 未知场景: ${args.scene}。用 --list-scenes 查看可用场景。`);
    process.exit(1);
  }

  // 尺寸：命令行 > 场景默认 > 全局默认
  const rawSize = args.size || scene?.defaultSize || '1024x1536';
  const norm = normalizeSize(rawSize);
  if (!norm.size) {
    log(`❌ 无效尺寸格式: ${rawSize}（应为 WxH，如 1600x900）`);
    process.exit(1);
  }
  if (norm.changed) {
    log(`ℹ️  尺寸 ${norm.original} 已归一到 ${norm.size}（image_generation 要求宽高被 16 整除）`);
  }
  const size = norm.size;
  // 背景：命令行 > 场景默认 > auto
  const background = args.background || scene?.defaultBackground || 'auto';
  // 超时：命令行 > 场景默认 > 全局默认(180s)
  const timeout = args.timeout !== 180 ? args.timeout : (scene?.defaultTimeout || args.timeout);
  args.output = resolveOutputPath(args.output, { defaultBase: args.scene || 'image' });
  log(`📁 输出路径: ${args.output}`);

  log(`🔌 生图后端: internal Responses proxy · 模型=${RESPONSES_MODEL}`);

  // 判定模式：有 prompt/prompt-file 走单阶段；否则有 task/task-file 走两阶段
  let directPrompt = readMaybeFile(args.prompt, args.promptFile);
  let task = readMaybeFile(args.task, args.taskFile);
  if (args.context && task) task += '\n\n## 额外上下文\n' + args.context;

  if (!directPrompt && !task) {
    log('❌ 请提供 --prompt/--prompt-file（单阶段）或 --task/--task-file（两阶段）');
    process.exit(1);
  }

  const start = Date.now();
  let finalPrompt = directPrompt;

  let expandUsage = null;

  try {
    let promptPath = null;
    // 两阶段：先用 Responses 纯文本请求扩写
    if (!directPrompt && task) {
      const expandResult = await expandPromptWithResponses(task, scene, timeout * 1000, size);
      finalPrompt = expandResult.prompt;
      expandUsage = expandResult.usage;
      // 保存扩写出的提示词，便于复盘和复用
      promptPath = args.output.replace(/\.\w+$/, '.prompt.txt');
      fs.mkdirSync(path.dirname(promptPath), { recursive: true });
    }

    if (background === 'transparent' && !/checkerboard|preview grid/i.test(finalPrompt)) {
      finalPrompt += '\n\nUse an actual transparent alpha channel if supported. Do not draw a checkerboard pattern, transparency preview grid, white background, or gray background.';
    } else if (background === 'white' && !/white background/i.test(finalPrompt)) {
      finalPrompt += '\n\nRender with a clean white background.';
    }
    if (promptPath) {
      fs.writeFileSync(promptPath, finalPrompt);
      log(`   提示词已保存: ${promptPath}`);
    }

    if (background && background !== 'auto') {
      log(`ℹ️  background=${background} 会作为兼容参数保留；Responses image_generation 主要由提示词控制背景`);
    }
    log(`阶段 2: Responses image_generation 生图 · 尺寸=${size} · 质量=${args.quality} · 超时=${timeout}s`);
    let imageResult;
    try {
      imageResult = await generateImage({
        prompt: finalPrompt,
        output: args.output,
        size,
        quality: args.quality,
        timeoutMs: timeout * 1000,
      });
    } catch (firstErr) {
      // 超时自动重试一次（大尺寸 + 长提示词常见）
      if (/timed? ?out/i.test(firstErr.message)) {
        log(`⚠️  生图超时 (${timeout}s)，自动重试一次…`);
        imageResult = await generateImage({
          prompt: finalPrompt,
          output: args.output,
          size,
          quality: args.quality,
          timeoutMs: timeout * 1000,
        });
      } else {
        throw firstErr;
      }
    }
    let { bytes } = imageResult;
    if (background === 'transparent' && removeLightBackground(args.output)) {
      bytes = fs.statSync(args.output).size;
    }

    const elapsed = ((Date.now() - start) / 1000).toFixed(1);
    log(`✅ 图片已保存: ${args.output} (${(bytes / 1024).toFixed(0)} KB, ${elapsed}s)`);

    // stdout 输出结构化结果，供上层脚本解析
    console.log(JSON.stringify({
      success: true,
      output: args.output,
      backend: 'responses-proxy',
      model: RESPONSES_MODEL,
      scene: args.scene || null,
      size,
      bytes,
      two_stage: !directPrompt,
      final_prompt: finalPrompt,
      needs_text_check: scene?.needsExactText || false,
      high_risk: scene?.highRisk || false,
      elapsed_seconds: parseFloat(elapsed),
      expand_tokens: expandUsage?.total_tokens || null,
    }));
  } catch (err) {
    const reason = err.message || String(err);
    log(`⚠️  失败: ${reason}`);
    writeFallbackPrompt(finalPrompt || task, args.output, reason);
    process.exit(2);
  }
}

main();

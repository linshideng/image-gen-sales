#!/usr/bin/env node
/**
 * 销售经营生图入口（多后端支持：OpenAI GPT Image 2 / Seedance 2.0）
 *
 * 两种工作模式：
 *
 * 1) 单阶段（已有成熟提示词时）：直接把提示词喂给生图 API。
 *      node imagegen.mjs --prompt "a warm off-white poster ..." -o output/cover.png --size 1824x1024
 *      node imagegen.mjs --prompt-file prompt.txt -o output/cover.png --scene cover
 *
 * 2) 两阶段（输入是粗糙意图/一句文案/一段文档时）：
 *    先用大模型按场景把意图扩写成精确英文提示词，再生图。
 *      node imagegen.mjs --task "解释 RAG 的检索增强流程" -o output/rag.png --scene tech-flow
 *      node imagegen.mjs --task-file brief.md -o output/brief.png --scene infographic
 *
 * --scene 决定默认尺寸、默认背景、以及两阶段时给大模型的系统提示词。
 *   可选：logo | cover | infographic | concept | architecture | tech-flow | product-flow | claude-cover
 *   不传 --scene 时用通用预设。
 *
 * 环境变量：
 *   IMAGE_BACKEND     — 后端选择（openai/seedance，默认 openai）
 *   OPENAI_API_KEY    — OpenAI API Key
 *   SEEDANCE_API_KEY  — Seedance API Key
 *   IMAGE_TIMEOUT     — 生图超时（秒）
 */

import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import {
  log, normalizeSize, generateImage, writeFallbackPrompt, generateText, getTextModel, getImageModel, getActiveBackend, resolveOutputPath,
} from './lib.mjs';
import { getScene, listScenes, GENERIC_SYSTEM_PROMPT } from './scene-presets.mjs';

function parseArgs(argv) {
  const args = {
    prompt: '', promptFile: '',
    task: '', taskFile: '',
    output: '', scene: '', size: '',
    quality: 'high', background: '',
    context: '',
    timeout: parseInt(process.env.IMAGE_TIMEOUT || '300', 10),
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
      case '--list-backends': printBackends(); process.exit(0); break;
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

function printBackends() {
  const { BACKENDS } = require ? {} : {};
  console.log('可用后端 (IMAGE_BACKEND):\n');
  console.log('  openai    — OpenAI GPT Image 2（默认）');
  console.log('  seedance  — Seedance 2.0');
  console.log(`\n当前后端: ${getActiveBackend().name}`);
}

function printHelp() {
  const backend = getActiveBackend();
  console.log(`
销售经营生图入口 (${backend.name})

单阶段（已有提示词）:
  node imagegen.mjs --prompt "提示词" -o output/result.png [--scene cover] [--size 1824x1024]
  node imagegen.mjs --prompt-file prompt.txt -o output/result.png

两阶段（大模型扩写提示词 → 生图）:
  node imagegen.mjs --task "意图描述" -o output/result.png --scene infographic
  node imagegen.mjs --task-file brief.md -o output/result.png --scene architecture

选项:
  --prompt / --prompt-file   直接使用的提示词（走单阶段）
  --task / --task-file       粗糙意图/文档（走两阶段，先大模型扩写）
  --output, -o               输出 PNG 路径（可选；裸文件名会自动放入 output/）
  --scene                    场景预设，决定默认尺寸/背景/系统提示词
  --size <WxH>               覆盖默认尺寸（如 1600x900，会自动归一）
  --quality <high|medium|low|auto>  质量（默认 high）
  --background <auto|white|transparent>  背景控制（注意：gpt-image-2 不支持透明）
  --context <text>           两阶段时追加给大模型的额外上下文
  --timeout <seconds>        超时（默认 300）
  --list-scenes              列出所有场景
  --list-backends            列出所有可用后端
  --help, -h                 帮助

后端选择: 通过环境变量 IMAGE_BACKEND 设定（openai/seedance，默认 openai）
  详见 references/setup-and-keys.md

失败兜底: API 失败时自动保存 {name}.prompt.txt，exit code = 2。
`);
}

function readMaybeFile(inline, file) {
  if (file) {
    if (!fs.existsSync(file)) { log(`❌ 文件不存在: ${file}`); process.exit(1); }
    return fs.readFileSync(file, 'utf-8').trim();
  }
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

function hasCJK(text) {
  return /[\u4e00-\u9fff\u3400-\u4dbf]/.test(text);
}

function getOrientation(size) {
  const m = /^(\d+)x(\d+)$/.exec(size || '');
  if (!m) return 'unknown';
  const w = Number(m[1]), h = Number(m[2]);
  if (w > h) return 'landscape';
  if (h > w) return 'portrait';
  return 'square';
}

function buildExpandSystemPrompt(scene, size, task) {
  let base = scene?.systemPrompt || GENERIC_SYSTEM_PROMPT;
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

async function expandPrompt(task, scene, timeoutMs, size) {
  const systemPrompt = buildExpandSystemPrompt(scene, size, task);
  const textModel = getTextModel();
  log(`阶段 1: 扩写提示词 (${textModel})${scene ? ` · 场景=${scene.label}` : ''}`);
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

  const rawSize = args.size || scene?.defaultSize || '1024x1536';
  const norm = normalizeSize(rawSize);
  if (!norm.size) {
    log(`❌ 无效尺寸格式: ${rawSize}（应为 WxH，如 1600x900）`);
    process.exit(1);
  }
  if (norm.changed) {
    log(`ℹ️  尺寸 ${norm.original} 已归一到 ${norm.size}（后端要求宽高被 16 整除）`);
  }
  const size = norm.size;
  const background = args.background || scene?.defaultBackground || 'auto';
  const timeout = args.timeout !== 180 ? args.timeout : (scene?.defaultTimeout || args.timeout);
  args.output = resolveOutputPath(args.output, { defaultBase: args.scene || 'image' });
  log(`📁 输出路径: ${args.output}`);

  const backend = getActiveBackend();
  log(`🔌 生图后端: ${backend.name} · 模型=${backend.imageModel}`);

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
    if (!directPrompt && task) {
      const expandResult = await expandPrompt(task, scene, timeout * 1000, size);
      finalPrompt = expandResult.prompt;
      expandUsage = expandResult.usage;
      promptPath = args.output.replace(/\.\w+$/, '.prompt.txt');
      fs.mkdirSync(path.dirname(promptPath), { recursive: true });
    }

    if (background === 'white' && !/white background/i.test(finalPrompt)) {
      finalPrompt += '\n\nRender with a clean white background.';
    }
    if (promptPath) {
      fs.writeFileSync(promptPath, finalPrompt);
      log(`   提示词已保存: ${promptPath}`);
    }

    log(`阶段 2: ${backend.name} 生图 · 尺寸=${size} · 质量=${args.quality} · 超时=${timeout}s`);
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

    console.log(JSON.stringify({
      success: true,
      output: args.output,
      backend: process.env.IMAGE_BACKEND || 'openai',
      model: backend.imageModel,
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
